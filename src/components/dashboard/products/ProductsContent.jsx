
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Power,
  X,
  Package,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const initialForm = {
  category_id: "",
  sku: "",
  barcode: "",
  name: "",
  description: "",
  cost_price: "",
  selling_price: "",
  stock_quantity: "0",
  minimum_stock: "0",
  image_url: "",
};

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function ProductContent() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [role, setRole] = useState("CASHIER");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [categoryId, setCategoryId] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    total_pages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);

  const isAdmin = role === "ADMIN";

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        status,
        page: String(page),
        limit: "10",
      });

      if (categoryId) params.set("category_id", categoryId);

      const response = await fetch(`/api/products?${params}`, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil produk");
      }

      setProducts(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, status, categoryId, page]);

  async function loadCategories() {
    try {
      const response = await fetch(
        "/api/categories?status=active&limit=100",
        { cache: "no-store" }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        setCategories(result.data);
      }
    } catch (err) {
      console.error("Gagal mengambil kategori:", err);
    }
  }

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });
        const result = await response.json();

        if (response.ok && result.success) {
          setRole(result.data.role);
        }
      } catch (err) {
        console.error("Gagal mengambil pengguna:", err);
      }
    }

    loadUser();
    loadCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadProducts, 300);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  function openAddModal() {
    setEditing(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  }

  function openEditModal(product) {
    setEditing(product);
    setForm({
      category_id: product.category_id
        ? String(product.category_id)
        : "",
      sku: product.sku || "",
      barcode: product.barcode || "",
      name: product.name || "",
      description: product.description || "",
      cost_price: String(product.cost_price ?? ""),
      selling_price: String(product.selling_price ?? ""),
      stock_quantity: String(product.stock_quantity ?? 0),
      minimum_stock: String(product.minimum_stock ?? 0),
      image_url: product.image_url || "",
    });

    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditing(null);
    setForm(initialForm);
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((old) => ({ ...old, [name]: value }));
  }

  async function saveProduct(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      category_id: form.category_id
        ? Number(form.category_id)
        : null,
      sku: form.sku.trim(),
      barcode: form.barcode.trim() || null,
      name: form.name.trim(),
      description: form.description.trim() || null,
      cost_price: Number(form.cost_price),
      selling_price: Number(form.selling_price),
      minimum_stock: Number(form.minimum_stock),
      image_url: form.image_url.trim() || null,
    };

    // Stok awal hanya dikirim saat membuat produk.
    if (!editing) {
      payload.stock_quantity = Number(form.stock_quantity);
    }

    try {
      const response = await fetch(
        editing ? `/api/products/${editing.id}` : "/api/products",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan produk");
      }

      setModalOpen(false);
      setEditing(null);
      setForm(initialForm);
      setSuccess(result.message);
      setPage(1);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(product) {
    const action = product.is_active ? "menonaktifkan" : "mengaktifkan";

    if (!confirm(`Yakin ingin ${action} produk "${product.name}"?`)) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !product.is_active }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengubah status produk");
      }

      setSuccess(result.message);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleFilterChange(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Manajemen Produk
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola informasi produk, harga, dan stok awal.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            <Plus size={18} />
            Tambah Produk
          </button>
        )}
      </div>

      {/* Notification */}
      {error && !modalOpen && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-3">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => handleFilterChange(setSearch, e.target.value)}
            placeholder="Cari nama, SKU, barcode..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) =>
            handleFilterChange(setCategoryId, e.target.value)
          }
          className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="">Semua kategori</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => handleFilterChange(setStatus, e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
        >
          <option value="active">Produk aktif</option>
          <option value="inactive">Produk nonaktif</option>
          <option value="all">Semua produk</option>
        </select>
      </div>

      {/* Product table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-800">Daftar Produk</h2>
          <span className="text-sm text-slate-500">
            {pagination.total} produk
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Produk</th>
                <th className="px-5 py-3">SKU</th>
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3">Harga Modal</th>
                <th className="px-5 py-3">Harga Jual</th>
                <th className="px-5 py-3">Stok</th>
                <th className="px-5 py-3">Status</th>
                {isAdmin && <th className="px-5 py-3">Aksi</th>}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 8 : 7}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    Memuat data produk...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 8 : 7}
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    <Package className="mx-auto mb-2 text-slate-400" size={28} />
                    Produk tidak ditemukan.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-800">
                        {product.name}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {product.barcode || "Tanpa barcode"}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {product.sku}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {product.category_name || "-"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatRupiah(product.cost_price)}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {formatRupiah(product.selling_price)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={
                          Number(product.stock_quantity) <=
                          Number(product.minimum_stock)
                            ? "font-semibold text-red-600"
                            : "text-slate-700"
                        }
                      >
                        {Number(product.stock_quantity).toLocaleString("id-ID")}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          product.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {product.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>

                    {isAdmin && (
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(product)}
                            title="Edit produk"
                            className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => toggleStatus(product)}
                            title={
                              product.is_active ? "Nonaktifkan" : "Aktifkan"
                            }
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                          >
                            <Power size={17} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500">
            Halaman {pagination.page} dari{" "}
            {Math.max(1, pagination.total_pages)}
          </p>

          <div className="flex gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((old) => old - 1)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              disabled={page >= pagination.total_pages || loading}
              onClick={() => setPage((old) => old + 1)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">
                  {editing ? "Edit Produk" : "Tambah Produk"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Isi informasi produk dengan benar.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="space-y-5 p-6">
              {error && (
                <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Nama Produk *
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    required
                    minLength={2}
                    maxLength={150}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    placeholder="Contoh: Indomie Goreng"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Kategori
                  </label>
                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={updateField}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Tanpa kategori</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    SKU *
                  </label>
                  <input
                    name="sku"
                    value={form.sku}
                    onChange={updateField}
                    required
                    maxLength={50}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    placeholder="PRD-001"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Barcode
                  </label>
                  <input
                    name="barcode"
                    value={form.barcode}
                    onChange={updateField}
                    maxLength={100}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    placeholder="Nomor barcode"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Harga Modal (Rp) *
                  </label>
                  <input
                    type="number"
                    name="cost_price"
                    value={form.cost_price}
                    onChange={updateField}
                    min="0"
                    step="1"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Harga Jual (Rp) *
                  </label>
                  <input
                    type="number"
                    name="selling_price"
                    value={form.selling_price}
                    onChange={updateField}
                    min="0"
                    step="1"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                {!editing && (
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Stok Awal *
                    </label>
                    <input
                      type="number"
                      name="stock_quantity"
                      value={form.stock_quantity}
                      onChange={updateField}
                      min="0"
                      step="0.001"
                      required
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                    <p className="mt-1 text-xs text-slate-400">
                      Hanya diisi saat membuat produk.
                    </p>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Batas Minimum Stok
                  </label>
                  <input
                    type="number"
                    name="minimum_stock"
                    value={form.minimum_stock}
                    onChange={updateField}
                    min="0"
                    step="0.001"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    URL Gambar Produk
                  </label>
                  <input
                    type="url"
                    name="image_url"
                    value={form.image_url}
                    onChange={updateField}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    placeholder="https://..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Deskripsi
                  </label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    rows={3}
                    className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    placeholder="Deskripsi produk (opsional)"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {saving
                    ? "Menyimpan..."
                    : editing
                      ? "Simpan Perubahan"
                      : "Tambah Produk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
