import { useEffect, useState } from "react";
import { getNextDirectTime } from "../services/directCountdown.js";

export default function DirectCountdown({ announcements }) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const target = getNextDirectTime(announcements, now);
  if (!target) {
    return (
      <div className="egc-site-countdown" role="status">
        <span>Prochain direct</span>
        <strong>Horaire non communiqué</strong>
      </div>
    );
  }

  const totalSeconds = Math.max(0, Math.floor((target - now) / 1000));
  const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, "0");
  const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");

  return (
    <div
      className="egc-site-countdown"
      role="timer"
      aria-label={`Prochain direct dans ${hours} heures, ${minutes} minutes et ${seconds} secondes`}
    >
      <span>Prochain direct dans</span>
      <strong>{hours}:{minutes}:{seconds}</strong>
    </div>
  );
}
