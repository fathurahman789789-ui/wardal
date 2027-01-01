import { Suspense } from "react";
import DashboardContent from "@/components/dashboard/DashboardContent";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          Memuat data dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}