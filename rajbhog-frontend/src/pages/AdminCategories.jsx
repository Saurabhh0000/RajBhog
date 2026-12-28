import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Layers,
  Link2,
  List,
  ListOrdered,
  Loader2,
  LayoutGrid,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Upload,
  X,
} from "lucide-react";
import {
  fetchCategories,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
} from "../api/admin/adminCategoryApi";
import { uploadAdminImage } from "../api/admin/adminUploadApi";
import "../styles/AdminCategories.css";

const EMPTY_FORM = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  displayOrder: 0,
  isActive: true,
};

const toSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-");

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("order");
  const [viewMode, setViewMode] = useState("grid");
  const [togglingId, setTogglingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, WEBP)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be 5 MB or less");
      return;
    }
    try {
      setUploadingImage(true);
      const res = await uploadAdminImage(file);
      const uploadedUrl = res?.data?.url;
      if (!uploadedUrl) throw new Error("Upload failed");
      setForm((prev) => ({ ...prev, imageUrl: uploadedUrl }));
      setErrors((prev) => ({ ...prev, imageUrl: undefined }));
      toast.success("Category image uploaded");
    } catch (err) {
      toast.error(err?.userMessage || "Failed to upload category image");
    } finally {
      setUploadingImage(false);
    }
  };

  /* Initial fetch (React 19 ESLint-clean) */
  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((res) => {
        if (active) setCategories(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load categories");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshCategories = async () => {
    try {
      setRefreshing(true);
      const res = await fetchCategories();
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to refresh categories");
    } finally {
      setRefreshing(false);
    }
  };

  /* Escape key & body scroll lock when modal open */
  useEffect(() => {
    if (!showForm) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) setShowForm(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showForm, submitting]);

  /* KPI stats */
  const stats = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.isActive).length;
    const inactive = total - active;
    const withImage = categories.filter(
      (c) => typeof c.imageUrl === "string" && c.imageUrl.trim().length > 0,
    ).length;
    const activeRate = total > 0 ? Math.round((active / total) * 100) : 0;
    return { total, active, inactive, withImage, activeRate };
  }, [categories]);

  /* Filter & sort */
  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = categories.filter((c) => {
      const matchSearch =
        !q ||
        c.name?.toLowerCase().includes(q) ||
        c.slug?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q);
      const matchStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && c.isActive) ||
        (filterStatus === "inactive" && !c.isActive) ||
        (filterStatus === "no-image" &&
          !(typeof c.imageUrl === "string" && c.imageUrl.trim().length > 0));
      return matchSearch && matchStatus;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name-asc") {
        return (a.name || "").localeCompare(b.name || "");
      }
      if (sortBy === "name-desc") {
        return (b.name || "").localeCompare(a.name || "");
      }
      if (sortBy === "status") {
        if (Boolean(b.isActive) !== Boolean(a.isActive)) {
          return Number(Boolean(b.isActive)) - Number(Boolean(a.isActive));
        }
        return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
      }
      return (a.displayOrder ?? 0) - (b.displayOrder ?? 0);
    });
  }, [categories, debouncedSearch, filterStatus, sortBy]);

  const pagination = usePagination(filtered, 6);

  /* Validation */
  const validateForm = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Category name is required";
    if (!form.slug.trim()) next.slug = "URL slug is required";
    else if (!/^[a-z0-9-]+$/.test(form.slug)) {
      next.slug = "Use only lowercase letters, numbers & hyphens";
    }
    if (form.imageUrl.trim()) {
      try {
        const parsed = new URL(form.imageUrl.trim());
        if (!["http:", "https:"].includes(parsed.protocol)) {
          next.imageUrl = "Image URL must start with http:// or https://";
        }
      } catch {
        if (!form.imageUrl.trim().startsWith("/")) {
          next.imageUrl = "Enter a valid image URL";
        }
      }
    }
    if (Number.isNaN(Number(form.displayOrder)) || Number(form.displayOrder) < 0) {
      next.displayOrder = "Display order must be 0 or higher";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  /* Modal helpers */
  const openCreateForm = () => {
    const nextOrder =
      categories.length > 0
        ? Math.max(...categories.map((c) => Number(c.displayOrder) || 0)) + 1
        : 0;
    setEditing(null);
    setForm({ ...EMPTY_FORM, displayOrder: nextOrder });
    setErrors({});
    setShowForm(true);
  };

  const openEditForm = (c) => {
    setEditing(c);
    setForm({
      name: c.name || "",
      slug: c.slug || "",
      description: c.description || "",
      imageUrl: c.imageUrl || "",
      displayOrder: Number(c.displayOrder) || 0,
      isActive: Boolean(c.isActive),
    });
    setErrors({});
    setShowForm(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setShowForm(false);
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    setForm((prev) => ({
      ...prev,
      name,
      slug: editing ? prev.slug : toSlug(name),
    }));
    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!validateForm()) return;
    const payload = {
      ...form,
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      displayOrder: Number(form.displayOrder) || 0,
    };
    try {
      setSubmitting(true);
      if (editing) {
        await updateCategory(editing.id, payload);
        toast.success(`"${payload.name}" updated`);
      } else {
        await createCategory(payload);
        toast.success(`"${payload.name}" created`);
      }
      setShowForm(false);
      await refreshCategories();
    } catch {
      toast.error(
        editing ? "Failed to update category" : "Failed to create category",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (c) => {
    try {
      setTogglingId(c.id);
      await toggleCategoryStatus(c.id);
      setCategories((prev) =>
        prev.map((item) =>
          item.id === c.id ? { ...item, isActive: !item.isActive } : item,
        ),
      );
      toast.success(
        `${c.name} marked as ${c.isActive ? "Hidden" : "Active"}`,
      );
    } catch {
      toast.error("Failed to update category status");
    } finally {
      setTogglingId(null);
    }
  };

  const handleCopySlug = async (c) => {
    try {
      await navigator.clipboard.writeText(c.slug);
      setCopiedId(c.id);
      toast.success(`Copied "/${c.slug}"`);
      setTimeout(() => setCopiedId((prev) => (prev === c.id ? null : prev)), 1800);
    } catch {
      toast.error("Could not copy slug");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setFilterStatus("all");
    setSortBy("order");
  };

  const hasFilters =
    search.trim().length > 0 || filterStatus !== "all" || sortBy !== "order";

  return (
    <div className="rac-page">
      <div className="rac-container">
        {/* ══ COMMAND HERO ══ */}
        <section className="rac-hero">
          <div className="rac-hero-left">
            <span className="rac-eyebrow">
              <Sparkles size={11} /> Catalog Hierarchy
            </span>
            <h1 className="rac-title">
              Category <em>Management</em>
            </h1>
            <p className="rac-sub">
              Organize storefront aisles, control display ordering, artwork, and
              live visibility across RAJBHOG.
            </p>
          </div>

          <div className="rac-hero-actions">
            <button
              type="button"
              className="rac-btn-ghost"
              onClick={refreshCategories}
              disabled={refreshing || loading}
              aria-label="Refresh categories"
            >
              <RefreshCw size={15} className={refreshing ? "rac-spin" : ""} />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
            <button
              type="button"
              className="rac-btn-gold"
              onClick={openCreateForm}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Add Category</span>
            </button>
          </div>
        </section>

        {/* ══ KPI STATS ══ */}
        <section className="rac-stats" aria-label="Category summary">
          <button
            type="button"
            className={`rac-stat ${filterStatus === "all" ? "is-selected" : ""}`}
            onClick={() => setFilterStatus("all")}
          >
            <span className="rac-stat-icon tone-maroon">
              <Layers size={19} />
            </span>
            <span className="rac-stat-body">
              <span className="rac-stat-label">Total Categories</span>
              <span className="rac-stat-value">{stats.total}</span>
              <span className="rac-stat-hint">All catalog aisles</span>
            </span>
          </button>

          <button
            type="button"
            className={`rac-stat ${filterStatus === "active" ? "is-selected" : ""}`}
            onClick={() => setFilterStatus("active")}
          >
            <span className="rac-stat-icon tone-green">
              <Eye size={19} />
            </span>
            <span className="rac-stat-body">
              <span className="rac-stat-label">Live on Store</span>
              <span className="rac-stat-value">{stats.active}</span>
              <span className="rac-stat-hint">
                {stats.activeRate}% visible to customers
              </span>
            </span>
          </button>

          <button
            type="button"
            className={`rac-stat ${filterStatus === "inactive" ? "is-selected" : ""}`}
            onClick={() => setFilterStatus("inactive")}
          >
            <span className="rac-stat-icon tone-rose">
              <EyeOff size={19} />
            </span>
            <span className="rac-stat-body">
              <span className="rac-stat-label">Hidden</span>
              <span className="rac-stat-value">{stats.inactive}</span>
              <span className="rac-stat-hint">Paused from storefront</span>
            </span>
          </button>

          <button
            type="button"
            className={`rac-stat ${filterStatus === "no-image" ? "is-selected" : ""}`}
            onClick={() => setFilterStatus("no-image")}
          >
            <span className="rac-stat-icon tone-gold">
              <ImageIcon size={19} />
            </span>
            <span className="rac-stat-body">
              <span className="rac-stat-label">With Artwork</span>
              <span className="rac-stat-value">
                {stats.withImage}
                <small>/{stats.total}</small>
              </span>
              <span className="rac-stat-hint">
                {stats.total - stats.withImage === 0
                  ? "Every aisle has an image"
                  : `${stats.total - stats.withImage} missing image`}
              </span>
            </span>
          </button>
        </section>

        {/* ══ TOOLBAR ══ */}
        <section className="rac-toolbar">
          <div className="rac-search">
            <Search size={16} className="rac-search-icon" />
            <input
              type="text"
              placeholder="Search name, slug or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search categories"
            />
            {search && (
              <button
                type="button"
                className="rac-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="rac-toolbar-right">
            <div className="rac-pills" role="tablist" aria-label="Filter status">
              {[
                { key: "all", label: "All", count: stats.total },
                { key: "active", label: "Active", count: stats.active },
                { key: "inactive", label: "Hidden", count: stats.inactive },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filterStatus === tab.key}
                  className={`rac-pill ${filterStatus === tab.key ? "is-active" : ""}`}
                  onClick={() => setFilterStatus(tab.key)}
                >
                  <span>{tab.label}</span>
                  <span className="rac-pill-count">{tab.count}</span>
                </button>
              ))}
            </div>

            <SortDropdown value={sortBy} onChange={setSortBy} />

            <div className="rac-view-toggle" aria-label="View mode">
              <button
                type="button"
                className={`rac-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
                onClick={() => setViewMode("grid")}
                title="Grid view"
                aria-label="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`rac-view-btn ${viewMode === "list" ? "is-active" : ""}`}
                onClick={() => setViewMode("list")}
                title="List view"
                aria-label="List view"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Results Meta */}
        {!loading && (
          <div className="rac-meta-bar">
            <span>
              Showing <strong>{filtered.length}</strong> of{" "}
              <strong>{stats.total}</strong> categories
              {filterStatus === "no-image" && " missing artwork"}
            </span>
            {hasFilters && (
              <button
                type="button"
                className="rac-reset-link"
                onClick={clearFilters}
              >
                <RotateCcw size={12} /> Reset filters
              </button>
            )}
          </div>
        )}

        {/* ══ CONTENT ══ */}
        <section className="rac-content">
          {loading ? (
            <PageLoader message="Loading categories…" />
          ) : filtered.length === 0 ? (
            <div className="rac-empty">
              <span className="rac-empty-icon">
                <Layers size={28} />
              </span>
              <h3>No categories found</h3>
              <p>
                {hasFilters
                  ? "No categories match your current search or filter."
                  : "Create your first aisle to start organizing your RAJBHOG catalog."}
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  className="rac-btn-outline"
                  onClick={clearFilters}
                >
                  <RotateCcw size={14} /> Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="rac-btn-primary"
                  onClick={openCreateForm}
                >
                  <Plus size={15} /> Create Category
                </button>
              )}
            </div>
          ) : viewMode === "grid" ? (
            <>
              <div className="rac-grid">
                {pagination.paginatedItems.map((c) => (
                  <CategoryCard
                    key={c.id}
                    category={c}
                    copied={copiedId === c.id}
                    toggling={togglingId === c.id}
                    onEdit={() => openEditForm(c)}
                    onToggle={() => handleToggleStatus(c)}
                    onCopy={() => handleCopySlug(c)}
                  />
                ))}
              </div>
              <Pagination
                page={pagination.page}
                pageSize={pagination.pageSize}
                totalItems={pagination.totalItems}
                totalPages={pagination.totalPages}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
                label="categories"
              />
            </>
          ) : (
            <>
              <div className="rac-list">
                <div className="rac-list-head" aria-hidden="true">
                  <span>Category</span>
                  <span>Slug</span>
                  <span>Order</span>
                  <span>Status</span>
                  <span>Actions</span>
                </div>
                {pagination.paginatedItems.map((c) => (
                  <CategoryRow
                    key={c.id}
                    category={c}
                    copied={copiedId === c.id}
                    toggling={togglingId === c.id}
                    onEdit={() => openEditForm(c)}
                    onToggle={() => handleToggleStatus(c)}
                    onCopy={() => handleCopySlug(c)}
                  />
                ))}
              </div>
              <Pagination
                page={pagination.page}
                pageSize={pagination.pageSize}
                totalItems={pagination.totalItems}
                totalPages={pagination.totalPages}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
                label="categories"
              />
            </>
          )}
        </section>
      </div>

      {/* ══ CREATE / EDIT MODAL ══ */}
      {showForm && (
        <div className="rac-backdrop" onClick={closeModal}>
          <div
            className="rac-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rac-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rac-modal-header">
              <div className="rac-modal-heading">
                <span className="rac-modal-icon">
                  {editing ? <Edit3 size={18} /> : <Plus size={18} />}
                </span>
                <div>
                  <h2 id="rac-modal-title">
                    {editing ? "Edit Category" : "Create New Category"}
                  </h2>
                  <p>
                    {editing
                      ? `Updating "${editing.name}"`
                      : "Add a fresh aisle to the RAJBHOG storefront"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="rac-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form className="rac-modal-body" onSubmit={handleSubmit} noValidate>
              <div className="rac-modal-grid">
                {/* LEFT: Form Fields */}
                <div className="rac-form-col">
                  {/* Name */}
                  <div className="rac-field">
                    <label className="rac-label" htmlFor="rac-name">
                      Category Name <span>*</span>
                    </label>
                    <div className="rac-input-wrap">
                      <Tag size={15} className="rac-input-icon" />
                      <input
                        id="rac-name"
                        type="text"
                        className={`rac-input ${errors.name ? "has-error" : ""}`}
                        value={form.name}
                        onChange={handleNameChange}
                        placeholder="e.g. Spices & Masalas"
                        autoFocus
                      />
                    </div>
                    {errors.name && (
                      <span className="rac-error">
                        <AlertCircle size={13} /> {errors.name}
                      </span>
                    )}
                  </div>

                  {/* Slug */}
                  <div className="rac-field">
                    <div className="rac-label-row">
                      <label className="rac-label" htmlFor="rac-slug">
                        URL Slug <span>*</span>
                      </label>
                      <button
                        type="button"
                        className="rac-inline-btn"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            slug: toSlug(prev.name),
                          }));
                          setErrors((prev) => ({ ...prev, slug: undefined }));
                        }}
                        disabled={!form.name.trim()}
                      >
                        <RotateCcw size={11} /> Generate from name
                      </button>
                    </div>
                    <div className="rac-input-wrap">
                      <Link2 size={15} className="rac-input-icon" />
                      <input
                        id="rac-slug"
                        type="text"
                        className={`rac-input rac-input-mono ${
                          errors.slug ? "has-error" : ""
                        }`}
                        value={form.slug}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            slug: e.target.value
                              .toLowerCase()
                              .replace(/\s+/g, "-"),
                          }));
                          if (errors.slug) {
                            setErrors((prev) => ({ ...prev, slug: undefined }));
                          }
                        }}
                        placeholder="spices-masalas"
                      />
                    </div>
                    {errors.slug && (
                      <span className="rac-error">
                        <AlertCircle size={13} /> {errors.slug}
                      </span>
                    )}
                  </div>

                  {/* Category Image Upload */}
                  <div className="rac-field">
                    <label className="rac-label" htmlFor="rac-image-file">
                      Category Image
                    </label>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <label
                        htmlFor="rac-image-file"
                        className="rac-btn-ghost"
                        style={{
                          cursor: uploadingImage ? "wait" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "10px 16px",
                          borderRadius: 12,
                          border: "1.5px dashed rgba(139, 30, 63, 0.35)",
                          background: "#fffaf2",
                          color: "#6d1431",
                          fontWeight: 700,
                          fontSize: "0.84rem",
                        }}
                      >
                        {uploadingImage ? (
                          <Loader2 size={15} className="rac-spin" />
                        ) : (
                          <Upload size={15} />
                        )}
                        <span>
                          {uploadingImage
                            ? "Uploading…"
                            : form.imageUrl
                              ? "Change Image"
                              : "Upload Category Image"}
                        </span>
                        <input
                          id="rac-image-file"
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          disabled={uploadingImage}
                          onChange={handleImageUpload}
                        />
                      </label>

                      {form.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, imageUrl: "" }))
                          }
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "8px 12px",
                            borderRadius: 10,
                            border: "1px solid rgba(185, 28, 28, 0.22)",
                            background: "rgba(185, 28, 28, 0.06)",
                            color: "#b91c1c",
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <X size={13} />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: "0.73rem",
                        color: "#766267",
                        marginTop: 4,
                        display: "block",
                      }}
                    >
                      Supports PNG, JPG, or WEBP up to 5 MB.
                    </span>
                    {errors.imageUrl && (
                      <span className="rac-error">
                        <AlertCircle size={13} /> {errors.imageUrl}
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <div className="rac-field">
                    <div className="rac-label-row">
                      <label className="rac-label" htmlFor="rac-desc">
                        Description
                      </label>
                      <span className="rac-char-count">
                        {form.description.length}/200
                      </span>
                    </div>
                    <div className="rac-input-wrap">
                      <FileText size={15} className="rac-input-icon is-top" />
                      <textarea
                        id="rac-desc"
                        className="rac-textarea"
                        rows={3}
                        maxLength={200}
                        value={form.description}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        placeholder="Short summary shown to shoppers in this aisle…"
                      />
                    </div>
                  </div>

                  {/* Order & Visibility */}
                  <div className="rac-field-row">
                    <div className="rac-field">
                      <label className="rac-label" htmlFor="rac-order">
                        Display Order
                      </label>
                      <div className="rac-input-wrap">
                        <ListOrdered size={15} className="rac-input-icon" />
                        <input
                          id="rac-order"
                          type="number"
                          min={0}
                          className={`rac-input ${
                            errors.displayOrder ? "has-error" : ""
                          }`}
                          value={form.displayOrder}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              displayOrder: e.target.value,
                            }))
                          }
                        />
                      </div>
                      {errors.displayOrder && (
                        <span className="rac-error">
                          <AlertCircle size={13} /> {errors.displayOrder}
                        </span>
                      )}
                    </div>

                    <div className="rac-field">
                      <span className="rac-label">Storefront Visibility</span>
                      <button
                        type="button"
                        className={`rac-visibility-card ${
                          form.isActive ? "is-on" : "is-off"
                        }`}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            isActive: !prev.isActive,
                          }))
                        }
                        aria-pressed={form.isActive}
                      >
                        <span
                          className={`rac-switch ${form.isActive ? "on" : "off"}`}
                        >
                          <span className="rac-switch-thumb" />
                        </span>
                        <span className="rac-visibility-text">
                          <strong>{form.isActive ? "Active" : "Hidden"}</strong>
                          <small>
                            {form.isActive
                              ? "Visible to shoppers"
                              : "Saved as draft"}
                          </small>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT: Live Preview */}
                <aside className="rac-preview-col" aria-label="Live preview">
                  <span className="rac-preview-label">Live Card Preview</span>
                  <div className="rac-card is-preview">
                    <div className="rac-card-media">
                      <CategoryThumb
                        src={form.imageUrl}
                        alt={form.name || "Preview"}
                        large
                      />
                      <span
                        className={`rac-status-badge ${
                          form.isActive ? "is-active" : "is-hidden"
                        }`}
                      >
                        <i className="rac-status-dot" />
                        {form.isActive ? "Live" : "Hidden"}
                      </span>
                      <span className="rac-order-badge">
                        #{Number(form.displayOrder) || 0}
                      </span>
                    </div>
                    <div className="rac-card-body">
                      <h3 className="rac-card-name">
                        {form.name.trim() || "Category Name"}
                      </h3>
                      <span className="rac-slug-chip is-static">
                        <code>/{form.slug.trim() || "category-slug"}</code>
                      </span>
                      <p className="rac-card-desc">
                        {form.description.trim() ||
                          "Add a concise description so shoppers instantly understand this aisle."}
                      </p>
                    </div>
                  </div>
                </aside>
              </div>

              <div className="rac-modal-footer">
                <button
                  type="button"
                  className="rac-btn-outline"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rac-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="rac-spin" />
                      <span>Saving…</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span>
                        {editing ? "Save Changes" : "Create Category"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   IMAGE THUMBNAIL WITH SAFE BROKEN-URL FALLBACK
   ============================================================ */
function CategoryThumb({ src, alt, large = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const trimmed = typeof src === "string" ? src.trim() : "";
  const showImg = Boolean(trimmed) && failedSrc !== trimmed;

  if (!showImg) {
    return (
      <div className="rac-placeholder">
        <ImageIcon size={large ? 32 : 20} strokeWidth={1.6} />
        {large && <span>No image</span>}
      </div>
    );
  }

  return (
    <img
      src={trimmed}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(trimmed)}
    />
  );
}

/* ============================================================
   GRID CARD
   ============================================================ */
function CategoryCard({
  category: c,
  copied,
  toggling,
  onEdit,
  onToggle,
  onCopy,
}) {
  return (
    <article className={`rac-card ${!c.isActive ? "is-muted" : ""}`}>
      <div className="rac-card-media">
        <CategoryThumb src={c.imageUrl} alt={c.name} large />
        <span
          className={`rac-status-badge ${
            c.isActive ? "is-active" : "is-hidden"
          }`}
        >
          <i className="rac-status-dot" />
          {c.isActive ? "Live" : "Hidden"}
        </span>
        <span className="rac-order-badge" title="Display order">
          #{c.displayOrder ?? 0}
        </span>
      </div>

      <div className="rac-card-body">
        <h3 className="rac-card-name" title={c.name}>
          {c.name}
        </h3>

        <button
          type="button"
          className="rac-slug-chip"
          onClick={onCopy}
          title="Copy slug"
        >
          <code>/{c.slug}</code>
          {copied ? <Check size={11} /> : <Copy size={11} />}
        </button>

        {c.description ? (
          <p className="rac-card-desc">{c.description}</p>
        ) : (
          <p className="rac-card-desc is-empty">No description added yet.</p>
        )}
      </div>

      <div className="rac-card-footer">
        <div className="rac-card-btns">
          <button
            type="button"
            className="rac-btn-edit"
            onClick={onEdit}
            aria-label={`Edit ${c.name}`}
          >
            <Edit3 size={14} />
            <span>Edit</span>
          </button>
          <a
            href={`/products/${c.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rac-btn-icon"
            title="Preview storefront aisle"
            aria-label={`Preview ${c.name}`}
          >
            <ExternalLink size={14} />
          </a>
        </div>

        <button
          type="button"
          className={`rac-switch ${c.isActive ? "on" : "off"}`}
          onClick={onToggle}
          disabled={toggling}
          title={c.isActive ? "Hide category" : "Activate category"}
          aria-label={`Toggle ${c.name} status`}
          aria-pressed={Boolean(c.isActive)}
        >
          <span className="rac-switch-thumb">
            {toggling && <Loader2 size={9} className="rac-spin" />}
          </span>
        </button>
      </div>
    </article>
  );
}

/* ============================================================
   LIST ROW
   ============================================================ */
function CategoryRow({
  category: c,
  copied,
  toggling,
  onEdit,
  onToggle,
  onCopy,
}) {
  return (
    <div className={`rac-row ${!c.isActive ? "is-muted" : ""}`}>
      <div className="rac-row-main">
        <div className="rac-row-thumb">
          <CategoryThumb src={c.imageUrl} alt={c.name} />
        </div>
        <div className="rac-row-text">
          <span className="rac-row-name">{c.name}</span>
          <span className="rac-row-desc">
            {c.description || "No description added yet."}
          </span>
        </div>
      </div>

      <div className="rac-row-slug">
        <button
          type="button"
          className="rac-slug-chip"
          onClick={onCopy}
          title="Copy slug"
        >
          <code>/{c.slug}</code>
          {copied ? <Check size={11} /> : <Copy size={11} />}
        </button>
      </div>

      <div className="rac-row-order">
        <span className="rac-order-pill">#{c.displayOrder ?? 0}</span>
      </div>

      <div className="rac-row-status">
        <span
          className={`rac-status-badge is-inline ${
            c.isActive ? "is-active" : "is-hidden"
          }`}
        >
          <i className="rac-status-dot" />
          {c.isActive ? "Live" : "Hidden"}
        </span>
      </div>

      <div className="rac-row-actions">
        <button
          type="button"
          className="rac-btn-edit is-compact"
          onClick={onEdit}
        >
          <Edit3 size={13} />
          <span>Edit</span>
        </button>
        <a
          href={`/products/${c.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rac-btn-icon is-compact"
          title="Preview storefront"
          aria-label={`Preview ${c.name}`}
        >
          <ExternalLink size={13} />
        </a>
        <button
          type="button"
          className={`rac-switch ${c.isActive ? "on" : "off"}`}
          onClick={onToggle}
          disabled={toggling}
          title={c.isActive ? "Hide category" : "Activate category"}
          aria-label={`Toggle ${c.name} status`}
          aria-pressed={Boolean(c.isActive)}
        >
          <span className="rac-switch-thumb">
            {toggling && <Loader2 size={9} className="rac-spin" />}
          </span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   CUSTOM SORT DROPDOWN (matches Royal theme)
   ============================================================ */
const SORT_OPTIONS = [
  { value: "order", label: "Order (Low → High)" },
  { value: "name-asc", label: "Name (A → Z)" },
  { value: "name-desc", label: "Name (Z → A)" },
  { value: "status", label: "Active First" },
];

function SortDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const activeOption =
    SORT_OPTIONS.find((opt) => opt.value === value) || SORT_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div className="rac-dd" ref={wrapRef}>
      <button
        type="button"
        className={`rac-dd-trigger ${open ? "is-open" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Sort categories"
      >
        <ArrowUpDown size={14} className="rac-dd-lead" />
        <span className="rac-dd-label">{activeOption.label}</span>
        <ChevronDown
          size={15}
          className={`rac-dd-chevron ${open ? "is-rotated" : ""}`}
        />
      </button>

      {open && (
        <div className="rac-dd-menu" role="listbox" aria-label="Sort options">
          {SORT_OPTIONS.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`rac-dd-option ${selected ? "is-selected" : ""}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {selected && <Check size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
