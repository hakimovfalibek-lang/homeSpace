import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart, ArrowRight } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { favoriteService } from "../services/favoriteService.js";
import ProductGrid from "../components/products/ProductGrid.jsx";

export default function Favorites() {
  usePageMeta("Your Wishlist");
  const { user } = useAuth();
  const { data: favorites = [], isPending, isError, error, refetch } = useQuery({
    queryKey: ["favorites"],
    queryFn: favoriteService.getFavorites,
    enabled: Boolean(user),
  });

  return (
    <div className="wrap py-10">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-600">Saved for later</p>
        <h1 className="mt-1.5 font-display text-4xl font-semibold tracking-tight text-ink">Your Wishlist</h1>
        <p className="mt-1.5 text-sm text-mist">
          {isPending ? "Loading your saved pieces…" : `${favorites.length} ${favorites.length === 1 ? "piece" : "pieces"} you're keeping an eye on.`}
        </p>
      </div>

      <ProductGrid
        products={favorites}
        loading={isPending}
        error={isError ? error : null}
        onRetry={refetch}
        skeletonCount={4}
        gridClassName="grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        emptyTitle="Your wishlist is empty."
        emptyBody="Tap the heart on any piece to save it here — we'll keep it warm until you're ready."
        emptyAction={
          <Link to="/shop" className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-700">
            Explore Furniture <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
    </div>
  );
}
