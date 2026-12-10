import { useEffect, useRef, useState } from "react";

const numberFormatter = new Intl.NumberFormat("fr-FR");

export default function AnimatedNumber({ value, delay = 0 }) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const currentValue = useRef(0);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let frameId;
    let timeoutId;
    const from = currentValue.current;
    const duration = 850;

    const animate = (startTime) => {
      const step = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const easedProgress = 1 - ((1 - progress) ** 3);
        const nextValue = Math.round(from + ((target - from) * easedProgress));
        currentValue.current = nextValue;
        setDisplayValue(nextValue);

        if (progress < 1) frameId = requestAnimationFrame(step);
      };

      frameId = requestAnimationFrame(step);
    };

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      frameId = requestAnimationFrame(() => {
        currentValue.current = target;
        setDisplayValue(target);
      });
    } else {
      timeoutId = window.setTimeout(() => animate(performance.now()), delay);
    }

    return () => {
      window.clearTimeout(timeoutId);
      window.cancelAnimationFrame(frameId);
    };
  }, [delay, target]);

  return (
    <span aria-label={numberFormatter.format(target)}>
      {numberFormatter.format(displayValue)}
    </span>
  );
}
