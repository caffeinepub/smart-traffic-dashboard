import { useMemo } from "react";
import type { SignalState } from "../hooks/useTrafficSimulation";

interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

function generateBoxes(seed: number, count: number): BoundingBox[] {
  const labels = ["CAR", "TRUCK", "BUS", "MOTO", "VAN"];
  const rng = (n: number) => {
    const x = Math.sin(seed + n * 137.508) * 10000;
    return x - Math.floor(x);
  };
  return Array.from({ length: count }, (_, i) => ({
    x: rng(i * 2) * 55,
    y: rng(i * 2 + 1) * 65,
    w: 15 + rng(i * 3) * 25,
    h: 10 + rng(i * 3 + 1) * 18,
    label: labels[Math.floor(rng(i * 5) * labels.length)],
  }));
}

interface LaneColumnProps {
  direction: string;
  signalColor: string;
  boxes: BoundingBox[];
  vehicleCount: number;
  animDelay: number;
}

function LaneColumn({
  direction,
  signalColor,
  boxes,
  vehicleCount,
  animDelay,
}: LaneColumnProps) {
  const isGreen = signalColor === "green";
  const isRed = signalColor === "red";
  const boxColor = isGreen ? "#00ff88" : isRed ? "#ff3333" : "#ffcc00";
  const boxGlow = isGreen
    ? "rgba(0,255,136,0.4)"
    : isRed
      ? "rgba(255,51,51,0.4)"
      : "rgba(255,204,0,0.4)";

  return (
    <div className="flex flex-col gap-2 flex-1">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span
          className="text-[10px] font-bold tracking-widest"
          style={{
            fontFamily: "Orbitron, sans-serif",
            color: "rgba(255,255,255,0.5)",
          }}
        >
          {direction}
        </span>
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
          style={{
            fontFamily: "Share Tech Mono, monospace",
            color: boxColor,
            background: `${boxColor}1a`,
            border: `1px solid ${boxColor}44`,
          }}
        >
          {vehicleCount} veh
        </span>
      </div>

      {/* Camera feed box */}
      <div
        className="relative overflow-hidden rounded-lg"
        style={{
          height: 130,
          background: "rgba(0,0,0,0.5)",
          border: `1px solid ${boxColor}33`,
        }}
      >
        {/* Scan line */}
        <div
          className="absolute left-0 right-0"
          style={{
            height: 2,
            background: `linear-gradient(90deg, transparent, ${boxColor}88, transparent)`,
            animation: "scan-line 2s linear infinite",
            animationDelay: `${animDelay}s`,
            boxShadow: `0 0 8px ${boxGlow}`,
          }}
        />

        {/* Grid overlay */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        {/* Bounding boxes */}
        {boxes.map((box) => (
          <div
            key={`${box.label}-${Math.round(box.x)}-${Math.round(box.y)}`}
            className="absolute flex items-start justify-start"
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              width: `${box.w}%`,
              height: `${box.h}%`,
              border: `1px solid ${boxColor}`,
              boxShadow: `0 0 4px ${boxGlow}`,
            }}
          >
            <span
              className="text-[8px] font-bold px-1"
              style={{
                fontFamily: "Share Tech Mono, monospace",
                color: boxColor,
                background: "rgba(0,0,0,0.7)",
                lineHeight: 1.2,
              }}
            >
              {box.label}
            </span>
          </div>
        ))}

        {/* Corner markers */}
        {[
          "top-0 left-0",
          "top-0 right-0",
          "bottom-0 left-0",
          "bottom-0 right-0",
        ].map((pos, i) => (
          <div
            key={pos}
            className={`absolute ${pos} w-3 h-3`}
            style={{
              borderTop: i < 2 ? `2px solid ${boxColor}` : "none",
              borderBottom: i >= 2 ? `2px solid ${boxColor}` : "none",
              borderLeft: i % 2 === 0 ? `2px solid ${boxColor}` : "none",
              borderRight: i % 2 === 1 ? `2px solid ${boxColor}` : "none",
            }}
          />
        ))}

        {/* Signal state indicator */}
        <div
          className="absolute bottom-1 right-1 text-[8px] font-bold px-1.5 py-0.5 rounded"
          style={{
            fontFamily: "Share Tech Mono, monospace",
            color: boxColor,
            background: "rgba(0,0,0,0.8)",
            border: `1px solid ${boxColor}44`,
          }}
        >
          {signalColor.toUpperCase()}
        </div>
      </div>
    </div>
  );
}

interface VehicleDetectionPanelProps {
  signals: SignalState;
}

export function VehicleDetectionPanel({ signals }: VehicleDetectionPanelProps) {
  const northBoxes = useMemo(
    () => generateBoxes(1001, 3 + Math.floor(Math.random() * 2)),
    [],
  );
  const eastBoxes = useMemo(
    () => generateBoxes(2002, 2 + Math.floor(Math.random() * 3)),
    [],
  );
  const westBoxes = useMemo(
    () => generateBoxes(3003, 3 + Math.floor(Math.random() * 3)),
    [],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span
          className="text-[10px] font-bold tracking-[0.15em]"
          style={{
            fontFamily: "Orbitron, sans-serif",
            color: "rgba(255,255,255,0.4)",
          }}
        >
          AI VEHICLE DETECTION
        </span>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full"
          style={{
            fontFamily: "Share Tech Mono, monospace",
            color: "#22d3ee",
            background: "rgba(34,211,238,0.1)",
            border: "1px solid rgba(34,211,238,0.3)",
          }}
        >
          YOLOv8 LIVE
        </span>
      </div>

      <div className="flex gap-3">
        <LaneColumn
          direction="NORTH"
          signalColor={signals.north}
          boxes={northBoxes}
          vehicleCount={northBoxes.length * 4 + 12}
          animDelay={0}
        />
        <LaneColumn
          direction="EAST"
          signalColor={signals.east}
          boxes={eastBoxes}
          vehicleCount={eastBoxes.length * 3 + 7}
          animDelay={0.7}
        />
        <LaneColumn
          direction="WEST"
          signalColor={signals.west}
          boxes={westBoxes}
          vehicleCount={westBoxes.length * 5 + 9}
          animDelay={1.3}
        />
      </div>
    </div>
  );
}
