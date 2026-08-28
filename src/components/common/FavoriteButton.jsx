import React from "react";
import { Heart } from "lucide-react";
import { cn } from "../../utils/format.js";
import { useFavorites } from "../../context/FavoritesContext.jsx";

export default function FavoriteButton({ product, className, solidBg = true }) {
  const { ids, toggle, pendingId } = useFavorites();
  const active = ids.has(product.id);
  const pending = pendingId === product.id;

  return (
    <button
      type="button"
      aria-label={active ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(product);
      }}
      className={cn(
        "grid size-9 place-items-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95",
        solidBg ? "bg-white/95 shadow-card backdrop-blur" : "border border-line bg-white",
        active ? "text-red-500" : "text-ink/70 hover:text-red-500",
        className
      )}
    >
      <Heart className={cn("size-[18px] transition-transform", active && "anim-pop fill-current", pending && "animate-pulse")} aria-hidden />
    </button>
  );
}
