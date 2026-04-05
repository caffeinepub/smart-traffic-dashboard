import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCallback, useEffect, useRef, useState } from "react";
import { AmbulancePanel } from "./components/AmbulancePanel";
import { IoTCodeViewer } from "./components/IoTCodeViewer";
import { PhaseTimer } from "./components/PhaseTimer";
import { TrafficLight } from "./components/TrafficLight";
import { VehicleDetectionPanel } from "./components/VehicleDetectionPanel";
import { ViolationTable } from "./components/ViolationTable";
import { useAmbulanceDetection } from "./hooks/useAmbulanceDetection";
import type { DetectionSource } from "./hooks/useAmbulanceDetection";
import { useSirenSound } from "./hooks/useSirenSound";
import { useTrafficSimulation } from "./hooks/useTrafficSimulation";
import type { Direction } from "./hooks/useTrafficSimulation";
import { useViolationLog } from "./hooks/useViolationLog";

type SimMode = "simulation" | "live";

interface ToastMessage {
  id: string;
  text: string;
  type: "emergency" | "violation" | "info";
}

function useToasts() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((text: string, type: ToastMessage["type"]) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [{ id, text, type }, ...prev.slice(0, 4)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  return { toasts, addToast };
}

function ToastContainer({ toasts }: { toasts: ToastMessage[] }) {
  return (
    <div
      className="fixed top-20 right-4 z-50 flex flex-col gap-2"
      style={{ maxWidth: 360, pointerEvents: "none" }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="px-4 py-3 rounded-xl text-sm font-bold"
          style={{
            fontFamily: "Orbitron, sans-serif",
            letterSpacing: "0.04em",
            fontSize: 11,
            color:
              t.type === "emergency"
                ? "#ff4444"
                : t.type === "violation"
                  ? "#ffcc00"
                  : "#22d3ee",
            background:
              t.type === "emergency"
                ? "rgba(255,51,51,0.18)"
                : t.type === "violation"
                  ? "rgba(255,204,0,0.15)"
                  : "rgba(34,211,238,0.15)",
            border: `1px solid ${
              t.type === "emergency"
                ? "rgba(255,51,51,0.5)"
                : t.type === "violation"
                  ? "rgba(255,204,0,0.4)"
                  : "rgba(34,211,238,0.4)"
            }`,
            backdropFilter: "blur(12px)",
            boxShadow: "0 4px 24px rgba(0,0,0,0.5)",
            pointerEvents: "auto",
          }}
          data-ocid="app.toast"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

function StatusBadge({
  label,
  color,
}: { label: string; color: "green" | "red" | "yellow" }) {
  const colors = {
    green: {
      text: "#00ff88",
      bg: "rgba(0,255,136,0.12)",
      border: "rgba(0,255,136,0.3)",
      glow: "rgba(0,255,136,0.2)",
    },
    red: {
      text: "#ff3333",
      bg: "rgba(255,51,51,0.12)",
      border: "rgba(255,51,51,0.3)",
      glow: "rgba(255,51,51,0.2)",
    },
    yellow: {
      text: "#ffcc00",
      bg: "rgba(255,204,0,0.12)",
      border: "rgba(255,204,0,0.3)",
      glow: "rgba(255,204,0,0.2)",
    },
  };
  const c = colors[color];
  return (
    <span
      className="text-xs font-bold px-2.5 py-1 rounded-full tracking-wider whitespace-nowrap"
      style={{
        fontFamily: "Share Tech Mono",
        color: c.text,
        background: c.bg,
        border: `1px solid ${c.border}`,
        boxShadow: `0 0 8px ${c.glow}`,
      }}
    >
      {label}
    </span>
  );
}

function StatusRow({
  label,
  badge,
  badgeColor,
  subtitle,
}: {
  label: string;
  badge: string;
  badgeColor: "green" | "red";
  subtitle?: string;
}) {
  return (
    <div
      className="flex items-center justify-between pb-3"
      style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}
    >
      <div className="flex flex-col">
        <span
          className="text-sm text-white/80"
          style={{ fontFamily: "Share Tech Mono" }}
        >
          {label}
        </span>
        {subtitle && (
          <span
            className="text-xs mt-0.5"
            style={{
              fontFamily: "Share Tech Mono",
              color: "rgba(255,255,255,0.35)",
            }}
          >
            {subtitle}
          </span>
        )}
      </div>
      <StatusBadge label={badge} color={badgeColor} />
    </div>
  );
}

export default function App() {
  const [simMode, setSimMode] = useState<SimMode>("simulation");
  const [flashActive, setFlashActive] = useState(false);
  const [emergencyActive, setEmergencyActive] = useState(false);
  useSirenSound(emergencyActive);
  const [emergencyLane, setEmergencyLane] = useState<string>("north");
  const [detectionType, setDetectionType] = useState("camera");

  const { toasts, addToast } = useToasts();
  const { violations, addViolation, resolveViolation, clearAll } =
    useViolationLog();
  const violationsRef = useRef(violations);
  useEffect(() => {
    violationsRef.current = violations;
  }, [violations]);

  const handleEmergencyFromAmbulance = useCallback(
    (source: DetectionSource) => {
      setEmergencyActive(true);
      addToast(
        `🚑 Emergency Vehicle Detected – Priority Activated (${source === "BOTH" ? "Camera + Sound" : source === "CAMERA" ? "Camera" : "Sound"})`,
        "emergency",
      );
    },
    [addToast],
  );

  const {
    cameraConfidence,
    sirenConfidence,
    isDetected,
    detectionSource,
    simulateDetection,
    resetDetection,
  } = useAmbulanceDetection(handleEmergencyFromAmbulance);

  const handlePhaseChange = useCallback(
    (_dir: Direction) => {
      if (Math.random() < 0.3) {
        const v = addViolation();
        addToast(
          `⚠ Violation: ${v.type.replace("_", " ")} at ${v.direction} – ${v.plate}`,
          "violation",
        );
      }
    },
    [addViolation, addToast],
  );

  const {
    signals: rawSignals,
    phase,
    phaseTimeLeft,
    isAutoMode,
    setIsAutoMode,
    setManualSignal,
    triggerEmergency,
    density,
    setDensity,
  } = useTrafficSimulation(handlePhaseChange);

  const effectiveSignals = flashActive
    ? { north: "red" as const, east: "red" as const, west: "red" as const }
    : rawSignals;

  function handleTriggerEmergency() {
    setEmergencyActive(true);
    setFlashActive(false);
    triggerEmergency(emergencyLane as Direction);
    addToast(
      `🚨 Emergency Activated – ${emergencyLane.toUpperCase()} lane priority`,
      "emergency",
    );
  }

  function handleClearEmergency() {
    setEmergencyActive(false);
    setIsAutoMode(true);
  }

  function handleAmbulanceReset() {
    resetDetection();
    setEmergencyActive(false);
    setIsAutoMode(true);
  }

  const densityColor = (level: string) => {
    if (level === "LOW")
      return {
        color: "#00ff88",
        bg: "rgba(0,255,136,0.12)",
        border: "#00ff88",
      };
    if (level === "MEDIUM")
      return {
        color: "#ffcc00",
        bg: "rgba(255,204,0,0.12)",
        border: "#ffcc00",
      };
    return { color: "#ff3333", bg: "rgba(255,51,51,0.12)", border: "#ff3333" };
  };

  const densityPercent = (level: string) => {
    if (level === "LOW") return 33;
    if (level === "MEDIUM") return 66;
    return 100;
  };

  function cycleDensity(level: string): "LOW" | "MEDIUM" | "HIGH" {
    if (level === "LOW") return "MEDIUM";
    if (level === "MEDIUM") return "HIGH";
    return "LOW";
  }

  function toggleDensity(dir: Direction) {
    setDensity((prev) => ({ ...prev, [dir]: cycleDensity(prev[dir]) }));
  }

  const currentYear = new Date().getFullYear();

  // Phase durations based on density
  const phaseTotalTime = (() => {
    const d = density[phase];
    if (d === "HIGH") return 40;
    if (d === "LOW") return 25;
    return 30;
  })();

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "#0b0f1a" }}
    >
      {/* Toast container */}
      <ToastContainer toasts={toasts} />

      {/* HEADER */}
      <header
        className="w-full px-4 sm:px-6 lg:px-8 py-4 sticky top-0 z-40"
        style={{
          background: "rgba(11,15,26,0.95)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#22d3ee",
                boxShadow: "0 0 12px 4px rgba(34,211,238,0.7)",
                flexShrink: 0,
              }}
            />
            <h1
              className="text-sm sm:text-base lg:text-lg font-bold text-white leading-tight"
              style={{
                fontFamily: "Orbitron, sans-serif",
                textShadow: "0 0 20px rgba(34,211,238,0.4)",
                letterSpacing: "0.04em",
              }}
            >
              AI-Powered Smart Traffic Management System
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Phase badge */}
            {isAutoMode && (
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-full"
                style={{
                  background: "rgba(34,211,238,0.08)",
                  border: "1px solid rgba(34,211,238,0.2)",
                }}
              >
                <span
                  className="text-xs"
                  style={{
                    fontFamily: "Share Tech Mono",
                    color: "rgba(255,255,255,0.4)",
                  }}
                >
                  PHASE:
                </span>
                <span
                  className="text-xs font-bold"
                  style={{
                    fontFamily: "Orbitron, sans-serif",
                    color: "#22d3ee",
                  }}
                >
                  {phase.toUpperCase()}
                </span>
                <span
                  className="text-xs font-bold"
                  style={{ fontFamily: "Share Tech Mono", color: "#22d3ee" }}
                >
                  {phaseTimeLeft}s
                </span>
              </div>
            )}

            {/* Emergency indicator */}
            {(emergencyActive || isDetected) && (
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-full animate-emergency"
                style={{
                  background: "rgba(255,51,51,0.12)",
                  border: "1px solid rgba(255,51,51,0.5)",
                }}
              >
                <span
                  className="text-xs font-bold"
                  style={{
                    fontFamily: "Orbitron, sans-serif",
                    color: "#ff4444",
                  }}
                >
                  🚨 EMERGENCY
                </span>
              </div>
            )}

            {/* Mode toggle */}
            <div
              className="flex items-center rounded-full p-1 gap-1"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
              data-ocid="mode.toggle"
            >
              {(["simulation", "live"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className="px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200"
                  style={{
                    fontFamily: "Orbitron, sans-serif",
                    letterSpacing: "0.08em",
                    background:
                      simMode === m
                        ? m === "simulation"
                          ? "rgba(34,211,238,0.2)"
                          : "rgba(0,255,136,0.2)"
                        : "transparent",
                    color:
                      simMode === m
                        ? m === "simulation"
                          ? "#22d3ee"
                          : "#00ff88"
                        : "rgba(255,255,255,0.4)",
                    boxShadow:
                      simMode === m
                        ? `0 0 12px ${m === "simulation" ? "rgba(34,211,238,0.3)" : "rgba(0,255,136,0.3)"}`
                        : "none",
                  }}
                  onClick={() => setSimMode(m)}
                  data-ocid={`mode.${m}.button`}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>

            {/* LIVE dot */}
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{
                background: "rgba(0,255,136,0.08)",
                border: "1px solid rgba(0,255,136,0.25)",
              }}
            >
              <div
                className="animate-live-dot"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: "#00ff88",
                  boxShadow: "0 0 8px 3px rgba(0,255,136,0.7)",
                }}
              />
              <span
                className="text-xs font-bold"
                style={{
                  fontFamily: "Orbitron, sans-serif",
                  color: "#00ff88",
                  letterSpacing: "0.15em",
                }}
              >
                LIVE
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ===== TOP SECTION ===== */}
        <div className="flex flex-col lg:flex-row gap-6 mb-6">
          {/* LEFT PANEL: Traffic Signal Panel */}
          <aside className="lg:w-[32%] flex-shrink-0">
            <div className="glass-card p-6 h-full" data-ocid="traffic.panel">
              <h2
                className="text-xs font-bold tracking-[0.2em] text-white/50 mb-5 uppercase"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                Traffic Signal Panel
              </h2>

              <div className="text-center mb-5">
                <span
                  className="text-xs"
                  style={{
                    fontFamily: "Share Tech Mono, monospace",
                    color: "#22d3ee",
                    letterSpacing: "0.1em",
                  }}
                >
                  3-WAY JUNCTION · INTERSECTION A1
                </span>
              </div>

              {/* Traffic lights */}
              <div className="flex flex-row justify-around items-start gap-4">
                {(["north", "east", "west"] as const).map((dir) => (
                  <TrafficLight
                    key={dir}
                    label={dir.toUpperCase()}
                    activeColor={effectiveSignals[dir]}
                    isFlashing={flashActive}
                  />
                ))}
              </div>

              {/* Phase Timer */}
              <div className="mt-6 flex justify-center">
                <PhaseTimer
                  phase={phase}
                  timeLeft={phaseTimeLeft}
                  totalTime={phaseTotalTime}
                  isAutoMode={isAutoMode}
                />
              </div>

              {/* Signal state summary */}
              <div
                className="mt-5 pt-4"
                style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
              >
                <p
                  className="text-center text-xs mb-3"
                  style={{
                    fontFamily: "Orbitron, sans-serif",
                    color: "rgba(255,255,255,0.35)",
                    letterSpacing: "0.12em",
                  }}
                >
                  CURRENT SIGNAL STATE
                </p>
                <div className="flex flex-col gap-2">
                  {(["north", "east", "west"] as const).map((dir) => (
                    <div
                      key={dir}
                      className="flex items-center justify-between"
                    >
                      <span
                        className="text-xs uppercase"
                        style={{
                          fontFamily: "Share Tech Mono",
                          color: "rgba(255,255,255,0.5)",
                          letterSpacing: "0.1em",
                        }}
                      >
                        {dir}
                      </span>
                      <span
                        className="text-xs font-bold px-2 py-0.5 rounded-full"
                        style={{
                          fontFamily: "Share Tech Mono",
                          color: flashActive
                            ? "#ff3333"
                            : effectiveSignals[dir] === "green"
                              ? "#00ff88"
                              : effectiveSignals[dir] === "yellow"
                                ? "#ffcc00"
                                : "#ff3333",
                          background: flashActive
                            ? "rgba(255,51,51,0.15)"
                            : effectiveSignals[dir] === "green"
                              ? "rgba(0,255,136,0.15)"
                              : effectiveSignals[dir] === "yellow"
                                ? "rgba(255,204,0,0.15)"
                                : "rgba(255,51,51,0.15)",
                          letterSpacing: "0.1em",
                        }}
                      >
                        {flashActive
                          ? "FLASH"
                          : effectiveSignals[dir].toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT PANEL: Tabbed cards */}
          <div className="flex-1">
            <div className="glass-card p-5 h-full">
              <Tabs defaultValue="system" className="h-full">
                <TabsList
                  className="mb-5 w-full"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 10,
                    padding: 4,
                    height: "auto",
                  }}
                >
                  {(["system", "emergency", "density"] as const).map((t) => (
                    <TabsTrigger
                      key={t}
                      value={t}
                      className="flex-1 text-xs font-bold tracking-widest transition-all duration-200"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                      data-ocid={`tab.${t}.tab`}
                    >
                      {t.toUpperCase()}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {/* SYSTEM TAB */}
                <TabsContent value="system" className="mt-0 space-y-4">
                  {/* System Status */}
                  <section data-ocid="system.status.card">
                    <h3
                      className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase mb-3"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      System Status
                    </h3>
                    <div className="flex flex-col gap-3">
                      <StatusRow
                        label="AI Mode"
                        badge="Active"
                        badgeColor="green"
                      />
                      <StatusRow
                        label="Arduino Uno"
                        badge="OFFLINE"
                        badgeColor="red"
                        subtitle="No serial connection detected"
                      />
                      <StatusRow
                        label="ESP32 WiFi"
                        badge="OFFLINE"
                        badgeColor="red"
                        subtitle="No WiFi module detected"
                      />
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <div className="flex flex-col">
                            <span
                              className="text-sm text-white/80"
                              style={{ fontFamily: "Share Tech Mono" }}
                            >
                              AI Module
                            </span>
                            <span
                              className="text-xs mt-0.5"
                              style={{
                                fontFamily: "Share Tech Mono",
                                color: "rgba(255,255,255,0.4)",
                              }}
                            >
                              YOLOv8 – Vehicle detection
                            </span>
                          </div>
                          <StatusBadge label="ONLINE" color="green" />
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className="text-xs whitespace-nowrap"
                            style={{
                              fontFamily: "Share Tech Mono",
                              color: "rgba(255,255,255,0.45)",
                            }}
                          >
                            Accuracy: 95%
                          </span>
                          <div
                            className="flex-1 rounded-full overflow-hidden"
                            style={{
                              height: 6,
                              background: "rgba(255,255,255,0.08)",
                            }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: "95%",
                                background:
                                  "linear-gradient(90deg, #00cc66, #00ff88)",
                                boxShadow: "0 0 10px rgba(0,255,136,0.6)",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Admin Control Panel */}
                  <section data-ocid="admin.panel">
                    <h3
                      className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase mb-3"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      Admin Control Panel
                    </h3>

                    {/* AUTO MODE toggle */}
                    <div className="flex gap-3 mb-4">
                      <button
                        type="button"
                        className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold tracking-[0.12em] transition-all duration-200"
                        style={{
                          fontFamily: "Orbitron, sans-serif",
                          background: isAutoMode
                            ? "rgba(34,211,238,0.15)"
                            : "rgba(255,255,255,0.05)",
                          border: `2px solid ${isAutoMode ? "#22d3ee" : "rgba(255,255,255,0.15)"}`,
                          color: isAutoMode
                            ? "#22d3ee"
                            : "rgba(255,255,255,0.4)",
                          boxShadow: isAutoMode
                            ? "0 0 16px rgba(34,211,238,0.25)"
                            : "none",
                        }}
                        onClick={() => setIsAutoMode(!isAutoMode)}
                        data-ocid="admin.auto-mode.toggle"
                      >
                        {isAutoMode ? "⚡ AUTO MODE — ON" : "AUTO MODE — OFF"}
                      </button>
                    </div>

                    {/* 3×3 signal grid */}
                    <p
                      className="text-xs mb-2"
                      style={{
                        fontFamily: "Orbitron, sans-serif",
                        color: "rgba(255,255,255,0.3)",
                        letterSpacing: "0.12em",
                      }}
                    >
                      MANUAL SIGNAL OVERRIDE
                    </p>
                    <div className="flex flex-col gap-2 mb-4">
                      {(["north", "east", "west"] as const).map((dir) => (
                        <div key={dir} className="flex items-center gap-2">
                          <span
                            className="text-xs font-bold w-12 tracking-wider"
                            style={{
                              fontFamily: "Orbitron, sans-serif",
                              color: "rgba(255,255,255,0.45)",
                            }}
                          >
                            {dir.toUpperCase()}
                          </span>
                          <div className="flex gap-2 flex-1">
                            <button
                              type="button"
                              className="flex-1 py-2 px-2 rounded-lg text-[10px] font-bold tracking-wider transition-all duration-200"
                              style={{
                                fontFamily: "Orbitron, sans-serif",
                                border: "1px solid #ff3333",
                                color:
                                  rawSignals[dir] === "red"
                                    ? "#ff3333"
                                    : "rgba(255,51,51,0.45)",
                                background:
                                  rawSignals[dir] === "red"
                                    ? "rgba(255,51,51,0.18)"
                                    : "rgba(255,51,51,0.05)",
                                boxShadow:
                                  rawSignals[dir] === "red"
                                    ? "0 0 10px rgba(255,51,51,0.3)"
                                    : "none",
                              }}
                              onClick={() => {
                                setIsAutoMode(false);
                                setManualSignal(dir, "red");
                              }}
                              data-ocid={`admin.${dir}.red.button`}
                            >
                              RED
                            </button>
                            <button
                              type="button"
                              className="flex-1 py-2 px-2 rounded-lg text-[10px] font-bold tracking-wider transition-all duration-200"
                              style={{
                                fontFamily: "Orbitron, sans-serif",
                                border: "1px solid #ffcc00",
                                color:
                                  rawSignals[dir] === "yellow"
                                    ? "#ffcc00"
                                    : "rgba(255,204,0,0.45)",
                                background:
                                  rawSignals[dir] === "yellow"
                                    ? "rgba(255,204,0,0.18)"
                                    : "rgba(255,204,0,0.05)",
                                boxShadow:
                                  rawSignals[dir] === "yellow"
                                    ? "0 0 10px rgba(255,204,0,0.3)"
                                    : "none",
                              }}
                              onClick={() => {
                                setIsAutoMode(false);
                                setManualSignal(dir, "yellow");
                              }}
                              data-ocid={`admin.${dir}.yellow.button`}
                            >
                              YLW
                            </button>
                            <button
                              type="button"
                              className="flex-1 py-2 px-2 rounded-lg text-[10px] font-bold tracking-wider transition-all duration-200"
                              style={{
                                fontFamily: "Orbitron, sans-serif",
                                border: "1px solid #00ff88",
                                color:
                                  rawSignals[dir] === "green"
                                    ? "#00ff88"
                                    : "rgba(0,255,136,0.45)",
                                background:
                                  rawSignals[dir] === "green"
                                    ? "rgba(0,255,136,0.18)"
                                    : "rgba(0,255,136,0.05)",
                                boxShadow:
                                  rawSignals[dir] === "green"
                                    ? "0 0 10px rgba(0,255,136,0.3)"
                                    : "none",
                              }}
                              onClick={() => {
                                setIsAutoMode(false);
                                setManualSignal(dir, "green");
                              }}
                              data-ocid={`admin.${dir}.green.button`}
                            >
                              GRN
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Flash Red All */}
                    <button
                      type="button"
                      className="w-full py-3 px-4 rounded-xl text-sm font-black tracking-[0.2em] transition-all duration-200"
                      style={{
                        fontFamily: "Orbitron, sans-serif",
                        border: "2px solid #ff3333",
                        color: "#ff3333",
                        ...(flashActive
                          ? {
                              animation:
                                "button-flash 0.5s ease-in-out infinite",
                            }
                          : {
                              background: "rgba(255,51,51,0.08)",
                              boxShadow: "0 0 16px rgba(255,51,51,0.2)",
                            }),
                      }}
                      onClick={() => setFlashActive((v) => !v)}
                      data-ocid="admin.flash-red.button"
                    >
                      {flashActive
                        ? "⚡ FLASH RED — ACTIVE ⚡"
                        : "FLASH RED ALL"}
                    </button>
                  </section>
                </TabsContent>

                {/* EMERGENCY TAB */}
                <TabsContent value="emergency" className="mt-0 space-y-4">
                  {/* Emergency Control */}
                  <section data-ocid="emergency.panel">
                    <h3
                      className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase mb-3"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      Emergency Control
                    </h3>

                    {(emergencyActive || isDetected) && (
                      <div
                        className="mb-4 p-3 rounded-xl animate-emergency"
                        style={{
                          background: "rgba(255,51,51,0.12)",
                          border: "2px solid #ff3333",
                        }}
                        data-ocid="emergency.alert.panel"
                      >
                        <p
                          className="text-sm font-bold text-center"
                          style={{
                            fontFamily: "Orbitron, sans-serif",
                            color: "#ff6644",
                            letterSpacing: "0.05em",
                          }}
                        >
                          🚨 Emergency Vehicle Detected – Priority Activated
                        </p>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3 mb-4">
                      <div className="flex-1">
                        <p
                          className="block text-xs mb-1.5"
                          style={{
                            fontFamily: "Orbitron, sans-serif",
                            color: "rgba(255,255,255,0.4)",
                            letterSpacing: "0.1em",
                          }}
                        >
                          SELECT LANE
                        </p>
                        <Select
                          value={emergencyLane}
                          onValueChange={setEmergencyLane}
                        >
                          <SelectTrigger
                            className="w-full text-sm rounded-xl"
                            style={{
                              fontFamily: "Share Tech Mono",
                              background: "rgba(255,255,255,0.05)",
                              border: "1px solid rgba(255,255,255,0.12)",
                              color: "white",
                            }}
                            data-ocid="emergency.lane.select"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent
                            style={{
                              background: "#0f1628",
                              border: "1px solid rgba(255,255,255,0.12)",
                              fontFamily: "Share Tech Mono",
                            }}
                          >
                            <SelectItem value="north">North</SelectItem>
                            <SelectItem value="east">East</SelectItem>
                            <SelectItem value="west">West</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex-1">
                        <p
                          className="block text-xs mb-1.5"
                          style={{
                            fontFamily: "Orbitron, sans-serif",
                            color: "rgba(255,255,255,0.4)",
                            letterSpacing: "0.1em",
                          }}
                        >
                          DETECTION TYPE
                        </p>
                        <Select
                          value={detectionType}
                          onValueChange={setDetectionType}
                        >
                          <SelectTrigger
                            className="w-full text-sm rounded-xl"
                            style={{
                              fontFamily: "Share Tech Mono",
                              background: "rgba(255,255,255,0.05)",
                              border: "1px solid rgba(255,255,255,0.12)",
                              color: "white",
                            }}
                            data-ocid="emergency.detection.select"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent
                            style={{
                              background: "#0f1628",
                              border: "1px solid rgba(255,255,255,0.12)",
                              fontFamily: "Share Tech Mono",
                            }}
                          >
                            <SelectItem value="camera">Camera</SelectItem>
                            <SelectItem value="sound">Sound</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        className="flex-1 py-3 px-4 rounded-xl text-sm font-black tracking-[0.15em] transition-all duration-200"
                        style={{
                          fontFamily: "Orbitron, sans-serif",
                          background:
                            "linear-gradient(135deg, rgba(255,51,51,0.3), rgba(255,102,0,0.2))",
                          border: "2px solid #ff3333",
                          color: "#ff4444",
                          boxShadow: "0 0 20px rgba(255,51,51,0.3)",
                        }}
                        onClick={handleTriggerEmergency}
                        data-ocid="emergency.trigger.button"
                      >
                        🚨 TRIGGER
                      </button>
                      <button
                        type="button"
                        className="flex-1 py-3 px-4 rounded-xl text-sm font-bold tracking-[0.15em] btn-neon-gray transition-all duration-200"
                        style={{ fontFamily: "Orbitron, sans-serif" }}
                        onClick={handleClearEmergency}
                        data-ocid="emergency.clear.button"
                      >
                        CLEAR
                      </button>
                    </div>
                  </section>

                  {/* Ambulance Detection Panel */}
                  <section
                    className="glass-card p-4"
                    style={{ background: "rgba(255,255,255,0.02)" }}
                    data-ocid="ambulance.panel"
                  >
                    <h3
                      className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase mb-3"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      Ambulance Detection
                    </h3>
                    <AmbulancePanel
                      cameraConfidence={cameraConfidence}
                      sirenConfidence={sirenConfidence}
                      isDetected={isDetected}
                      detectionSource={detectionSource}
                      onSimulate={simulateDetection}
                      onReset={handleAmbulanceReset}
                    />
                  </section>
                </TabsContent>

                {/* DENSITY TAB */}
                <TabsContent value="density" className="mt-0 space-y-4">
                  {/* Traffic Density */}
                  <section data-ocid="density.panel">
                    <h3
                      className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase mb-3"
                      style={{ fontFamily: "Orbitron, sans-serif" }}
                    >
                      Traffic Density
                    </h3>
                    <div className="grid grid-cols-3 gap-3">
                      {(["north", "east", "west"] as const).map((dir, idx) => {
                        const level = density[dir];
                        const { color, bg, border } = densityColor(level);
                        const pct = densityPercent(level);
                        return (
                          <button
                            key={dir}
                            type="button"
                            className="flex flex-col items-center gap-2 p-3 rounded-xl cursor-pointer transition-all duration-200 hover:brightness-110"
                            style={{
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.07)",
                            }}
                            onClick={() => toggleDensity(dir)}
                            data-ocid={`density.item.${idx + 1}`}
                          >
                            <span
                              className="text-[10px] font-bold tracking-widest"
                              style={{
                                fontFamily: "Orbitron, sans-serif",
                                color: "rgba(255,255,255,0.5)",
                              }}
                            >
                              {dir.toUpperCase()}
                            </span>
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full tracking-widest"
                              style={{
                                fontFamily: "Orbitron, sans-serif",
                                color,
                                background: bg,
                                border: `1px solid ${border}55`,
                                boxShadow: `0 0 8px ${color}40`,
                              }}
                            >
                              {level}
                            </span>
                            <div
                              className="w-full rounded-full overflow-hidden"
                              style={{
                                height: 4,
                                background: "rgba(255,255,255,0.07)",
                              }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${pct}%`,
                                  background: `linear-gradient(90deg, ${color}88, ${color})`,
                                  boxShadow: `0 0 6px ${color}80`,
                                }}
                              />
                            </div>
                            <span
                              className="text-[9px]"
                              style={{
                                fontFamily: "Share Tech Mono",
                                color: "rgba(255,255,255,0.25)",
                              }}
                            >
                              tap to cycle
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Vehicle Detection Panel */}
                  <section
                    className="glass-card p-4"
                    style={{ background: "rgba(255,255,255,0.02)" }}
                  >
                    <VehicleDetectionPanel signals={effectiveSignals} />
                  </section>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>

        {/* ===== BOTTOM SECTION ===== */}
        <div className="flex flex-col gap-6">
          {/* Violation History */}
          <section className="glass-card p-5" data-ocid="violations.panel">
            <ViolationTable
              violations={violations}
              onResolve={resolveViolation}
              onClearAll={clearAll}
            />
          </section>

          {/* IoT Code Viewer */}
          <section className="glass-card p-5" data-ocid="iot.panel">
            <IoTCodeViewer />
          </section>
        </div>
      </main>

      {/* FOOTER */}
      <footer
        className="w-full py-4 text-center"
        style={{
          borderTop: "1px solid rgba(255,255,255,0.05)",
          background: "rgba(255,255,255,0.01)",
        }}
      >
        <p
          className="text-xs"
          style={{
            fontFamily: "Share Tech Mono",
            color: "rgba(255,255,255,0.25)",
          }}
        >
          © {currentYear}. Built with ❤️ using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#22d3ee" }}
          >
            caffeine.ai
          </a>
        </p>
      </footer>
    </div>
  );
}
