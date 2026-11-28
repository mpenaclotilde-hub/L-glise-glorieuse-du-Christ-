import { useEffect, useState } from "react";

export const WRITE_ON_CHARACTER_STEP_MS = 40;
export const WRITE_ON_CHARACTER_ANIMATION_MS = 120;

export function getWriteOnDuration(text, delay = 0) {
  const characterCount = Array.from(String(text ?? "")).length;
  if (characterCount === 0) return 0;
  return (
    delay +
    (characterCount - 1) * WRITE_ON_CHARACTER_STEP_MS +
    WRITE_ON_CHARACTER_ANIMATION_MS
  );
}

export function getWriteOnGroupDuration(parts) {
  return Math.max(
    0,
    ...parts.map(({ text, delay = 0 }) => getWriteOnDuration(text, delay)),
  );
}

export function useWriteOnCarousel(slideKey, durationMs, enabled = true) {
  const prefersReducedMotion = enabled && window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const effectiveDuration = prefersReducedMotion ? 0 : durationMs;
  const gateKey = JSON.stringify([slideKey, effectiveDuration]);
  const [completedGateKey, setCompletedGateKey] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const timer = window.setTimeout(
      () => setCompletedGateKey(gateKey),
      effectiveDuration,
    );
    return () => window.clearTimeout(timer);
  }, [effectiveDuration, enabled, gateKey]);

  return enabled && completedGateKey !== gateKey;
}
