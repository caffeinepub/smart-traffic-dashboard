import type { DetectionSource } from "../hooks/useAmbulanceDetection";

interface AmbulancePanelProps {
  cameraConfidence: number;
  sirenConfidence: number;
  isDetected: boolean;
  detectionSource: DetectionSource;
  onSimulate: () => void;
  onReset: () => void;
}

function ConfidenceBar({
  label,
  icon,
  value,
  color,
}: {
  label: string;
  icon: string;
  value: number;
  color: string;
}) {
  const pct = Math.round(value);
  const glowColor =
    color === "cyan" ? "rgba(34,211,238,0.6)" : "rgba(255,204,0,0.6)";
  const barColor =
    color === "cyan"
      ? "linear-gradient(90deg, #0ea5e9, #22d3ee)"
      : "linear-gradient(90deg, #f59e0b, #ffcc00)";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <span
            className="text-xs"
            style={{
              fontFamily: "Share Tech Mono, monospace",
              color: "rgba(255,255,255,0.6)",
            }}
          >
            {label}
          </span>
        </div>
        <span
          className="text-xs font-bold"
          style={{
            fontFamily: "Share Tech Mono, monospace",
            color:
              pct >= 75
                ? color === "cyan"
                  ? "#22d3ee"
                  : "#ffcc00"
                : "rgba(255,255,255,0.5)",
          }}
        >
          {pct}%
        </span>
      </div>
      <div
        className="relative w-full rounded-full overflow-hidden"
        style={{ height: 8, background: "rgba(255,255,255,0.06)" }}
      >
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: barColor,
            boxShadow: pct >= 75 ? `0 0 10px ${glowColor}` : "none",
          }}
        />
        {/* Threshold marker at 75% */}
        <div
          className="absolute top-0 bottom-0"
          style={{
            left: "75%",
            width: 1,
            background: "rgba(255,255,255,0.3)",
          }}
        />
      </div>
      {pct >= 75 && (
        <span
          className="text-[10px]"
          style={{
            fontFamily: "Share Tech Mono, monospace",
            color:
              pct >= 75
                ? color === "cyan"
                  ? "#22d3ee"
                  : "#ffcc00"
                : "transparent",
          }}
        >
          ● THRESHOLD EXCEEDED
        </span>
      )}
    </div>
  );
}

export function AmbulancePanel({
  cameraConfidence,
  sirenConfidence,
  isDetected,
  detectionSource,
  onSimulate,
  onReset,
}: AmbulancePanelProps) {
  const sourceLabel =
    detectionSource === "BOTH"
      ? "CAMERA + SOUND"
      : detectionSource === "CAMERA"
        ? "CAMERA ONLY"
        : detectionSource === "SOUND"
          ? "SOUND ONLY"
          : null;

  return (
    <div className="flex flex-col gap-4">
      {/* Alert banner */}
      {isDetected && (
        <div
          className="animate-emergency p-3 rounded-xl"
          style={{
            background: "rgba(255,51,51,0.12)",
            border: "2px solid #ff3333",
          }}
          data-ocid="ambulance.alert.panel"
        >
          <p
            className="text-sm font-bold text-center"
            style={{
              fontFamily: "Orbitron, sans-serif",
              color: "#ff4444",
              letterSpacing: "0.04em",
            }}
          >
            🚑 AMBULANCE DETECTED – PRIORITY ROUTE ACTIVE
          </p>
          {sourceLabel && (
            <p
              className="text-[10px] text-center mt-1"
              style={{
                fontFamily: "Share Tech Mono, monospace",
                color: "rgba(255,100,100,0.8)",
              }}
            >
              Detection Source: {sourceLabel}
            </p>
          )}
        </div>
      )}

      {/* Detection source badge */}
      {!isDetected && (
        <div
          className="flex items-center gap-2 flex-wrap"
          style={{
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            paddingBottom: 12,
          }}
        >
          {(["CAMERA", "SOUND", "BOTH"] as const).map((src) => (
            <span
              key={src}
              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{
                fontFamily: "Orbitron, sans-serif",
                color:
                  detectionSource === src
                    ? "#22d3ee"
                    : "rgba(255,255,255,0.25)",
                background:
                  detectionSource === src
                    ? "rgba(34,211,238,0.12)"
                    : "rgba(255,255,255,0.04)",
                border: `1px solid ${detectionSource === src ? "rgba(34,211,238,0.4)" : "rgba(255,255,255,0.08)"}`,
              }}
            >
              {src}
            </span>
          ))}
        </div>
      )}

      {/* Confidence bars */}
      <ConfidenceBar
        label="Camera Vision Confidence"
        icon="📷"
        value={cameraConfidence}
        color="cyan"
      />
      <ConfidenceBar
        label="Siren Sound Confidence"
        icon="🔊"
        value={sirenConfidence}
        color="yellow"
      />

      {/* Threshold note */}
      <p
        className="text-[10px]"
        style={{
          fontFamily: "Share Tech Mono, monospace",
          color: "rgba(255,255,255,0.3)",
        }}
      >
        Emergency triggers when BOTH sensors exceed 75% for 3s
      </p>

      {/* Buttons */}
      <div className="flex gap-3">
        {!isDetected ? (
          <button
            type="button"
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold tracking-[0.1em]"
            style={{
              fontFamily: "Orbitron, sans-serif",
              background:
                "linear-gradient(135deg, rgba(255,51,51,0.2), rgba(255,102,0,0.15))",
              border: "1px solid rgba(255,51,51,0.4)",
              color: "#ff6644",
              boxShadow: "0 0 16px rgba(255,51,51,0.2)",
            }}
            onClick={onSimulate}
            data-ocid="ambulance.simulate.button"
          >
            🚑 SIMULATE DETECTION
          </button>
        ) : (
          <button
            type="button"
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold tracking-[0.1em] btn-neon-gray"
            style={{ fontFamily: "Orbitron, sans-serif" }}
            onClick={onReset}
            data-ocid="ambulance.reset.button"
          >
            RESET DETECTION
          </button>
        )}
      </div>
    </div>
  );
}
