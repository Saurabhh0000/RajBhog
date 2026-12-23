import { useEffect, useState } from "react";
import {
  Boxes,
  CheckCircle2,
  Edit3,
  IndianRupee,
  Plus,
  Ruler,
  X,
} from "lucide-react";
import "../styles/VariantForm.css";

export default function VariantForm({ productId, editing, onSave, onCancel }) {
  const [form, setForm] = useState(
    editing
      ? {
          unit: editing.unit || "",
          price: editing.price ?? "",
          stock: editing.stock ?? "",
          isActive: Boolean(editing.isActive),
        }
      : { unit: "", price: "", stock: "", isActive: true },
  );
  const [error, setError] = useState("");

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  const submit = (e) => {
    e?.preventDefault();
    if (!form.unit.trim()) {
      setError("Please enter a unit / pack size (e.g. 500g, 1L)");
      return;
    }
    if (form.unit.trim().length > 40) {
      setError("Unit label cannot exceed 40 characters");
      return;
    }
    if (form.price === "" || Number.isNaN(Number(form.price)) || Number(form.price) <= 0) {
      setError("Enter a valid price greater than ₹0");
      return;
    }
    if (
      form.stock === "" ||
      Number.isNaN(Number(form.stock)) ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      setError("Stock quantity must be a whole number (0 or more)");
      return;
    }
    setError("");
    onSave({
      ...form,
      unit: form.unit.trim(),
      productId,
      price: Number(form.price),
      stock: Number(form.stock),
    });
  };

  return (
    <div className="rvf-overlay" onClick={onCancel}>
      <div
        className="rvf-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rvf-header">
          <div className="rvf-header-left">
            <span className="rvf-header-icon">
              {editing ? <Edit3 size={17} /> : <Plus size={17} />}
            </span>
            <h3>{editing ? "Edit Variant" : "Add New Variant"}</h3>
          </div>
          <button
            type="button"
            className="rvf-close"
            onClick={onCancel}
            aria-label="Close variant form"
          >
            <X size={17} />
          </button>
        </div>

        <form className="rvf-body" onSubmit={submit} noValidate>
          <div className="rvf-field">
            <label className="rvf-label" htmlFor="rvf-unit">
              Unit / Pack Size
            </label>
            <div className="rvf-input-wrap">
              <Ruler size={15} className="rvf-input-icon" />
              <input
                id="rvf-unit"
                type="text"
                className="rvf-input"
                placeholder="e.g. 500g, 1kg, 250ml"
                value={form.unit}
                autoFocus
                onChange={(e) => {
                  setForm({ ...form, unit: e.target.value });
                  if (error) setError("");
                }}
              />
            </div>
          </div>

          <div className="rvf-row">
            <div className="rvf-field">
              <label className="rvf-label" htmlFor="rvf-price">
                Price (₹)
              </label>
              <div className="rvf-input-wrap">
                <IndianRupee size={15} className="rvf-input-icon" />
                <input
                  id="rvf-price"
                  type="number"
                  className="rvf-input"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => {
                    setForm({ ...form, price: e.target.value });
                    if (error) setError("");
                  }}
                />
              </div>
            </div>

            <div className="rvf-field">
              <label className="rvf-label" htmlFor="rvf-stock">
                Stock Quantity
              </label>
              <div className="rvf-input-wrap">
                <Boxes size={15} className="rvf-input-icon" />
                <input
                  id="rvf-stock"
                  type="number"
                  className="rvf-input"
                  placeholder="0"
                  min="0"
                  value={form.stock}
                  onChange={(e) => {
                    setForm({ ...form, stock: e.target.value });
                    if (error) setError("");
                  }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`rvf-status-card ${form.isActive ? "is-on" : ""}`}
            onClick={() => setForm({ ...form, isActive: !form.isActive })}
            aria-pressed={form.isActive}
          >
            <div>
              <strong>{form.isActive ? "Active Variant" : "Hidden Variant"}</strong>
              <small>
                {form.isActive
                  ? "Visible and available for purchase"
                  : "Hidden from the storefront"}
              </small>
            </div>
            <span className={`rvd-switch ${form.isActive ? "on" : "off"}`}>
              <span className="rvd-switch-thumb" />
            </span>
          </button>

          {error && <p className="rvf-error">{error}</p>}

          <div className="rvf-footer">
            <button type="button" className="rvf-btn-cancel" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="rvf-btn-save">
              <CheckCircle2 size={15} />
              <span>{editing ? "Update Variant" : "Save Variant"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
