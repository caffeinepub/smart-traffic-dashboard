import { useCallback, useEffect, useRef, useState } from "react";

export type ViolationType = "SIGNAL_JUMP" | "WRONG_DIRECTION";
export type ViolationStatus = "PENDING" | "RESOLVED";
export type ViolationDirection = "NORTH" | "EAST" | "WEST";

export interface Violation {
  id: string;
  timestamp: string;
  direction: ViolationDirection;
  plate: string;
  type: ViolationType;
  status: ViolationStatus;
}

const DIRECTIONS: ViolationDirection[] = ["NORTH", "EAST", "WEST"];
const VIOLATION_TYPES: ViolationType[] = ["SIGNAL_JUMP", "WRONG_DIRECTION"];

function randomPlate(): string {
  const letters = "ABCDEFGHJKLMNPRSTUVWXYZ";
  // digits used implicitly via index access
  const l1 = letters[Math.floor(Math.random() * letters.length)];
  const l2 = letters[Math.floor(Math.random() * letters.length)];
  const d1 = Math.floor(Math.random() * 10);
  const d2 = Math.floor(Math.random() * 10);
  const d3 = Math.floor(Math.random() * 10);
  const d4 = Math.floor(Math.random() * 10);
  const l3 = letters[Math.floor(Math.random() * letters.length)];
  const l4 = letters[Math.floor(Math.random() * letters.length)];
  return `${l1}${l2}-${d1}${d2}${d3}${d4}-${l3}${l4}`;
}

function generateViolation(extraData?: Partial<Violation>): Violation {
  return {
    id: `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    direction: DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)],
    plate: randomPlate(),
    type: VIOLATION_TYPES[Math.floor(Math.random() * VIOLATION_TYPES.length)],
    status: "PENDING",
    ...extraData,
  };
}

const INITIAL_VIOLATIONS: Violation[] = [
  {
    id: "v_init_001",
    timestamp: new Date(Date.now() - 240000).toISOString(),
    direction: "NORTH",
    plate: "KL-4821-MN",
    type: "SIGNAL_JUMP",
    status: "RESOLVED",
  },
  {
    id: "v_init_002",
    timestamp: new Date(Date.now() - 180000).toISOString(),
    direction: "EAST",
    plate: "XR-7734-DQ",
    type: "WRONG_DIRECTION",
    status: "RESOLVED",
  },
  {
    id: "v_init_003",
    timestamp: new Date(Date.now() - 90000).toISOString(),
    direction: "WEST",
    plate: "BT-1192-HV",
    type: "SIGNAL_JUMP",
    status: "PENDING",
  },
  {
    id: "v_init_004",
    timestamp: new Date(Date.now() - 45000).toISOString(),
    direction: "NORTH",
    plate: "PZ-6603-AS",
    type: "WRONG_DIRECTION",
    status: "PENDING",
  },
];

export function useViolationLog() {
  const [violations, setViolations] = useState<Violation[]>(INITIAL_VIOLATIONS);
  const violationsRef = useRef(violations);
  useEffect(() => {
    violationsRef.current = violations;
  }, [violations]);

  const addViolation = useCallback((extraData?: Partial<Violation>) => {
    const v = generateViolation(extraData);
    setViolations((prev) => {
      const next = [v, ...prev];
      return next.slice(0, 50);
    });
    return v;
  }, []);

  const resolveViolation = useCallback((id: string) => {
    setViolations((prev) =>
      prev.map((v) =>
        v.id === id ? { ...v, status: "RESOLVED" as ViolationStatus } : v,
      ),
    );
  }, []);

  const clearAll = useCallback(() => {
    setViolations([]);
  }, []);

  // Auto-generate violations every 20-40 seconds
  useEffect(() => {
    function scheduleNext() {
      const delay = 20000 + Math.random() * 20000;
      return setTimeout(() => {
        const count = Math.random() > 0.5 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          setViolations((prev) => {
            const v = generateViolation();
            const next = [v, ...prev];
            return next.slice(0, 50);
          });
        }
        timerRef.current = scheduleNext();
      }, delay);
    }
    const timerRef = { current: scheduleNext() };
    return () => clearTimeout(timerRef.current);
  }, []);

  return { violations, addViolation, resolveViolation, clearAll };
}
