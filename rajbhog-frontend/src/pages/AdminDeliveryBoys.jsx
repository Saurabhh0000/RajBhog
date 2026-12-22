import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import {
  createDeliveryBoy,
  deleteDeliveryBoy,
  fetchDeliveryBoys,
  toggleDeliveryBoyStatus,
  updateDeliveryBoy,
} from "../api/admin/adminDeliveryApi";
import PageLoader from "../components/PageLoader";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminDeliveryBoys.css";

const EMPTY_FORM = { fullName: "", email: "", phone: "" };

export default function AdminDeliveryBoys() {
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadRiders = useCallback((isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    fetchDeliveryBoys()
      .then((res) => setRiders(Array.isArray(res.data) ? res.data : []))
      .catch((err) =>
        toast.error(getErrorMessage(err, "Failed to load delivery partners")),
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    fetchDeliveryBoys()
      .then((res) => {
        if (active) setRiders(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (active) {
          toast.error(getErrorMessage(err, "Failed to load delivery partners"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = riders.length;
    const activeCount = riders.filter((r) => r.active).length;
    const activeDeliveries = riders.reduce(
      (sum, r) => sum + Number(r.activeDeliveries || 0),
      0,
    );
    const pendingPickups = riders.reduce(
      (sum, r) => sum + Number(r.pendingPickups || 0),
      0,
    );
    return { total, activeCount, activeDeliveries, pendingPickups };
  }, [riders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return riders.filter((r) => {
      if (statusFilter === "ACTIVE" && !r.active) return false;
      if (statusFilter === "INACTIVE" && r.active) return false;
      if (!q) return true;
      return (
        String(r.fullName || "").toLowerCase().includes(q) ||
        String(r.email || "").toLowerCase().includes(q) ||
        String(r.phone || "").toLowerCase().includes(q)
      );
    });
  }, [riders, search, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (rider) => {
    setEditing(rider);
    setForm({
      fullName: rider.fullName || "",
      email: rider.email || "",
      phone: rider.phone || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      toast.error("Please enter the delivery partner's full name");
      return;
    }
    if (!editing && !form.email.trim()) {
      toast.error("Please enter an email address for OTP login");
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateDeliveryBoy(editing.id, {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          active: editing.active,
        });
        toast.success("Delivery partner updated");
      } else {
        await createDeliveryBoy({
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
        });
        toast.success("Delivery partner added! They can now sign in with OTP.");
      }
      setModalOpen(false);
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save delivery partner"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (rider) => {
    setBusyId(rider.id);
    try {
      await toggleDeliveryBoyStatus(rider.id, !rider.active);
      toast.success(
        rider.active
          ? `${rider.fullName} deactivated`
          : `${rider.fullName} activated`,
      );
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update status"));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteDeliveryBoy(deleteTarget.id);
      toast.success(`${deleteTarget.fullName} removed`);
      setDeleteTarget(null);
      loadRiders(true);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to delete delivery partner"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="radb-page">
      <div className="radb-container">
        <header className="radb-hero">
          <div>
            <span className="radb-eyebrow">
              <Sparkles size={11} />
              <span>Admin Only · Fleet Access</span>
            </span>
            <h1 className="radb-title">
              Delivery <em>Boys</em>
            </h1>
            <p className="radb-sub">
              Add, activate, and monitor your store delivery partners. Only
              admins can create or manage rider accounts.
            </p>
          </div>

          <div className="radb-hero-actions">
            <button
              type="button"
              className="radb-btn-ghost"
              onClick={() => loadRiders(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw
                size={14}
                className={refreshing ? "radb-spin" : ""}
              />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
            <button
              type="button"
              className="radb-btn-gold"
              onClick={openCreateModal}
            >
              <Plus size={15} />
              <span>Add Delivery Boy</span>
            </button>
          </div>
        </header>

        {loading ? (
          <PageLoader message="Loading delivery partners…" />
        ) : (
          <>
            <section className="radb-kpi-grid">
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-maroon">
                  <Users size={19} />
                </span>
                <div>
                  <strong>{stats.total}</strong>
                  <span>Total Riders</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-green">
                  <UserCheck size={19} />
                </span>
                <div>
                  <strong>{stats.activeCount}</strong>
                  <span>Active Accounts</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-amber">
                  <Truck size={19} />
                </span>
                <div>
                  <strong>{stats.activeDeliveries}</strong>
                  <span>Active Deliveries</span>
                </div>
              </div>
              <div className="radb-kpi">
                <span className="radb-kpi-ico tone-violet">
                  <RotateCcw size={19} />
                </span>
                <div>
                  <strong>{stats.pendingPickups}</strong>
                  <span>Pending Pickups</span>
                </div>
              </div>
            </section>

            <section className="radb-toolbar">
              <div className="radb-search">
                <Search size={15} className="radb-search-ico" />
                <input
                  type="text"
                  placeholder="Search by rider name, email, or phone…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="radb-tabs" role="tablist">
                {[
                  { key: "ALL", label: "All" },
                  { key: "ACTIVE", label: "Active" },
                  { key: "INACTIVE", label: "Inactive" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === tab.key}
                    className={`radb-tab ${
                      statusFilter === tab.key ? "is-active" : ""
                    }`}
                    onClick={() => setStatusFilter(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </section>

            {filtered.length === 0 ? (
              <div className="radb-empty">
                <span className="radb-empty-ico">
                  <Truck size={24} />
                </span>
                <h3>
                  {riders.length === 0
                    ? "No delivery boys added yet"
                    : "No matching riders found"}
                </h3>
                <p>
                  {riders.length === 0
                    ? "Create your first delivery partner account so they can sign in via OTP and handle deliveries & return QC."
                    : "Try clearing your search or status filter."}
                </p>
                {riders.length === 0 && (
                  <button
                    type="button"
                    className="radb-btn-primary"
                    onClick={openCreateModal}
                  >
                    <Plus size={15} />
                    <span>Add First Delivery Boy</span>
                  </button>
                )}
              </div>
            ) : (
              <section className="radb-grid">
                {filtered.map((rider) => (
                  <article
                    key={rider.id}
                    className={`radb-card ${rider.active ? "" : "is-inactive"}`}
                  >
                    <div className="radb-card-head">
                      <div className="radb-rider-id">
                        <span className="radb-avatar">
                          {(rider.fullName || "R").charAt(0).toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <h3>{rider.fullName}</h3>
                          <p>
                            <ShieldCheck size={12} /> Delivery Partner
                          </p>
                        </div>
                      </div>

                      <span
                        className={`radb-status-pill ${
                          rider.active ? "is-active" : "is-inactive"
                        }`}
                      >
                        {rider.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="radb-contact-row">
                      <a
                        href={`mailto:${rider.email}`}
                        className="radb-contact-chip"
                      >
                        <Mail size={13} />
                        <span>{rider.email}</span>
                      </a>
                      {rider.phone && (
                        <a
                          href={`tel:${rider.phone}`}
                          className="radb-contact-chip"
                        >
                          <Phone size={13} />
                          <span>{rider.phone}</span>
                        </a>
                      )}
                    </div>

                    <div className="radb-stats-strip">
                      <div className="radb-stat-box">
                        <strong>{rider.activeDeliveries || 0}</strong>
                        <span>Active</span>
                      </div>
                      <div className="radb-stat-box">
                        <strong>{rider.completedDeliveries || 0}</strong>
                        <span>Delivered</span>
                      </div>
                      <div className="radb-stat-box">
                        <strong>{rider.pendingPickups || 0}</strong>
                        <span>Pickups</span>
                      </div>
                      <div className="radb-stat-box">
                        <strong>{rider.qcCompleted || 0}</strong>
                        <span>QC Done</span>
                      </div>
                    </div>

                    <div className="radb-card-foot">
                      <button
                        type="button"
                        className="radb-btn-outline"
                        onClick={() => openEditModal(rider)}
                        disabled={busyId === rider.id}
                      >
                        <Pencil size={13} />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        className={
                          rider.active ? "radb-btn-outline" : "radb-btn-primary"
                        }
                        onClick={() => handleToggleStatus(rider)}
                        disabled={busyId === rider.id}
                      >
                        {rider.active ? (
                          <>
                            <UserX size={13} />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={13} />
                            <span>Activate</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="radb-btn-danger"
                        onClick={() => setDeleteTarget(rider)}
                        disabled={busyId === rider.id}
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div
          className="radb-backdrop"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="radb-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="radb-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radb-modal-head">
              <h3 id="radb-modal-title">
                {editing ? "Edit Delivery Boy" : "Add Delivery Boy"}
              </h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="radb-modal-body">
                <div className="radb-field">
                  <label htmlFor="radb-name">Full Name</label>
                  <input
                    id="radb-name"
                    type="text"
                    required
                    placeholder="e.g. Ravi Kumar"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, fullName: e.target.value }))
                    }
                  />
                </div>

                <div className="radb-field">
                  <label htmlFor="radb-email">Email Address</label>
                  <input
                    id="radb-email"
                    type="email"
                    required
                    disabled={Boolean(editing)}
                    placeholder="e.g. ravi.delivery@gmail.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                  />
                </div>

                <div className="radb-field">
                  <label htmlFor="radb-phone">Mobile Number</label>
                  <input
                    id="radb-phone"
                    type="tel"
                    placeholder="e.g. 9876543210"
                    maxLength={15}
                    value={form.phone}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, phone: e.target.value }))
                    }
                  />
                </div>

                <div className="radb-note">
                  {editing
                    ? "Email cannot be changed after account creation. Use Deactivate if this rider is no longer active."
                    : "The delivery boy will sign in from the normal Login page using OTP sent to this email — and will be taken straight to their Delivery Partner Dashboard."}
                </div>
              </div>

              <div className="radb-modal-foot">
                <button
                  type="button"
                  className="radb-btn-outline"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="radb-btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Save Changes"
                      : "Create Delivery Boy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteTarget && (
        <div
          className="radb-backdrop"
          onClick={() => busyId == null && setDeleteTarget(null)}
        >
          <div
            className="radb-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="radb-modal-head">
              <h3>Remove Delivery Boy</h3>
              <button
                type="button"
                className="radb-icon-close"
                onClick={() => setDeleteTarget(null)}
                disabled={busyId != null}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <div className="radb-modal-body">
              <p style={{ fontSize: "0.88rem", color: "#4a3a3f", lineHeight: 1.5 }}>
                Remove <strong>{deleteTarget.fullName}</strong> (
                {deleteTarget.email})? Riders with assigned orders cannot be
                deleted — deactivate them instead to keep order history intact.
              </p>
            </div>
            <div className="radb-modal-foot">
              <button
                type="button"
                className="radb-btn-outline"
                onClick={() => setDeleteTarget(null)}
                disabled={busyId != null}
              >
                Cancel
              </button>
              <button
                type="button"
                className="radb-btn-danger"
                onClick={handleConfirmDelete}
                disabled={busyId != null}
              >
                {busyId != null ? "Removing…" : "Yes, Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
