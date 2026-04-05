import type { CSSProperties } from "react";

type ActiveColor = "red" | "yellow" | "green";

interface TrafficLightProps {
  label: string;
  activeColor: ActiveColor;
  isFlashing: boolean;
}

function LightBulb({
  color,
  isActive,
  isFlashing,
  neonColor,
}: {
  color: string;
  isActive: boolean;
  isFlashing: boolean;
  neonColor: string;
}) {
  let style: CSSProperties = {};
  const className = "w-9 h-9 rounded-full transition-all duration-300";

  if (isActive) {
    if (isFlashing && color === "red") {
      style = {
        backgroundColor: neonColor,
        animation: "flash-red-all 0.5s ease-in-out infinite",
      };
    } else if (color === "green") {
      style = {
        backgroundColor: neonColor,
        animation: "pulse-green 2s ease-in-out infinite",
      };
    } else if (color === "yellow") {
      style = {
        backgroundColor: neonColor,
        animation: "pulse-yellow 2s ease-in-out infinite",
      };
    } else {
      style = {
        backgroundColor: neonColor,
        boxShadow: `0 0 20px 8px ${neonColor}, 0 0 40px 15px ${neonColor}55`,
      };
    }
  } else {
    style = { backgroundColor: neonColor, opacity: 0.18 };
  }

  return <div className={className} style={style} />;
}

export function TrafficLight({
  label,
  activeColor,
  isFlashing,
}: TrafficLightProps) {
  const effectiveColor = isFlashing ? "red" : activeColor;

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Direction label */}
      <span
        className="text-xs font-bold tracking-[0.25em] text-white/60"
        style={{ fontFamily: "Orbitron, sans-serif" }}
      >
        {label}
      </span>

      {/* Light housing */}
      <div
        className="flex flex-col items-center gap-3 px-4 py-5 rounded-2xl"
        style={{
          background: "rgba(0,0,0,0.5)",
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow:
            "0 4px 24px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        {/* Red light */}
        <LightBulb
          color="red"
          isActive={effectiveColor === "red"}
          isFlashing={isFlashing}
          neonColor="#ff3333"
        />

        {/* Yellow light */}
        <LightBulb
          color="yellow"
          isActive={effectiveColor === "yellow"}
          isFlashing={false}
          neonColor="#ffcc00"
        />

        {/* Green light */}
        <LightBulb
          color="green"
          isActive={effectiveColor === "green"}
          isFlashing={false}
          neonColor="#00ff88"
        />
      </div>
    </div>
  );
}
