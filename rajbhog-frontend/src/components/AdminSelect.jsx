import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import "../styles/AdminSelect.css";

/**
 * Reusable themed dropdown for Admin Console pages.
 * Pass `onOpenChange` so parent cards/rows elevate z-index while open.
 */
export default function AdminSelect({
  icon,
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = "Select option",
  disabled = false,
  loading = false,
  compact = false,
  fullWidth = false,
  minWidth,
  align = "left",
  dropUp = false,
  onOpenChange,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const LeadIcon = icon;
  const active = options.find((o) => String(o.value) === String(value));

  const setOpenState = (next) => {
    const val = typeof next === "function" ? next(open) : next;
    setOpen(val);
    onOpenChange?.(val);
  };

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        onOpenChange?.(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        onOpenChange?.(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open, onOpenChange]);

  return (
    <div
      className={`radx-dd ${compact ? "is-compact" : ""} ${
        fullWidth ? "is-full" : ""
      }`}
      style={!fullWidth && minWidth ? { minWidth } : undefined}
      ref={ref}
    >
      <button
        type="button"
        className={`radx-dd-trigger ${open ? "is-open" : ""}`}
        disabled={disabled || loading}
        onClick={() => setOpenState((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        {LeadIcon && <LeadIcon size={14} className="radx-dd-lead" />}
        {active?.dot && <i className={`radx-dot tone-${active.dot}`} />}
        <span className={`radx-dd-label ${!active ? "is-placeholder" : ""}`}>
          {active ? active.label : placeholder}
        </span>
        {loading ? (
          <Loader2 size={13} className="radx-spin" />
        ) : (
          <ChevronDown
            size={14}
            className={`radx-dd-chevron ${open ? "is-rotated" : ""}`}
          />
        )}
      </button>

      {open && (
        <div
          className={`radx-dd-menu ${align === "right" ? "is-right" : ""} ${
            fullWidth ? "is-full" : ""
          } ${dropUp ? "is-up" : ""}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((opt) => {
            const selected = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={selected}
                className={`radx-dd-option ${selected ? "is-selected" : ""}`}
                onClick={() => {
                  setOpenState(false);
                  if (String(opt.value) !== String(value)) onChange(opt.value);
                }}
              >
                <span className="radx-dd-opt-left">
                  {opt.dot && <i className={`radx-dot tone-${opt.dot}`} />}
                  <span>{opt.label}</span>
                </span>
                {selected && <Check size={13} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
