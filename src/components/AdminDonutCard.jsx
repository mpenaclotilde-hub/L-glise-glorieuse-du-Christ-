import AnimatedNumber from "./AnimatedNumber.jsx";

const DONUT_CIRCUMFERENCE = 2 * Math.PI * 43;

const METRIC_CLASSES = {
  "is-pending": "admin-donut-metric-pending",
  "is-confirmed": "admin-donut-metric-confirmed",
  "is-rejected": "admin-donut-metric-rejected",
  "is-role": "admin-donut-metric-role",
};

export default function AdminDonutCard({
  eyebrow,
  title,
  value,
  total,
  centerLabel,
  metrics,
  variant = "donut",
  animationKey = 0,
}) {
  const safeTotal = Number.isFinite(total) ? Math.max(total, 0) : 0;
  const safeValue = Number.isFinite(value) ? Math.max(value, 0) : 0;
  const percentage = safeTotal > 0
    ? Math.min(Math.round((safeValue / safeTotal) * 100), 100)
    : 0;
  const progressStart = variant === "gauge" ? 100 : DONUT_CIRCUMFERENCE;
  const progressEnd = variant === "gauge"
    ? 100 - percentage
    : DONUT_CIRCUMFERENCE * (1 - percentage / 100);

  return (
    <article className={`admin-analytics-card admin-donut-card${variant === "gauge" ? " is-gauge-card" : ""}`}>
      <div className="admin-panel-heading">
        <div>
          <span className="admin-panel-eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
      </div>
      <div className="admin-donut-content">
        <div
          className={`admin-donut${variant === "gauge" ? " is-gauge" : ""}`}
          role="img"
          aria-label={`${title} : ${percentage} %, ${safeValue} sur ${safeTotal}`}
        >
          <svg
            className="admin-donut-svg"
            viewBox={variant === "gauge" ? "0 0 100 60" : "0 0 100 100"}
            aria-hidden="true"
          >
            {variant === "gauge" ? (
              <>
                <path className="admin-donut-track" d="M 8 54 A 42 42 0 0 1 92 54" pathLength="100" />
                <path
                  className="admin-donut-progress"
                  d="M 8 54 A 42 42 0 0 1 92 54"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={progressStart}
                  style={{
                    "--donut-start-offset": progressStart,
                    "--donut-end-offset": progressEnd,
                  }}
                  key={`gauge-${animationKey}-${percentage}`}
                />
              </>
            ) : (
              <>
                <circle className="admin-donut-track" cx="50" cy="50" r="43" />
                <circle
                  className="admin-donut-progress"
                  cx="50"
                  cy="50"
                  r="43"
                  strokeDasharray={DONUT_CIRCUMFERENCE}
                  strokeDashoffset={progressStart}
                  transform="rotate(-90 50 50)"
                  style={{
                    "--donut-start-offset": progressStart,
                    "--donut-end-offset": progressEnd,
                  }}
                  key={`donut-${animationKey}-${percentage}`}
                />
              </>
            )}
          </svg>
          <div className="admin-donut-center">
            <strong><AnimatedNumber key={animationKey} value={percentage} />%</strong>
            <span>{centerLabel}</span>
          </div>
        </div>
        <ul className="admin-donut-legend">
          {metrics.map((metric) => (
            <li key={metric.label}>
              <span className={`admin-donut-marker ${METRIC_CLASSES[metric.className] || "admin-donut-metric-role"}`} />
              <span>{metric.label}</span>
              <strong><AnimatedNumber value={metric.value} /></strong>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
