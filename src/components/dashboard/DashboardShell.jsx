"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  ReceiptText,
  Boxes,
  BarChart3,
  Users,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

import LogoutButton from "@/components/auth/LogoutButton";

const navigation = [
  {
    label: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    section: "OPERASIONAL",
  },
  {
    label: "Produk",
    href: "/products",
    icon: Package,
  },
  {
    label: "Kategori",
    href: "/categories",
    icon: Tags,
  },
  {
    label: "Transaksi",
    href: "/sales",
    icon: ShoppingCart,
    disabled: true,
  },
  {
    label: "Riwayat Penjualan",
    href: "/sales/history",
    icon: ReceiptText,
    disabled: true,
  },
  {
    label: "Stok",
    href: "/stock",
    icon: Boxes,
    disabled: true,
  },
  {
    section: "MANAJEMEN",
  },
  {
    label: "Laporan",
    href: "/reports",
    icon: BarChart3,
    disabled: true,
  },
  {
    label: "Pengguna",
    href: "/users",
    icon: Users,
    disabled: true,
  },
];

export default function DashboardShell({ user, children }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentPage =
    navigation.find(
      (item) =>
        item.href &&
        !item.disabled &&
        (pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(`${item.href}/`)))
    )?.label || "Dashboard";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Overlay mobile */}
      {sidebarOpen && (
        <button
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-lg font-bold text-white">
              W
            </div>

            <div>
              <h1 className="text-base font-bold text-slate-900">
                Wardal POS
              </h1>
              <p className="text-xs text-slate-500">
                Point of Sale System
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="text-slate-500 lg:hidden"
            aria-label="Tutup sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigasi */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {navigation.map((item, index) => {
            if (item.section) {
              return (
                <p
                  key={item.section}
                  className="px-3 pb-1 pt-5 text-[10px] font-bold tracking-widest text-slate-400"
                >
                  {item.section}
                </p>
              );
            }

            const Icon = item.icon;

            const active =
              !item.disabled &&
              (pathname === item.href ||
                (item.href !== "/" &&
                  pathname.startsWith(`${item.href}/`)));

            const menuClass = `flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-blue-50 font-semibold text-blue-700"
                : item.disabled
                  ? "cursor-not-allowed text-slate-400"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`;

            const content = (
              <>
                <div className="flex items-center gap-3">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </div>

                {item.disabled && (
                  <span className="text-[9px] font-medium text-slate-400">
                    SOON
                  </span>
                )}

                {active && <ChevronRight size={15} />}
              </>
            );

            if (item.disabled) {
              return (
                <div
                  key={item.label}
                  className={menuClass}
                  title="Modul belum tersedia"
                  aria-disabled="true"
                >
                  {content}
                </div>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                aria-current={active ? "page" : undefined}
                className={menuClass}
              >
                {content}
              </Link>
            );
          })}
        </nav>

        {/* Informasi pengguna */}
        <div className="shrink-0 border-t border-slate-200 p-4">
          <div className="mb-3">
            <p className="truncate text-sm font-semibold text-slate-800">
              {user.full_name}
            </p>

            <p className="mt-0.5 text-xs text-slate-500">
              {user.role}
            </p>
          </div>

          <LogoutButton />
        </div>
      </aside>

      {/* Main area */}
      <div className="min-h-screen lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                {currentPage}
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Wardal Point of Sale
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-800">
                {user.full_name}
              </p>
              <p className="text-xs text-slate-500">
                {user.role}
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
              {user.full_name?.charAt(0)?.toUpperCase() || "U"}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
