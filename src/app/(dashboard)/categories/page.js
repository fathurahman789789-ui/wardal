import CategoryContent from "@/components/dashboard/categories/CategoriesContent";
import { Suspense } from "react";

export default function CategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          Memuat data categories...
        </div>
      }
    >
      <CategoryContent />
    </Suspense>
  );
}