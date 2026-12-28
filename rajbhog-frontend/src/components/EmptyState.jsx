import { Link } from "react-router-dom";
import "../styles/EmptyState.css";

/**
 * Reusable, helpful empty state with optional eyebrow, explanation, tips, and CTA buttons.
 */
export default function EmptyState({
  icon: Icon,
  eyebrow,
  title,
  description,
  tips = [],
  primaryAction,
  secondaryAction,
  compact = false,
  className = "",
}) {
  const renderAction = (action, variantClass) => {
    if (!action) return null;
    if (action.to) {
      return (
        <Link to={action.to} className={variantClass}>
          {action.icon}
          <span>{action.label}</span>
        </Link>
      );
    }
    return (
      <button type="button" className={variantClass} onClick={action.onClick}>
        {action.icon}
        <span>{action.label}</span>
      </button>
    );
  };

  return (
    <div
      className={`rbe-empty ${compact ? "is-compact" : ""} ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      {Icon && (
        <span className="rbe-empty-ico" aria-hidden="true">
          <Icon size={compact ? 22 : 28} />
        </span>
      )}

      {eyebrow && <span className="rbe-empty-eyebrow">{eyebrow}</span>}

      {title && <h3 className="rbe-empty-title">{title}</h3>}

      {description && <p className="rbe-empty-desc">{description}</p>}

      {tips.length > 0 && (
        <ul className="rbe-empty-tips">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      )}

      {(primaryAction || secondaryAction) && (
        <div className="rbe-empty-actions">
          {renderAction(primaryAction, "rbe-btn-primary")}
          {renderAction(secondaryAction, "rbe-btn-outline")}
        </div>
      )}
    </div>
  );
}
