import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import PageLoader from "../components/PageLoader";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useDebounce } from "../hooks/useDebounce";
import {
  AlertCircle,
  ArrowUpDown,
  Box,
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
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Package,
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
  fetchProducts,
  createProduct,
  updateProduct,
  toggleProductStatus,
} from "../api/admin/adminProductApi";
import { fetchCategories } from "../api/admin/adminCategoryApi";
import { uploadAdminImage } from "../api/admin/adminUploadApi";
import ProductVariantDrawer from "../components/ProductVariantDrawer";
import "../styles/AdminProducts.css";

const EMPTY_FORM = {
  categoryId: "",
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  isActive: true,
};

const SORT_OPTIONS = [
  { value: "name-asc", label: "Name (A → Z)" },
  { value: "name-desc", label: "Name (Z → A)" },
  { value: "category", label: "Category (A → Z)" },
  { value: "status", label: "Active First" },
];

const toSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-");

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [viewMode, setViewMode] = useState("grid");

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
      toast.success("Product image uploaded");
    } catch (err) {
      toast.error(err?.userMessage || "Failed to upload product image");
    } finally {
      setUploadingImage(false);
    }
  };

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  /* Initial fetch */
  useEffect(() => {
    let active = true;
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([pRes, cRes]) => {
        if (!active) return;
        setProducts(Array.isArray(pRes.data) ? pRes.data : []);
        setCategories(Array.isArray(cRes.data) ? cRes.data : []);
      })
      .catch(() => {
        if (active) toast.error("Failed to load products");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshData = async () => {
    try {
      setRefreshing(true);
      const [pRes, cRes] = await Promise.all([
        fetchProducts(),
        fetchCategories(),
      ]);
      setProducts(Array.isArray(pRes.data) ? pRes.data : []);
      setCategories(Array.isArray(cRes.data) ? cRes.data : []);
    } catch {
      toast.error("Failed to refresh products");
    } finally {
      setRefreshing(false);
    }
  };

  /* Modal scroll lock & Escape */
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
    const total = products.length;
    const active = products.filter((p) => p.isActive).length;
    const inactive = total - active;
    const activeRate = total > 0 ? Math.round((active / total) * 100) : 0;
    const withImage = products.filter(
      (p) => typeof p.imageUrl === "string" && p.imageUrl.trim().length > 0,
    ).length;
    return {
      total,
      active,
      inactive,
      activeRate,
      withImage,
      categories: categories.length,
    };
  }, [products, categories]);

  const categoryFilterOptions = useMemo(
    () => [
      { value: "all", label: "All Categories" },
      ...categories.map((c) => ({
        value: String(c.id),
        label: c.isActive ? c.name : `${c.name} (Hidden)`,
      })),
    ],
    [categories],
  );

  const formCategoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: String(c.id),
        label: c.isActive ? c.name : `${c.name} (Hidden)`,
      })),
    [categories],
  );

  const selectedCategoryName = useMemo(() => {
    const found = categories.find(
      (c) => String(c.id) === String(form.categoryId),
    );
    return found?.name || "Select category";
  }, [categories, form.categoryId]);

  /* Filter & sort */
  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.slug?.toLowerCase().includes(q) ||
        (p.categoryName || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q);
      const matchStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && p.isActive) ||
        (filterStatus === "inactive" && !p.isActive);
      const matchCat =
        filterCategory === "all" ||
        String(p.categoryId) === String(filterCategory);
      return matchSearch && matchStatus && matchCat;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name-desc") {
        return (b.name || "").localeCompare(a.name || "");
      }
      if (sortBy === "category") {
        const cmp = (a.categoryName || "").localeCompare(b.categoryName || "");
        return cmp !== 0 ? cmp : (a.name || "").localeCompare(b.name || "");
      }
      if (sortBy === "status") {
        if (Boolean(b.isActive) !== Boolean(a.isActive)) {
          return Number(Boolean(b.isActive)) - Number(Boolean(a.isActive));
        }
      }
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [products, debouncedSearch, filterStatus, filterCategory, sortBy]);

  const pagination = usePagination(filtered, 6);

  /* Validation */
  const validateForm = () => {
    const next = {};
    if (!form.categoryId) next.categoryId = "Please choose a category";
    if (!form.name.trim()) next.name = "Product name is required";
    if (!form.slug.trim()) next.slug = "URL slug is required";
    else if (!/^[a-z0-9-]+$/.test(form.slug)) {
      next.slug = "Use only lowercase letters, numbers & hyphens";
    }
    if (form.imageUrl.trim()) {
      try {
        const parsed = new URL(form.imageUrl.trim());
        if (!["http:", "https:"].includes(parsed.protocol)) {
          next.imageUrl = "URL must start with http:// or https://";
        }
      } catch {
        if (!form.imageUrl.trim().startsWith("/")) {
          next.imageUrl = "Enter a valid image URL";
        }
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  /* Form handlers */
  const openCreateForm = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowForm(true);
  };

  const openEditForm = (p) => {
    setEditing(p);
    setForm({
      categoryId: p.categoryId ? String(p.categoryId) : "",
      name: p.name || "",
      slug: p.slug || "",
      description: p.description || "",
      imageUrl: p.imageUrl || "",
      isActive: Boolean(p.isActive),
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
      categoryId: Number(form.categoryId),
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
    };
    try {
      setSubmitting(true);
      if (editing) {
        await updateProduct(editing.id, payload);
        toast.success(`"${payload.name}" updated`);
      } else {
        await createProduct(payload);
        toast.success(`"${payload.name}" created`);
      }
      setShowForm(false);
      await refreshData();
    } catch {
      toast.error(
        editing ? "Failed to update product" : "Failed to create product",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (p) => {
    try {
      setTogglingId(p.id);
      const res = await toggleProductStatus(p.id);
      const updated = res.data;
      setProducts((prev) =>
        prev.map((prod) => (prod.id === updated.id ? updated : prod)),
      );
      toast.success(
        `${p.name} marked as ${updated.isActive ? "Active" : "Hidden"}`,
      );
    } catch {
      toast.error("Failed to update product status");
    } finally {
      setTogglingId(null);
    }
  };

  const handleCopySlug = async (p) => {
    try {
      await navigator.clipboard.writeText(p.slug);
      setCopiedId(p.id);
      toast.success(`Copied "${p.slug}"`);
      setTimeout(() => setCopiedId((prev) => (prev === p.id ? null : prev)), 1800);
    } catch {
      toast.error("Could not copy slug");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setFilterStatus("all");
    setFilterCategory("all");
    setSortBy("name-asc");
  };

  const hasFilters =
    search.trim().length > 0 ||
    filterStatus !== "all" ||
    filterCategory !== "all" ||
    sortBy !== "name-asc";

  return (
    <div className="rap-page">
      <div className="rap-container">
        {/* ══ COMMAND HERO ══ */}
        <section className="rap-hero">
          <div className="rap-hero-left">
            <span className="rap-eyebrow">
              <Sparkles size={11} /> Store Catalogue
            </span>
            <h1 className="rap-title">
              Product <em>Management</em>
            </h1>
            <p className="rap-sub">
              Manage your RAJBHOG product catalogue, category mapping, pack
              variants, artwork, and storefront availability.
            </p>
          </div>

          <div className="rap-hero-actions">
            <button
              type="button"
              className="rap-btn-ghost"
              onClick={refreshData}
              disabled={refreshing || loading}
            >
              <RefreshCw size={15} className={refreshing ? "rap-spin" : ""} />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
            <button
              type="button"
              className="rap-btn-gold"
              onClick={openCreateForm}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Add Product</span>
            </button>
          </div>
        </section>

        {/* ══ KPI STATS ══ */}
        <section className="rap-stats" aria-label="Product summary">
          <button
            type="button"
            className={`rap-stat ${filterStatus === "all" && filterCategory === "all" ? "is-selected" : ""}`}
            onClick={() => {
              setFilterStatus("all");
              setFilterCategory("all");
            }}
          >
            <span className="rap-stat-icon tone-maroon">
              <Package size={19} />
            </span>
            <span className="rap-stat-body">
              <span className="rap-stat-label">Total Products</span>
              <span className="rap-stat-value">{stats.total}</span>
              <span className="rap-stat-hint">Across {stats.categories} aisles</span>
            </span>
          </button>

          <button
            type="button"
            className={`rap-stat ${filterStatus === "active" ? "is-selected" : ""}`}
            onClick={() => setFilterStatus("active")}
          >
            <span className="rap-stat-icon tone-green">
              <Eye size={19} />
            </span>
            <span className="rap-stat-body">
              <span className="rap-stat-label">Active</span>
              <span className="rap-stat-value">{stats.active}</span>
              <span className="rap-stat-hint">
                {stats.activeRate}% live on storefront
              </span>
            </span>
          </button>

          <button
            type="button"
            className={`rap-stat ${filterStatus === "inactive" ? "is-selected" : ""}`}
            onClick={() => setFilterStatus("inactive")}
          >
            <span className="rap-stat-icon tone-rose">
              <EyeOff size={19} />
            </span>
            <span className="rap-stat-body">
              <span className="rap-stat-label">Hidden</span>
              <span className="rap-stat-value">{stats.inactive}</span>
              <span className="rap-stat-hint">Paused from shoppers</span>
            </span>
          </button>

          <div className="rap-stat is-static">
            <span className="rap-stat-icon tone-gold">
              <Layers size={19} />
            </span>
            <span className="rap-stat-body">
              <span className="rap-stat-label">Categories</span>
              <span className="rap-stat-value">{stats.categories}</span>
              <span className="rap-stat-hint">
                {stats.withImage}/{stats.total} products have artwork
              </span>
            </span>
          </div>
        </section>

        {/* ══ TOOLBAR ══ */}
        <section className="rap-toolbar">
          <div className="rap-search">
            <Search size={16} className="rap-search-icon" />
            <input
              type="text"
              placeholder="Search product name, slug or category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />
            {search && (
              <button
                type="button"
                className="rap-search-clear"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="rap-toolbar-right">
            <div className="rap-pills" role="tablist" aria-label="Status filter">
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
                  className={`rap-pill ${filterStatus === tab.key ? "is-active" : ""}`}
                  onClick={() => setFilterStatus(tab.key)}
                >
                  <span>{tab.label}</span>
                  <span className="rap-pill-count">{tab.count}</span>
                </button>
              ))}
            </div>

            <DropdownSelect
              icon={Layers}
              value={filterCategory}
              options={categoryFilterOptions}
              onChange={setFilterCategory}
              ariaLabel="Filter by category"
              minWidth={172}
            />

            <DropdownSelect
              icon={ArrowUpDown}
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={setSortBy}
              ariaLabel="Sort products"
              minWidth={168}
            />

            <div className="rap-view-toggle" aria-label="View mode">
              <button
                type="button"
                className={`rap-view-btn ${viewMode === "grid" ? "is-active" : ""}`}
                onClick={() => setViewMode("grid")}
                title="Grid view"
                aria-label="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
              <button
                type="button"
                className={`rap-view-btn ${viewMode === "list" ? "is-active" : ""}`}
                onClick={() => setViewMode("list")}
                title="List view"
                aria-label="List view"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Meta Bar */}
        {!loading && (
          <div className="rap-meta-bar">
            <span>
              Showing <strong>{filtered.length}</strong> of{" "}
              <strong>{stats.total}</strong> products
            </span>
            {hasFilters && (
              <button
                type="button"
                className="rap-reset-link"
                onClick={clearFilters}
              >
                <RotateCcw size={12} /> Reset filters
              </button>
            )}
          </div>
        )}

        {/* ══ CONTENT ══ */}
        <section className="rap-content">
          {loading ? (
            <PageLoader message="Loading products…" />
          ) : filtered.length === 0 ? (
            <div className="rap-empty">
              <span className="rap-empty-icon">
                <Package size={28} />
              </span>
              <h3>No products found</h3>
              <p>
                {hasFilters
                  ? "No products match your current search or filter."
                  : "Add your first product to start filling the RAJBHOG shelves."}
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  className="rap-btn-outline"
                  onClick={clearFilters}
                >
                  <RotateCcw size={14} /> Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="rap-btn-primary"
                  onClick={openCreateForm}
                >
                  <Plus size={15} /> Add First Product
                </button>
              )}
            </div>
          ) : viewMode === "grid" ? (
            <>
              <div className="rap-grid">
                {pagination.paginatedItems.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    copied={copiedId === p.id}
                    toggling={togglingId === p.id}
                    onEdit={() => openEditForm(p)}
                    onToggle={() => handleToggle(p)}
                    onCopy={() => handleCopySlug(p)}
                    onVariants={() => setSelectedProduct(p)}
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
                label="products"
              />
            </>
          ) : (
            <>
              <div className="rap-list">
                <div className="rap-list-head" aria-hidden="true">
                  <span>Product</span>
                  <span>Category</span>
                  <span>Slug</span>
                  <span>Status</span>
                  <span>Actions</span>
                </div>
                {pagination.paginatedItems.map((p) => (
                  <ProductRow
                    key={p.id}
                    product={p}
                    copied={copiedId === p.id}
                    toggling={togglingId === p.id}
                    onEdit={() => openEditForm(p)}
                    onToggle={() => handleToggle(p)}
                    onCopy={() => handleCopySlug(p)}
                    onVariants={() => setSelectedProduct(p)}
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
                label="products"
              />
            </>
          )}
        </section>
      </div>

      {/* ══ CREATE / EDIT MODAL ══ */}
      {showForm && (
        <div className="rap-backdrop" onClick={closeModal}>
          <div
            className="rap-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rap-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rap-modal-header">
              <div className="rap-modal-heading">
                <span className="rap-modal-icon">
                  {editing ? <Edit3 size={18} /> : <Plus size={18} />}
                </span>
                <div>
                  <h2 id="rap-modal-title">
                    {editing ? "Edit Product" : "Create New Product"}
                  </h2>
                  <p>
                    {editing
                      ? `Updating "${editing.name}"`
                      : "Add a new item to your storefront catalogue"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="rap-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form className="rap-modal-body" onSubmit={handleSubmit} noValidate>
              <div className="rap-modal-grid">
                {/* LEFT: Fields */}
                <div className="rap-form-col">
                  {/* Category */}
                  <div className="rap-field">
                    <span className="rap-label">
                      Category <span>*</span>
                    </span>
                    <DropdownSelect
                      icon={Layers}
                      value={form.categoryId ? String(form.categoryId) : ""}
                      options={formCategoryOptions}
                      placeholder="Select a category"
                      onChange={(val) => {
                        setForm((prev) => ({ ...prev, categoryId: val }));
                        if (errors.categoryId) {
                          setErrors((prev) => ({
                            ...prev,
                            categoryId: undefined,
                          }));
                        }
                      }}
                      fullWidth
                      hasError={Boolean(errors.categoryId)}
                      ariaLabel="Select product category"
                    />
                    {errors.categoryId && (
                      <span className="rap-error">
                        <AlertCircle size={13} /> {errors.categoryId}
                      </span>
                    )}
                  </div>

                  {/* Name & Slug */}
                  <div className="rap-field-row">
                    <div className="rap-field">
                      <label className="rap-label" htmlFor="rap-name">
                        Product Name <span>*</span>
                      </label>
                      <div className="rap-input-wrap">
                        <Tag size={15} className="rap-input-icon" />
                        <input
                          id="rap-name"
                          type="text"
                          className={`rap-input ${errors.name ? "has-error" : ""}`}
                          value={form.name}
                          onChange={handleNameChange}
                          placeholder="e.g. Sunflower Oil"
                          autoFocus
                        />
                      </div>
                      {errors.name && (
                        <span className="rap-error">
                          <AlertCircle size={13} /> {errors.name}
                        </span>
                      )}
                    </div>

                    <div className="rap-field">
                      <div className="rap-label-row">
                        <label className="rap-label" htmlFor="rap-slug">
                          URL Slug <span>*</span>
                        </label>
                        <button
                          type="button"
                          className="rap-inline-btn"
                          onClick={() => {
                            setForm((prev) => ({
                              ...prev,
                              slug: toSlug(prev.name),
                            }));
                            setErrors((prev) => ({ ...prev, slug: undefined }));
                          }}
                          disabled={!form.name.trim()}
                        >
                          <RotateCcw size={11} /> Generate
                        </button>
                      </div>
                      <div className="rap-input-wrap">
                        <Link2 size={15} className="rap-input-icon" />
                        <input
                          id="rap-slug"
                          type="text"
                          className={`rap-input rap-input-mono ${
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
                          placeholder="sunflower-oil"
                        />
                      </div>
                      {errors.slug && (
                        <span className="rap-error">
                          <AlertCircle size={13} /> {errors.slug}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Product Image Upload */}
                  <div className="rap-field">
                    <label className="rap-label" htmlFor="rap-image-file">
                      Product Image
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
                        htmlFor="rap-image-file"
                        className="rap-btn-ghost"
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
                          <Loader2 size={15} className="rap-spin" />
                        ) : (
                          <Upload size={15} />
                        )}
                        <span>
                          {uploadingImage
                            ? "Uploading…"
                            : form.imageUrl
                              ? "Change Image"
                              : "Upload Product Image"}
                        </span>
                        <input
                          id="rap-image-file"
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
                      <span className="rap-error">
                        <AlertCircle size={13} /> {errors.imageUrl}
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <div className="rap-field">
                    <div className="rap-label-row">
                      <label className="rap-label" htmlFor="rap-desc">
                        Description
                      </label>
                      <span className="rap-char-count">
                        {form.description.length}/400
                      </span>
                    </div>
                    <div className="rap-input-wrap">
                      <FileText size={15} className="rap-input-icon is-top" />
                      <textarea
                        id="rap-desc"
                        className="rap-textarea"
                        rows={3}
                        maxLength={400}
                        value={form.description}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        placeholder="Highlight quality, origin, usage, or purity…"
                      />
                    </div>
                  </div>

                  {/* Visibility */}
                  <div className="rap-field">
                    <span className="rap-label">Storefront Visibility</span>
                    <button
                      type="button"
                      className={`rap-visibility-card ${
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
                        className={`rap-switch ${form.isActive ? "on" : "off"}`}
                      >
                        <span className="rap-switch-thumb" />
                      </span>
                      <span className="rap-visibility-text">
                        <strong>{form.isActive ? "Active" : "Hidden"}</strong>
                        <small>
                          {form.isActive
                            ? "Visible and ready for customers to browse"
                            : "Saved as draft, hidden from storefront"}
                        </small>
                      </span>
                    </button>
                  </div>
                </div>

                {/* RIGHT: Live Preview */}
                <aside className="rap-preview-col" aria-label="Live preview">
                  <span className="rap-preview-label">Live Card Preview</span>
                  <div className="rap-card is-preview">
                    <div className="rap-card-media">
                      <ProductThumb
                        src={form.imageUrl}
                        alt={form.name || "Preview"}
                        large
                      />
                      <span
                        className={`rap-status-badge ${
                          form.isActive ? "is-active" : "is-hidden"
                        }`}
                      >
                        <i className="rap-status-dot" />
                        {form.isActive ? "Live" : "Hidden"}
                      </span>
                    </div>
                    <div className="rap-card-body">
                      <span className="rap-cat-pill">
                        <Layers size={11} /> {selectedCategoryName}
                      </span>
                      <h3 className="rap-card-name">
                        {form.name.trim() || "Product Name"}
                      </h3>
                      <span className="rap-slug-chip is-static">
                        <code>/{form.slug.trim() || "product-slug"}</code>
                      </span>
                      <p className="rap-card-desc">
                        {form.description.trim() ||
                          "Write a brief product highlight shown on product listings."}
                      </p>
                    </div>
                  </div>
                </aside>
              </div>

              <div className="rap-modal-footer">
                <button
                  type="button"
                  className="rap-btn-outline"
                  onClick={closeModal}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rap-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="rap-spin" />
                      <span>Saving…</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span>
                        {editing ? "Save Changes" : "Create Product"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══ VARIANT DRAWER ══ */}
      {selectedProduct && (
        <ProductVariantDrawer
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}

/* ============================================================
   IMAGE THUMB WITH SAFE FALLBACK
   ============================================================ */
function ProductThumb({ src, alt, large = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const trimmed = typeof src === "string" ? src.trim() : "";
  const showImg = Boolean(trimmed) && failedSrc !== trimmed;

  if (!showImg) {
    return (
      <div className="rap-placeholder">
        <ImageIcon size={large ? 30 : 18} strokeWidth={1.6} />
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
function ProductCard({
  product: p,
  copied,
  toggling,
  onEdit,
  onToggle,
  onCopy,
  onVariants,
}) {
  return (
    <article className={`rap-card ${!p.isActive ? "is-muted" : ""}`}>
      <div className="rap-card-media">
        <ProductThumb src={p.imageUrl} alt={p.name} large />
        <span
          className={`rap-status-badge ${
            p.isActive ? "is-active" : "is-hidden"
          }`}
        >
          <i className="rap-status-dot" />
          {p.isActive ? "Live" : "Hidden"}
        </span>
        <a
          href={`/product/${p.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="rap-preview-link"
          title="Preview storefront product"
          aria-label={`Preview ${p.name}`}
        >
          <ExternalLink size={13} />
        </a>
      </div>

      <div className="rap-card-body">
        {p.categoryName && (
          <span className="rap-cat-pill">
            <Layers size={11} />
            {p.categoryName}
          </span>
        )}
        <h3 className="rap-card-name" title={p.name}>
          {p.name}
        </h3>
        <button
          type="button"
          className="rap-slug-chip"
          onClick={onCopy}
          title="Copy slug"
        >
          <code>/{p.slug}</code>
          {copied ? <Check size={11} /> : <Copy size={11} />}
        </button>
        {p.description ? (
          <p className="rap-card-desc">{p.description}</p>
        ) : (
          <p className="rap-card-desc is-empty">No description added yet.</p>
        )}
      </div>

      <div className="rap-card-footer">
        <div className="rap-card-btns">
          <button
            type="button"
            className="rap-btn-edit"
            onClick={onEdit}
            aria-label={`Edit ${p.name}`}
          >
            <Edit3 size={13} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            className="rap-btn-variants"
            onClick={onVariants}
            aria-label={`Manage variants for ${p.name}`}
          >
            <Box size={13} />
            <span>Variants</span>
          </button>
        </div>

        <button
          type="button"
          className={`rap-switch ${p.isActive ? "on" : "off"}`}
          onClick={onToggle}
          disabled={toggling}
          title={p.isActive ? "Hide product" : "Activate product"}
          aria-label={`Toggle ${p.name} status`}
          aria-pressed={Boolean(p.isActive)}
        >
          <span className="rap-switch-thumb">
            {toggling && <Loader2 size={9} className="rap-spin" />}
          </span>
        </button>
      </div>
    </article>
  );
}

/* ============================================================
   LIST ROW
   ============================================================ */
function ProductRow({
  product: p,
  copied,
  toggling,
  onEdit,
  onToggle,
  onCopy,
  onVariants,
}) {
  return (
    <div className={`rap-row ${!p.isActive ? "is-muted" : ""}`}>
      <div className="rap-row-main">
        <div className="rap-row-thumb">
          <ProductThumb src={p.imageUrl} alt={p.name} />
        </div>
        <div className="rap-row-text">
          <span className="rap-row-name">{p.name}</span>
          <span className="rap-row-desc">
            {p.description || "No description added yet."}
          </span>
        </div>
      </div>

      <div className="rap-row-cat">
        {p.categoryName ? (
          <span className="rap-cat-pill">
            <Layers size={11} />
            {p.categoryName}
          </span>
        ) : (
          <span className="rap-muted-dash">—</span>
        )}
      </div>

      <div className="rap-row-slug">
        <button
          type="button"
          className="rap-slug-chip"
          onClick={onCopy}
          title="Copy slug"
        >
          <code>/{p.slug}</code>
          {copied ? <Check size={11} /> : <Copy size={11} />}
        </button>
      </div>

      <div className="rap-row-status">
        <span
          className={`rap-status-badge is-inline ${
            p.isActive ? "is-active" : "is-hidden"
          }`}
        >
          <i className="rap-status-dot" />
          {p.isActive ? "Live" : "Hidden"}
        </span>
      </div>

      <div className="rap-row-actions">
        <button
          type="button"
          className="rap-btn-edit is-compact"
          onClick={onEdit}
        >
          <Edit3 size={12} />
          <span>Edit</span>
        </button>
        <button
          type="button"
          className="rap-btn-variants is-compact"
          onClick={onVariants}
        >
          <Box size={12} />
          <span>Variants</span>
        </button>
        <button
          type="button"
          className={`rap-switch ${p.isActive ? "on" : "off"}`}
          onClick={onToggle}
          disabled={toggling}
          title={p.isActive ? "Hide product" : "Activate product"}
          aria-label={`Toggle ${p.name} status`}
          aria-pressed={Boolean(p.isActive)}
        >
          <span className="rap-switch-thumb">
            {toggling && <Loader2 size={9} className="rap-spin" />}
          </span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   CUSTOM DROPDOWN (matches Royal theme, single-line focus)
   ============================================================ */
function DropdownSelect({
  icon,
  value,
  options,
  onChange,
  placeholder = "Select option",
  ariaLabel,
  minWidth = 170,
  fullWidth = false,
  hasError = false,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const LeadIcon = icon;
  const activeOpt = options.find((o) => String(o.value) === String(value));

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div
      className={`rap-dd ${fullWidth ? "is-full" : ""}`}
      style={fullWidth ? undefined : { minWidth }}
      ref={ref}
    >
      <button
        type="button"
        className={`rap-dd-trigger ${open ? "is-open" : ""} ${
          hasError ? "has-error" : ""
        }`}
        onClick={() => setOpen((p) => !p)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        {LeadIcon && <LeadIcon size={14} className="rap-dd-lead" />}
        <span className={`rap-dd-label ${!activeOpt ? "is-placeholder" : ""}`}>
          {activeOpt ? activeOpt.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`rap-dd-chevron ${open ? "is-rotated" : ""}`}
        />
      </button>

      {open && (
        <div
          className={`rap-dd-menu ${fullWidth ? "is-full" : ""}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((opt) => {
            const selected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`rap-dd-option ${selected ? "is-selected" : ""}`}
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
