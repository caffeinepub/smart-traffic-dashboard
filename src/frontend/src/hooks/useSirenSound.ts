import { useCallback, useEffect, useRef } from "react";

/**
 * Generates an ambulance siren sound using Web Audio API.
 * The siren oscillates between two frequencies (hi/lo wail) continuously
 * while `active` is true.
 */
export function useSirenSound(active: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isHighRef = useRef(true);

  const stopSiren = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (oscillatorRef.current) {
      try {
        gainRef.current?.gain.setTargetAtTime(
          0,
          ctxRef.current!.currentTime,
          0.05,
        );
        setTimeout(() => {
          oscillatorRef.current?.stop();
          oscillatorRef.current?.disconnect();
          oscillatorRef.current = null;
        }, 150);
      } catch (_) {
        // already stopped
      }
    }
  }, []);

  const startSiren = useCallback(() => {
    // Create or resume AudioContext
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    // Stop any existing siren first
    stopSiren();

    // Oscillator (sawtooth wave = harsh siren-like tone)
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.value = 800; // start high
    gain.gain.value = 0.18; // moderate volume

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    oscillatorRef.current = osc;
    gainRef.current = gain;
    isHighRef.current = true;

    // Alternate between 800 Hz and 500 Hz every 400ms (classic two-tone wail)
    intervalRef.current = setInterval(() => {
      if (!oscillatorRef.current || !ctxRef.current) return;
      const now = ctxRef.current.currentTime;
      if (isHighRef.current) {
        oscillatorRef.current.frequency.setTargetAtTime(500, now, 0.08);
      } else {
        oscillatorRef.current.frequency.setTargetAtTime(800, now, 0.08);
      }
      isHighRef.current = !isHighRef.current;
    }, 400);
  }, [stopSiren]);

  useEffect(() => {
    if (active) {
      startSiren();
    } else {
      stopSiren();
    }
    return () => {
      stopSiren();
    };
  }, [active, startSiren, stopSiren]);

  return { startSiren, stopSiren };
}
