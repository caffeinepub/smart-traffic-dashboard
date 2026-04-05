import { useCallback, useEffect, useRef, useState } from "react";

export type SignalColor = "red" | "yellow" | "green";
export type DensityLevel = "LOW" | "MEDIUM" | "HIGH";
export type Direction = "north" | "east" | "west";

export interface SignalState {
  north: SignalColor;
  east: SignalColor;
  west: SignalColor;
}

export interface DensityState {
  north: DensityLevel;
  east: DensityLevel;
  west: DensityLevel;
}

const PHASES: Direction[] = ["north", "east", "west"];
const BASE_PHASE_DURATION = 30;

function getPhaseTime(density: DensityLevel): number {
  if (density === "HIGH") return BASE_PHASE_DURATION + 10;
  if (density === "LOW") return BASE_PHASE_DURATION - 5;
  return BASE_PHASE_DURATION;
}

function buildSignals(activeDir: Direction): SignalState {
  return {
    north: activeDir === "north" ? "green" : "red",
    east: activeDir === "east" ? "green" : "red",
    west: activeDir === "west" ? "green" : "red",
  };
}

export function useTrafficSimulation(onPhaseChange?: (dir: Direction) => void) {
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [phaseTimeLeft, setPhaseTimeLeft] = useState(BASE_PHASE_DURATION);
  const [density, setDensity] = useState<DensityState>({
    north: "MEDIUM",
    east: "LOW",
    west: "HIGH",
  });
  const [signals, setSignals] = useState<SignalState>(buildSignals("north"));

  const isAutoModeRef = useRef(isAutoMode);
  const phaseIndexRef = useRef(phaseIndex);
  const densityRef = useRef(density);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const phaseTimeLeftRef = useRef(phaseTimeLeft);

  useEffect(() => {
    isAutoModeRef.current = isAutoMode;
  }, [isAutoMode]);
  useEffect(() => {
    phaseIndexRef.current = phaseIndex;
  }, [phaseIndex]);
  useEffect(() => {
    densityRef.current = density;
  }, [density]);
  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
  }, [onPhaseChange]);
  useEffect(() => {
    phaseTimeLeftRef.current = phaseTimeLeft;
  }, [phaseTimeLeft]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isAutoModeRef.current) return;

      setPhaseTimeLeft((prev) => {
        if (prev <= 1) {
          // Advance phase
          const nextIdx = (phaseIndexRef.current + 1) % PHASES.length;
          const nextDir = PHASES[nextIdx];
          setPhaseIndex(nextIdx);
          setSignals(buildSignals(nextDir));
          if (onPhaseChangeRef.current) {
            onPhaseChangeRef.current(nextDir);
          }
          return getPhaseTime(densityRef.current[nextDir]);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const setManualSignal = useCallback(
    (direction: Direction, color: SignalColor) => {
      setSignals((prev) => ({ ...prev, [direction]: color }));
    },
    [],
  );

  const setAutoMode = useCallback((enabled: boolean) => {
    setIsAutoMode(enabled);
    if (enabled) {
      const idx = phaseIndexRef.current;
      const dir = PHASES[idx];
      setSignals(buildSignals(dir));
      setPhaseTimeLeft(getPhaseTime(densityRef.current[dir]));
    }
  }, []);

  const triggerEmergency = useCallback((lane: Direction) => {
    setIsAutoMode(false);
    setSignals({
      north: lane === "north" ? "green" : "red",
      east: lane === "east" ? "green" : "red",
      west: lane === "west" ? "green" : "red",
    });
  }, []);

  return {
    signals,
    phase: PHASES[phaseIndex],
    phaseTimeLeft,
    isAutoMode,
    setIsAutoMode: setAutoMode,
    setManualSignal,
    triggerEmergency,
    density,
    setDensity,
  };
}
