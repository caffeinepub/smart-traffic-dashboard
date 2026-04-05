import type { Direction } from "../hooks/useTrafficSimulation";

interface PhaseTimerProps {
  phase: Direction;
  timeLeft: number;
  totalTime?: number;
  isAutoMode: boolean;
}

export function PhaseTimer({
  phase,
  timeLeft,
  totalTime = 30,
  isAutoMode,
}: PhaseTimerProps) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const progress = totalTime > 0 ? timeLeft / totalTime : 0;
  const dashOffset = circumference * (1 - progress);

  const dirLabel = phase.toUpperCase();

  return (
    <div className="flex flex-col items-center gap-2">
      {isAutoMode && (
        <span
          className="text-[10px] font-bold tracking-[0.2em] px-2 py-0.5 rounded-full"
          style={{
            fontFamily: "Orbitron, sans-serif",
            color: "#22d3ee",
            background: "rgba(34,211,238,0.12)",
            border: "1px solid rgba(34,211,238,0.3)",
          }}
        >
          AUTO
        </span>
      )}
      <div className="relative" style={{ width: 100, height: 100 }}>
        <svg
          width="100"
          height="100"
          style={{ transform: "rotate(-90deg)" }}
          aria-label="Phase timer"
        >
          <title>Phase timer</title>
          {/* Track */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="6"
          />
          {/* Progress ring */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: "stroke-dashoffset 0.9s linear",
              filter: "drop-shadow(0 0 6px rgba(34,211,238,0.7))",
            }}
          />
        </svg>
        {/* Center labels */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{ transform: "rotate(0deg)" }}
        >
          <span
            className="text-[10px] font-bold"
            style={{
              fontFamily: "Orbitron, sans-serif",
              color: "rgba(255,255,255,0.4)",
              letterSpacing: "0.1em",
            }}
          >
            {dirLabel}
          </span>
          <span
            className="text-xl font-bold"
            style={{
              fontFamily: "Share Tech Mono, monospace",
              color: "#22d3ee",
              textShadow: "0 0 12px rgba(34,211,238,0.6)",
              lineHeight: 1,
            }}
          >
            {isAutoMode ? timeLeft : "–"}
          </span>
          <span
            className="text-[9px]"
            style={{
              fontFamily: "Share Tech Mono, monospace",
              color: "rgba(255,255,255,0.3)",
            }}
          >
            {isAutoMode ? "sec" : "MANUAL"}
          </span>
        </div>
      </div>
    </div>
  );
}
