
"use client";

import { useEffect, useState } from "react";
import {
  Package,
  Tags,
  ShoppingBag,
  Wallet,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  CalendarDays,
} from "lucide-react";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>

          <p className="mt-2 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function RevenueChart({ data }) {
  const maxRevenue = Math.max(
    ...data.map((item) => item.revenue),
    1
  );

  return (
    <div>
      <div className="flex h-52 items-end gap-3 border-b border-slate-100 pb-2">
        {data.map((item, index) => {
          const height = Math.max(
            (item.revenue / maxRevenue) * 100,
            item.revenue > 0 ? 5 : 0
          );

          return (
            <div
              key={String(item.date)}
              className="flex h-full flex-1 flex-col items-center justify-end gap-2"
            >
              <div className="flex h-full w-full items-end">
                <div
                  title={formatRupiah(item.revenue)}
                  className="w-full rounded-t-md bg-blue-600 transition-all hover:bg-blue-700"
                  style={{ height: `${height}%` }}
                />
              </div>

              <span className="text-[10px] text-slate-400">
                {new Intl.DateTimeFormat("id-ID", {
                  day: "2-digit",
                  month: "short",
                }).format(new Date(item.date))}
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-slate-400">
        Pendapatan transaksi selesai selama 7 hari terakhir.
      </p>
    </div>
  );
}

export default function DashboardContent() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/dashboard/summary", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal mengambil data dashboard."
        );
      }

      setData(result.data);
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <RefreshCw size={18} className="animate-spin" />
          Memuat data dashboard...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="font-semibold text-red-700">
          Gagal memuat dashboard
        </p>

        <p className="mt-1 text-sm text-red-600">
          {error}
        </p>

        <button
          onClick={loadDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
        >
          <RefreshCw size={15} />
          Coba lagi
        </button>
      </div>
    );
  }

  const stats = data.statistics;

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Ringkasan Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Pantau aktivitas dan performa toko Anda.
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <CalendarDays size={17} />

          {new Intl.DateTimeFormat("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          }).format(new Date())}
        </div>
      </div>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Produk"
          value={stats.total_products}
          description="Produk aktif dalam katalog"
          icon={Package}
        />

        <StatCard
          title="Total Kategori"
          value={stats.total_categories}
          description="Kategori aktif"
          icon={Tags}
        />

        <StatCard
          title="Transaksi Hari Ini"
          value={stats.total_transactions}
          description="Transaksi berstatus selesai"
          icon={ShoppingBag}
        />

        <StatCard
          title="Pendapatan Hari Ini"
          value={formatRupiah(stats.total_revenue)}
          description="Total penjualan hari ini"
          icon={Wallet}
        />
      </section>

      {/* Chart and low stock */}
      <section className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <div className="mb-6">
            <h2 className="font-semibold text-slate-900">
              Pendapatan Mingguan
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Perkembangan pendapatan selama tujuh hari.
            </p>
          </div>

          <RevenueChart data={data.weekly_revenue} />
        </div>

        {/* Low stock */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Stok Menipis
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Produk perlu diperhatikan
              </p>
            </div>

            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <AlertTriangle size={19} />
            </div>
          </div>

          {data.low_stock_products.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                Semua stok aman
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Tidak ada produk yang mencapai batas minimum.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.low_stock_products.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {product.name}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-400">
                      {product.sku}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-red-600">
                      {product.stock_quantity}
                    </p>

                    <p className="text-[10px] text-slate-400">
                      Min. {product.minimum_stock}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent sales */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">
              Transaksi Terbaru
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Lima transaksi terakhir yang tercatat.
            </p>
          </div>

          <ArrowUpRight size={18} className="text-slate-400" />
        </div>

        {data.recent_sales.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Belum ada transaksi
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Transaksi penjualan akan ditampilkan di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">
                    Invoice
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Kasir
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Pembayaran
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Total
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Status
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Tanggal
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {data.recent_sales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                      {sale.invoice_number}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {sale.cashier_name}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      {sale.payment_method}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
                      {formatRupiah(sale.total)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          sale.status === "COMPLETED"
                            ? "bg-green-50 text-green-700"
                            : sale.status === "VOID"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {sale.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      {formatDate(sale.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
