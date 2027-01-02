import { Suspense } from "react";
import ProductsContent from "@/components/dashboard/products/ProductsContent";


export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          Memuat data produk...
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}