import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, Check } from "lucide-react";
import { cn, timeAgo } from "../../utils/format.js";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { Badge, Stars, Price, Spinner } from "../common/ui.jsx";
import FavoriteButton from "../common/FavoriteButton.jsx";

const PLACEHOLDER =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 500'><rect width='400' height='500' fill='#eef1f6'/><path d='M110 265v-40a22 22 0 0 1 44 0v18h92v-18a22 22 0 0 1 44 0v40v40h-18v26h-36v-26h-88v26h-36v-26h-20z' fill='#c3ccd9'/></svg>`
  );

export function SmartImage({ srcs = [], alt, className, eager = false }) {
  const [idx, setIdx] = useState(0);
  const chain = [...srcs.filter(Boolean), PLACEHOLDER];
  const src = chain[Math.min(idx, chain.length - 1)];
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      onError={() => idx < chain.length - 1 && setIdx(idx + 1)}
      className={className}
    />
  );
}

export default function ProductCard({ product, className }) {
  const cart = useCart();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const out = product.stock <= 0;
  const isNew = Date.now() - new Date(product.createdAt).getTime() < 14 * 86_400_000;

  const handleAdd = async (e) => {
    e.preventDefault();
    if (out || adding) return;
    setAdding(true);
    try {
      await cart.addItem(product, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
      toast.success(`${product.name} added to your cart`, "Cart");
    } catch (err) {
      toast.error(err.message || "Could not add to cart", "Cart");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lift",
        className
      )}
    >
      <Link to={`/products/${product.slug}`} tabIndex={-1} aria-hidden className="relative block aspect-[4/5] overflow-hidden bg-slate-100">
        <SmartImage
          srcs={[product.images?.[0], product.category?.image]}
          alt={product.name}
          className={cn("size-full object-cover transition-transform duration-500 group-hover:scale-[1.05]", out && "opacity-60 saturate-50")}
        />
        <span className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.discount > 0 && <Badge tone="amber">−{product.discount}%</Badge>}
          {isNew && !out && <Badge tone="navy">New in</Badge>}
          {out && <Badge tone="gray" className="bg-white/90">Out of stock</Badge>}
        </span>
      </Link>

      <FavoriteButton product={product} className="absolute right-3 top-3" />

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mist">
          {product.category?.name}
          {product.seller?.storeName && <span className="font-medium normal-case tracking-normal"> · {product.seller.storeName}</span>}
        </p>
        <Link to={`/products/${product.slug}`} className="mt-1 line-clamp-2 min-h-[42px] text-[15px] font-semibold leading-snug text-ink transition hover:text-primary-600">
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center gap-1.5">
          <Stars value={product.rating} />
          <span className="text-xs font-semibold text-ink">{Number(product.rating).toFixed(1)}</span>
          <span className="text-xs text-mist">· {timeAgo(product.createdAt)}</span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <Price price={product.price} oldPrice={product.oldPrice} />
            {!out && product.stock <= 5 && (
              <p className="mt-1 text-[11px] font-semibold text-accent-600">Only {product.stock} left</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={out || adding}
            aria-label={out ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-bold transition-all active:scale-95 disabled:pointer-events-none disabled:opacity-45",
              added
                ? "bg-emerald-600 text-white"
                : "bg-navy-900 text-white hover:bg-primary-600"
            )}
          >
            {adding ? (
              <Spinner className="size-4" />
            ) : added ? (
              <>
                <Check className="size-4" aria-hidden /> Added
              </>
            ) : (
              <>
                <ShoppingBag className="size-4" aria-hidden /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
