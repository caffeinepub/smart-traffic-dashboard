import type { Violation } from "../hooks/useViolationLog";

interface ViolationTableProps {
  violations: Violation[];
  onResolve: (id: string) => void;
  onClearAll: () => void;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function ViolationTable({
  violations,
  onResolve,
  onClearAll,
}: ViolationTableProps) {
  const pendingCount = violations.filter((v) => v.status === "PENDING").length;

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3
            className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase"
            style={{ fontFamily: "Orbitron, sans-serif" }}
          >
            Violation History
          </h3>
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{
              fontFamily: "Share Tech Mono, monospace",
              color:
                violations.length > 0 ? "#ff3333" : "rgba(255,255,255,0.4)",
              background:
                violations.length > 0
                  ? "rgba(255,51,51,0.12)"
                  : "rgba(255,255,255,0.06)",
              border: `1px solid ${violations.length > 0 ? "rgba(255,51,51,0.3)" : "rgba(255,255,255,0.1)"}`,
            }}
          >
            {violations.length} total · {pendingCount} pending
          </span>
        </div>
        {violations.length > 0 && (
          <button
            type="button"
            className="text-[10px] font-bold px-3 py-1 rounded-lg btn-neon-gray"
            style={{
              fontFamily: "Orbitron, sans-serif",
              letterSpacing: "0.1em",
            }}
            onClick={onClearAll}
            data-ocid="violations.clear_all.button"
          >
            CLEAR ALL
          </button>
        )}
      </div>

      {/* Table */}
      {violations.length === 0 ? (
        <div
          className="flex items-center justify-center py-10 rounded-xl"
          style={{
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
          data-ocid="violations.empty_state"
        >
          <span
            className="text-xs"
            style={{
              fontFamily: "Share Tech Mono, monospace",
              color: "rgba(255,255,255,0.3)",
            }}
          >
            No violations recorded
          </span>
        </div>
      ) : (
        <div
          className="overflow-auto rounded-xl"
          style={{
            maxHeight: 300,
            border: "1px solid rgba(255,255,255,0.08)",
          }}
          data-ocid="violations.table"
        >
          <table className="w-full" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "rgba(255,255,255,0.04)",
                  position: "sticky",
                  top: 0,
                  zIndex: 1,
                }}
              >
                {["TIME", "DIR", "PLATE", "TYPE", "STATUS", "ACTION"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-3 py-2.5 text-left"
                      style={{
                        fontFamily: "Orbitron, sans-serif",
                        fontSize: 9,
                        letterSpacing: "0.15em",
                        color: "rgba(255,255,255,0.35)",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {violations.map((v, idx) => {
                const isOdd = idx % 2 === 1;
                return (
                  <tr
                    key={v.id}
                    style={{
                      background: isOdd
                        ? "rgba(255,255,255,0.015)"
                        : "transparent",
                      borderBottom: "1px solid rgba(255,255,255,0.04)",
                    }}
                    data-ocid={`violations.row.${idx + 1 <= 10 ? idx + 1 : "n"}`}
                  >
                    <td
                      className="px-3 py-2"
                      style={{
                        fontFamily: "Share Tech Mono, monospace",
                        fontSize: 11,
                        color: "rgba(255,255,255,0.55)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatTime(v.timestamp)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                        style={{
                          fontFamily: "Orbitron, sans-serif",
                          color:
                            v.direction === "NORTH"
                              ? "#22d3ee"
                              : v.direction === "EAST"
                                ? "#ffcc00"
                                : "#00ff88",
                          background:
                            v.direction === "NORTH"
                              ? "rgba(34,211,238,0.1)"
                              : v.direction === "EAST"
                                ? "rgba(255,204,0,0.1)"
                                : "rgba(0,255,136,0.1)",
                        }}
                      >
                        {v.direction}
                      </span>
                    </td>
                    <td
                      className="px-3 py-2"
                      style={{
                        fontFamily: "Share Tech Mono, monospace",
                        fontSize: 11,
                        color: "rgba(255,255,255,0.8)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {v.plate}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                        style={{
                          fontFamily: "Share Tech Mono, monospace",
                          color:
                            v.type === "SIGNAL_JUMP" ? "#ff3333" : "#ffcc00",
                          background:
                            v.type === "SIGNAL_JUMP"
                              ? "rgba(255,51,51,0.12)"
                              : "rgba(255,204,0,0.12)",
                          border: `1px solid ${v.type === "SIGNAL_JUMP" ? "rgba(255,51,51,0.3)" : "rgba(255,204,0,0.3)"}`,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {v.type === "SIGNAL_JUMP" ? "SIGNAL JUMP" : "WRONG DIR"}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                        style={{
                          fontFamily: "Share Tech Mono, monospace",
                          color:
                            v.status === "RESOLVED" ? "#00ff88" : "#ffcc00",
                          background:
                            v.status === "RESOLVED"
                              ? "rgba(0,255,136,0.12)"
                              : "rgba(255,204,0,0.12)",
                          border: `1px solid ${v.status === "RESOLVED" ? "rgba(0,255,136,0.3)" : "rgba(255,204,0,0.3)"}`,
                        }}
                      >
                        {v.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {v.status === "PENDING" ? (
                        <button
                          type="button"
                          className="text-[9px] font-bold px-2 py-1 rounded btn-neon-green"
                          style={{
                            fontFamily: "Orbitron, sans-serif",
                            letterSpacing: "0.08em",
                          }}
                          onClick={() => onResolve(v.id)}
                          data-ocid={"violations.resolve.button"}
                        >
                          RESOLVE
                        </button>
                      ) : (
                        <span
                          style={{
                            fontFamily: "Share Tech Mono",
                            fontSize: 10,
                            color: "rgba(255,255,255,0.2)",
                          }}
                        >
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
