import React from "react";
import { Sofa } from "lucide-react";
import { cn } from "../../utils/format.js";
import ProductCard from "./ProductCard.jsx";
import { ProductCardSkeleton, EmptyState, ErrorState } from "../common/States.jsx";

export default function ProductGrid({
  products = [],
  loading = false,
  error = null,
  onRetry,
  skeletonCount = 8,
  gridClassName = "sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4",
  emptyTitle = "No furniture found",
  emptyBody = "Try adjusting your search or clearing a few filters.",
  emptyAction,
}) {
  if (loading) {
    return (
      <div className={cn("grid grid-cols-1 gap-5", gridClassName)} aria-busy="true" aria-label="Loading products">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) return <ErrorState message={error.message || "Could not load products."} onRetry={onRetry} />;

  if (products.length === 0)
    return (
      <EmptyState
        icon={Sofa}
        title={emptyTitle}
        body={emptyBody}
        action={emptyAction}
      />
    );

  return (
    <div className={cn("grid grid-cols-1 gap-5", gridClassName)}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
