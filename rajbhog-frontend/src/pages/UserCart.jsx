import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Package,
  Plus,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  getMyCart,
  updateQuantity,
  removeItem,
  clearCart,
} from "../api/user/cartApi";
import { getMyAddresses } from "../api/user/addressApi";
import { getAvailableCoupons } from "../api/user/couponApi";
import "../styles/UserPortal.css";

export default function UserCart() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [defaultAddress, setDefaultAddress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadCart = async () => {
    try {
      const res = await getMyCart();
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([getMyCart(), getMyAddresses()])
      .then(([cartRes, addrRes]) => {
        if (!active) return;
        setItems(Array.isArray(cartRes.data) ? cartRes.data : []);
        const addrs = Array.isArray(addrRes.data) ? addrRes.data : [];
        setDefaultAddress(addrs.find((a) => a.isDefault) || addrs[0] || null);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const subtotal = items.reduce((s, i) => s + Number(i.totalPrice || 0), 0);
  const itemCount = items.reduce((s, i) => s + Number(i.quantity || 0), 0);

  useEffect(() => {
    if (subtotal <= 0) return;
    let active = true;
    getAvailableCoupons(subtotal)
      .then((res) => {
        if (active) setCoupons(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setCoupons([]);
      });
    return () => {
      active = false;
    };
  }, [subtotal]);

  const handleQtyChange = async (id, qty) => {
    if (qty < 1) return;
    try {
      setBusyId(id);
      await updateQuantity(id, qty);
      await loadCart();
    } catch (e) {
      toast.error(
        e.response?.data?.message || "Couldn't update quantity. Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (id) => {
    try {
      setBusyId(id);
      await removeItem(id);
      toast.success("Item removed from cart");
      await loadCart();
    } catch {
      toast.error("Failed to remove item");
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async () => {
    try {
      await clearCart();
      setItems([]);
      setCoupons([]);
      toast.success("Cart cleared");
    } catch {
      toast.error("Failed to clear cart");
    }
  };

  const proceedToCheckout = () => {
    if (!defaultAddress) {
      toast.error("Please add a delivery address before checkout");
      navigate("/user/settings");
      return;
    }
    navigate("/user/checkout");
  };

  if (loading) {
    return (
      <div className="rup-page">
        <div className="rup-loading">
          <Loader2 size={28} className="rup-spin" />
          <span>Loading your cart…</span>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rup-page">
        <div className="rup-empty" style={{ padding: "68px 22px" }}>
          <span className="rup-empty-ico">
            <ShoppingCart size={28} />
          </span>
          <h3>Your cart is empty</h3>
          <p>
            Explore fresh groceries, spices, cooking oils, and daily essentials
            from RAJBHOG.
          </p>
          <button
            type="button"
            className="rup-btn-primary"
            onClick={() => navigate("/user/categories")}
          >
            <ShoppingBag size={15} />
            <span>Start Shopping</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rup-page">
      <section className="rup-hero">
        <div className="rup-hero-left">
          <span className="rup-eyebrow">
            <Sparkles size={11} /> Basket Review
          </span>
          <h1 className="rup-title">
            Shopping <em>Cart</em>
          </h1>
          <p className="rup-sub">
            {itemCount} {itemCount === 1 ? "item" : "items"} ready for checkout.
          </p>
        </div>

        <div className="rup-hero-actions">
          <button
            type="button"
            className="rup-btn-ghost"
            onClick={handleClear}
          >
            <Trash2 size={14} />
            <span>Clear Cart</span>
          </button>
        </div>
      </section>

      <div className="rup-cart-layout">
        {/* ITEMS */}
        <div className="rup-list">
          {items.map((item) => (
            <div key={item.id} className="rup-cart-item">
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                }}
              >
                <span className="rup-stat-ico tone-maroon">
                  <Package size={19} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: "0.96rem",
                      color: "#1e0d12",
                    }}
                  >
                    {item.productName}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 6,
                      marginTop: 5,
                    }}
                  >
                    <span className="rup-badge tone-gold">{item.unit}</span>
                    <span className="rup-badge tone-slate">
                      ₹{Number(item.price || 0).toLocaleString("en-IN")} each
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="rup-btn-danger"
                  style={{ minHeight: 34, padding: "0 10px" }}
                  disabled={busyId === item.id}
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove ${item.productName}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div
                style={{
                  paddingTop: 10,
                  borderTop: "1px solid #f2e8da",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div className="rup-qty">
                  <button
                    type="button"
                    disabled={item.quantity <= 1 || busyId === item.id}
                    onClick={() => handleQtyChange(item.id, item.quantity - 1)}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      color: "#766267",
                    }}
                  >
                    Line Total
                  </div>
                  <strong style={{ fontSize: "1.08rem", color: "#1e0d12" }}>
                    ₹{Number(item.totalPrice || 0).toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* SUMMARY */}
        <aside className="rup-summary-card">
          <div className="rup-summary-head">
            <Receipt size={18} />
            <span>Order Summary</span>
          </div>

          <div className="rup-summary-body">
            {coupons.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: 11.5,
                    fontWeight: 800,
                    color: "#6d1431",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  <BadgePercent size={14} /> Available Offers
                </div>
                {coupons.slice(0, 2).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: "1px dashed rgba(139,30,63,0.3)",
                      background: "#faedf1",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                    onClick={() =>
                      navigate("/user/checkout", {
                        state: { couponCode: c.code },
                      })
                    }
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <strong
                        style={{
                          fontFamily: "ui-monospace, monospace",
                          color: "#6d1431",
                          fontSize: "0.84rem",
                        }}
                      >
                        {c.code}
                      </strong>
                      <span style={{ fontSize: 11, color: "#8b1e3f", fontWeight: 700 }}>
                        Tap to apply →
                      </span>
                    </div>
                    {c.bannerText && (
                      <div style={{ fontSize: 11.5, color: "#5a494e", marginTop: 3 }}>
                        {c.bannerText}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            <div className="rup-kv">
              <span>Subtotal ({itemCount} items)</span>
              <strong>₹{subtotal.toFixed(2)}</strong>
            </div>
            <div className="rup-kv">
              <span>Delivery Fee</span>
              <span className="rup-badge tone-green">FREE</span>
            </div>

            <div className="rup-total-box">
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: "#4a3a3f" }}>
                  Total Payable
                </div>
                <small style={{ fontSize: 11, color: "#766267" }}>
                  Inclusive of all taxes
                </small>
              </div>
              <strong>₹{subtotal.toFixed(2)}</strong>
            </div>

            {/* Address */}
            <div
              style={{
                padding: 12,
                borderRadius: 14,
                border: "1px solid #eadfce",
                background: "#fcfaf6",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: "uppercase",
                    color: "#6d1431",
                  }}
                >
                  <MapPin size={13} /> Delivery Address
                </span>
                <button
                  type="button"
                  style={{
                    background: "none",
                    border: "none",
                    color: "#8b1e3f",
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                  onClick={() => navigate("/user/settings")}
                >
                  {defaultAddress ? "Change" : "Add"}
                </button>
              </div>

              {defaultAddress ? (
                <div style={{ fontSize: 12.5, color: "#4a3a3f", lineHeight: 1.45 }}>
                  <div style={{ fontWeight: 700, color: "#1e0d12" }}>
                    {defaultAddress.addressLine1}
                  </div>
                  <div>
                    {defaultAddress.city}, {defaultAddress.state} —{" "}
                    {defaultAddress.pincode}
                  </div>
                  <span
                    className="rup-badge tone-green"
                    style={{ marginTop: 6 }}
                  >
                    <CheckCircle2 size={10} /> Default
                  </span>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: 12,
                    color: "#be123c",
                    fontWeight: 600,
                  }}
                >
                  <AlertTriangle size={15} /> No delivery address saved yet.
                </div>
              )}
            </div>

            <button
              type="button"
              className="rup-btn-primary"
              style={{ width: "100%", minHeight: 46 }}
              disabled={!defaultAddress}
              onClick={proceedToCheckout}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
