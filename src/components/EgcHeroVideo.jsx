import { useEffect, useRef, useState } from "react";
import heroAnimation from "../assets/egc-animated-logo-once.gif";

const ANIMATION_DURATION_MS = 5000;
const SCROLL_SETTLE_MS = 120;

export default function EgcHeroVideo() {
  const visualRef = useRef(null);
  const hasStartedRef = useRef(false);
  const lastStartedAtRef = useRef(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [playbackKey, setPlaybackKey] = useState(0);

  useEffect(() => {
    const visual = visualRef.current;
    if (!visual) return undefined;

    let scrollTimeout;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !hasStartedRef.current) {
        hasStartedRef.current = true;
        setHasStarted(true);
      }
    }, { threshold: 0.1 });

    const handleScroll = () => {
      if (!hasStartedRef.current) return;

      window.clearTimeout(scrollTimeout);
      scrollTimeout = window.setTimeout(() => {
        const hasFinished = Date.now() - lastStartedAtRef.current >= ANIMATION_DURATION_MS;
        if (lastStartedAtRef.current > 0 && hasFinished) {
          lastStartedAtRef.current = Date.now();
          setPlaybackKey((key) => key + 1);
        }
      }, SCROLL_SETTLE_MS);
    };

    observer.observe(visual);
    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleScroll, true);
      window.clearTimeout(scrollTimeout);
    };
  }, []);

  return (
    <div
      ref={visualRef}
      className="egc-site-hero-visual"
      role="img"
      aria-label="Un aigle se pose sur le logo EGC"
    >
      {hasStarted && (
        <img
          key={playbackKey}
          src={heroAnimation}
          alt=""
          aria-hidden="true"
          onLoad={() => {
            lastStartedAtRef.current = Date.now();
          }}
        />
      )}
    </div>
  );
}
