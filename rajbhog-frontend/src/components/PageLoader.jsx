// src/components/PageLoader.jsx
export default function PageLoader({
  message = "Loading…",
  fullScreen = false,
  compact = false,
}) {
  const classes = [
    "rpl",
    fullScreen ? "rpl--full" : "",
    compact ? "rpl--compact" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} role="status" aria-live="polite" aria-busy="true">
      <div className="rpl-orb" aria-hidden="true">
        <span className="rpl-ring rpl-ring--outer" />
        <span className="rpl-ring rpl-ring--inner" />
        <span className="rpl-dot" />
      </div>
      {message && <p className="rpl-label">{message}</p>}
    </div>
  );
}
