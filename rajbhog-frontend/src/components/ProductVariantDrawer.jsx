import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Boxes,
  CheckCircle2,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  Plus,
  Edit3,
  X,
} from "lucide-react";
import {
  fetchVariantsByProduct,
  createVariant,
  updateVariant,
  toggleVariantStatus,
} from "../api/admin/adminProductVariantApi";
import VariantForm from "./VariantForm";
import "../styles/AdminProductVariants.css";

export default function ProductVariantDrawer({ product, onClose }) {
  const [variants, setVariants] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  /* Initial fetch */
  useEffect(() => {
    let active = true;
    fetchVariantsByProduct(product.id)
      .then((res) => {
        if (active) setVariants(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load variants");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [product.id]);

  /* Body scroll lock & Escape */
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !showForm) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, showForm]);

  const reloadVariants = async () => {
    try {
      const res = await fetchVariantsByProduct(product.id);
      setVariants(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to refresh variants");
    }
  };

  const saveVariant = async (data) => {
    try {
      if (editing) {
        await updateVariant(editing.id, data);
        toast.success("Variant updated");
      } else {
        await createVariant(data);
        toast.success("Variant added");
      }
      setShowForm(false);
      setEditing(null);
      await reloadVariants();
    } catch {
      toast.error("Failed to save variant");
    }
  };

  const handleToggle = async (v) => {
    try {
      setTogglingId(v.id);
      const res = await toggleVariantStatus(v.id);
      const updated = res.data;
      setVariants((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        `${v.unit || v.name || "Variant"} marked as ${
          updated.isActive ? "Active" : "Hidden"
        }`,
      );
    } catch {
      toast.error("Failed to update variant status");
    } finally {
      setTogglingId(null);
    }
  };

  const activeCount = variants.filter((v) => v.isActive).length;
  const inactiveCount = variants.length - activeCount;

  return (
    <>
      <div className="rvd-backdrop" onClick={onClose} aria-hidden="true" />

      <aside
        className="rvd-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} variants`}
      >
        <div className="rvd-header">
          <div className="rvd-header-left">
            <span className="rvd-header-icon">
              <Package size={19} />
            </span>
            <div className="rvd-header-text">
              <h2 title={product.name}>{product.name}</h2>
              <p>Pack Sizes &amp; Variants</p>
            </div>
          </div>
          <button
            type="button"
            className="rvd-close-btn"
            onClick={onClose}
            aria-label="Close variants drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rvd-stats">
          <div className="rvd-stat">
            <span className="rvd-stat-icon is-maroon">
              <Boxes size={15} />
            </span>
            <div>
              <strong>{variants.length}</strong>
              <span>Total</span>
            </div>
          </div>
          <div className="rvd-stat">
            <span className="rvd-stat-icon is-green">
              <CheckCircle2 size={15} />
            </span>
            <div>
              <strong>{activeCount}</strong>
              <span>Active</span>
            </div>
          </div>
          <div className="rvd-stat">
            <span className="rvd-stat-icon is-rose">
              <EyeOff size={15} />
            </span>
            <div>
              <strong>{inactiveCount}</strong>
              <span>Hidden</span>
            </div>
          </div>
        </div>

        <div className="rvd-add-bar">
          <button
            type="button"
            className="rvd-btn-add"
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span>Add New Variant</span>
          </button>
        </div>

        <div className="rvd-body">
          {loading ? (
            <div className="rvd-state">
              <Loader2 size={28} className="rvd-spin" />
              <p>Loading variants…</p>
            </div>
          ) : variants.length === 0 ? (
            <div className="rvd-state">
              <span className="rvd-empty-icon">
                <Layers size={26} />
              </span>
              <h3>No Variants Yet</h3>
              <p>Add pack sizes like 250g, 500g, or 1L with pricing &amp; stock.</p>
            </div>
          ) : (
            variants.map((v) => {
              const title = v.unit || v.name || "Standard Pack";
              const lowStock = v.stock != null && Number(v.stock) <= 5;
              return (
                <div
                  key={v.id}
                  className={`rvd-card ${!v.isActive ? "is-hidden" : ""}`}
                >
                  <div className="rvd-card-top">
                    <div className="rvd-card-thumb">
                      {v.imageUrl ? (
                        <img src={v.imageUrl} alt={title} />
                      ) : (
                        <ImageIcon size={18} />
                      )}
                    </div>
                    <div className="rvd-card-info">
                      <span className="rvd-card-title">{title}</span>
                      <div className="rvd-tags">
                        {v.price != null && (
                          <span className="rvd-tag is-price">
                            ₹{Number(v.price).toLocaleString("en-IN")}
                          </span>
                        )}
                        {v.stock != null && (
                          <span
                            className={`rvd-tag ${
                              lowStock ? "is-low" : "is-stock"
                            }`}
                          >
                            {v.stock} in stock
                          </span>
                        )}
                        {v.sku && <span className="rvd-tag">#{v.sku}</span>}
                      </div>
                    </div>
                    <span
                      className={`rvd-badge ${
                        v.isActive ? "is-active" : "is-hidden"
                      }`}
                    >
                      {v.isActive ? "Live" : "Hidden"}
                    </span>
                  </div>

                  <div className="rvd-card-actions">
                    <button
                      type="button"
                      className="rvd-btn-edit"
                      onClick={() => {
                        setEditing(v);
                        setShowForm(true);
                      }}
                    >
                      <Edit3 size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className={`rvd-switch ${v.isActive ? "on" : "off"}`}
                      disabled={togglingId === v.id}
                      onClick={() => handleToggle(v)}
                      title={v.isActive ? "Hide variant" : "Activate variant"}
                      aria-label={`Toggle ${title}`}
                    >
                      <span className="rvd-switch-thumb" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {showForm && (
          <VariantForm
            productId={product.id}
            editing={editing}
            onSave={saveVariant}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
          />
        )}
      </aside>
    </>
  );
}
