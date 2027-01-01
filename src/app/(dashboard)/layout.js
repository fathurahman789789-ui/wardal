import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DashboardShell from "@/components/dashboard/DashboardShell";

async function DashboardAuth({ children }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <DashboardShell user={user}>
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <Suspense fallback={<div className="p-6">Memuat dashboard...</div>}>
      <DashboardAuth>{children}</DashboardAuth>
    </Suspense>
  );
}