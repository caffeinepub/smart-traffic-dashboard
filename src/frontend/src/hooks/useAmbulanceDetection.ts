import { useCallback, useEffect, useRef, useState } from "react";

export type DetectionSource = "CAMERA" | "SOUND" | "BOTH" | null;

export interface AmbulanceState {
  cameraConfidence: number;
  sirenConfidence: number;
  isDetected: boolean;
  detectionSource: DetectionSource;
}

export function useAmbulanceDetection(
  onEmergency?: (source: DetectionSource) => void,
) {
  const [cameraConfidence, setCameraConfidence] = useState(0);
  const [sirenConfidence, setSirenConfidence] = useState(0);
  const [isDetected, setIsDetected] = useState(false);
  const [detectionSource, setDetectionSource] = useState<DetectionSource>(null);
  const pendingTriggerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDetectedRef = useRef(isDetected);
  const onEmergencyRef = useRef(onEmergency);

  useEffect(() => {
    isDetectedRef.current = isDetected;
  }, [isDetected]);
  useEffect(() => {
    onEmergencyRef.current = onEmergency;
  }, [onEmergency]);

  // Randomly fluctuate confidence values every 2s
  useEffect(() => {
    const interval = setInterval(() => {
      if (isDetectedRef.current) return;

      setCameraConfidence((prev) => {
        const delta = (Math.random() - 0.5) * 20;
        return Math.max(0, Math.min(70, prev + delta));
      });
      setSirenConfidence((prev) => {
        const delta = (Math.random() - 0.5) * 18;
        return Math.max(0, Math.min(70, prev + delta));
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Auto-trigger when both exceed 75%
  useEffect(() => {
    if (isDetected) return;

    if (cameraConfidence >= 75 && sirenConfidence >= 75) {
      if (!pendingTriggerRef.current) {
        pendingTriggerRef.current = setTimeout(() => {
          if (!isDetectedRef.current) {
            const source: DetectionSource = "BOTH";
            setIsDetected(true);
            setDetectionSource(source);
            if (onEmergencyRef.current) onEmergencyRef.current(source);
          }
          pendingTriggerRef.current = null;
        }, 3000);
      }
    } else {
      if (pendingTriggerRef.current) {
        clearTimeout(pendingTriggerRef.current);
        pendingTriggerRef.current = null;
      }
    }
  }, [cameraConfidence, sirenConfidence, isDetected]);

  const simulateDetection = useCallback(() => {
    const camVal = 80 + Math.random() * 20;
    const sirenVal = 80 + Math.random() * 20;
    setCameraConfidence(camVal);
    setSirenConfidence(sirenVal);

    const source: DetectionSource =
      camVal >= 75 && sirenVal >= 75
        ? "BOTH"
        : camVal >= 75
          ? "CAMERA"
          : "SOUND";

    setIsDetected(true);
    setDetectionSource(source);
    if (onEmergencyRef.current) onEmergencyRef.current(source);
  }, []);

  const resetDetection = useCallback(() => {
    if (pendingTriggerRef.current) {
      clearTimeout(pendingTriggerRef.current);
      pendingTriggerRef.current = null;
    }
    setIsDetected(false);
    setDetectionSource(null);
    setCameraConfidence(0);
    setSirenConfidence(0);
  }, []);

  return {
    cameraConfidence,
    sirenConfidence,
    isDetected,
    detectionSource,
    simulateDetection,
    resetDetection,
  };
}
