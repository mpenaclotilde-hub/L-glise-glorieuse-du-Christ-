import {
  WRITE_ON_CHARACTER_ANIMATION_MS,
  WRITE_ON_CHARACTER_STEP_MS,
} from "./writeOnCarousel.js";
import "./WriteOnText.css";

export function WriteOnText({ text, delay = 0, className = "" }) {
  const content = String(text ?? "");
  const segments = content.match(/\s+|[^\s]+/gu) || [];

  return (
    <span
      className={`write-on-text${className ? ` ${className}` : ""}`}
      aria-label={content}
    >
      {segments.map((segment, index) => {
        const characterCount = Array.from(segment).length;
        const segmentOffset = segments
          .slice(0, index)
          .reduce((offset, previous) => offset + Array.from(previous).length, 0);

        if (/^\s+$/u.test(segment)) {
          return (
            <span key={`${index}-${segment}`} aria-hidden="true">
              {segment}
            </span>
          );
        }

        return (
          <span
            key={`${index}-${segment}`}
            className="write-on-word"
            aria-hidden="true"
            style={{
              animationDelay: `${
                delay + segmentOffset * WRITE_ON_CHARACTER_STEP_MS
              }ms`,
              animationDuration: `${
                Math.max(0, characterCount - 1) *
                  WRITE_ON_CHARACTER_STEP_MS +
                WRITE_ON_CHARACTER_ANIMATION_MS
              }ms`,
            }}
          >
            {segment}
          </span>
        );
      })}
    </span>
  );
}
