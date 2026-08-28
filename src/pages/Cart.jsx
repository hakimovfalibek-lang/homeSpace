import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingBag, Trash2, Heart, ArrowRight, Info } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { Button, QtyStepper, Price } from "../components/common/ui.jsx";
import { EmptyState, PageLoader } from "../components/common/States.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useFavorites } from "../context/FavoritesContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { money, FREE_DELIVERY_THRESHOLD } from "../utils/format.js";

export default function Cart() {
  usePageMeta("Your Cart");
  const cart = useCart();
  const { user } = useAuth();
  const { toggle } = useFavorites();
  const toast = useToast();
  const navigate = useNavigate();

  if (cart.loading) return <PageLoader label="Loading your cart…" />;

  if (cart.items.length === 0)
    return (
      <div className="wrap py-16">
        <h1 className="mb-2 text-center font-display text-4xl font-semibold text-ink">Your Cart</h1>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          body="Everything you add ends up here — start with a statement sofa or a better desk chair."
          action={
            <Link to="/shop" className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-700">
              Explore Furniture <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
      </div>
    );

  const toFree = FREE_DELIVERY_THRESHOLD - cart.subtotal;

  const moveToWishlist = (item) => {
    toggle({
      id: item.productId,
      name: item.product.name,
      slug: item.product.slug,
      price: item.product.price,
      oldPrice: item.product.oldPrice,
      discount: item.product.discount || 0,
      rating: item.product.rating || 4.5,
      stock: item.product.stock,
      images: item.product.images || [item.product.image],
      image: item.product.image,
      category: item.product.category,
      seller: item.product.seller,
      createdAt: item.product.createdAt || new Date().toISOString(),
    });
    cart.removeItem(item);
  };

  return (
    <div className="wrap py-10">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
        Your Cart <span className="text-xl font-normal text-mist">({cart.count} {cart.count === 1 ? "item" : "items"})</span>
      </h1>

      {!user && (
        <p className="mt-4 flex items-center gap-2 rounded-xl border border-primary-100 bg-primary-50 px-4 py-3 text-sm font-medium text-primary-700">
          <Info className="size-4 shrink-0" aria-hidden />
          You're shopping as a guest — sign in at checkout and we'll sync this cart to your account.
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-4">
          {cart.items.map((item) => (
            <li key={item.key} className="anim-fade-up flex gap-4 rounded-2xl border border-line bg-white p-4">
              <Link to={`/products/${item.product.slug}`} className="block size-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:size-28">
                <SmartImage
                  srcs={[item.product.images?.[0] || item.product.image, item.product.category?.image]}
                  alt={item.product.name}
                  className="size-full object-cover"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-mist">{item.product.category?.name}</p>
                    <Link to={`/products/${item.product.slug}`} className="mt-0.5 line-clamp-1 font-semibold text-ink transition hover:text-primary-600">
                      {item.product.name}
                    </Link>
                    <p className="mt-0.5 text-[13px] text-mist">{money(item.product.price)} each</p>
                  </div>
                  <p className="shrink-0 font-bold text-ink">{money(item.lineTotal)}</p>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <QtyStepper
                    compact
                    value={item.quantity}
                    max={Math.max(item.product.stock, 1)}
                    onChange={(q) => cart.updateQuantity(item, q)}
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveToWishlist(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-mist transition hover:bg-red-50 hover:text-red-500"
                    >
                      <Heart className="size-4" aria-hidden /> Save for later
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        cart.removeItem(item);
                        toast.info("Removed from cart");
                      }}
                      aria-label={`Remove ${item.product.name} from cart`}
                      className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-red-50 hover:text-danger"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* summary */}
        <aside className="h-fit rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-[132px]">
          <h2 className="font-display text-xl font-semibold text-ink">Order summary</h2>
          {toFree > 0 ? (
            <div className="mt-4">
              <p className="text-[13px] font-semibold text-ink">
                Add <span className="text-primary-600">{money(toFree)}</span> more for free delivery
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper">
                <div
                  className="h-full rounded-full bg-accent-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, (cart.subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] font-bold text-emerald-700">
              You unlocked free delivery
            </p>
          )}
          <dl className="mt-5 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-mist">Subtotal</dt>
              <dd className="font-semibold text-ink">{money(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mist">Delivery</dt>
              <dd className={cart.delivery === 0 ? "font-bold text-emerald-600" : "font-semibold text-ink"}>
                {cart.delivery === 0 ? "Free" : money(cart.delivery)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base">
              <dt className="font-bold text-ink">Total</dt>
              <dd className="font-display text-xl font-bold text-ink">{money(cart.total)}</dd>
            </div>
          </dl>
          <Button
            full
            size="lg"
            className="mt-6"
            loading={cart.busy}
            onClick={() => navigate(user ? "/checkout" : "/login?next=/checkout")}
          >
            Proceed to Checkout <ArrowRight className="size-4" aria-hidden />
          </Button>
          <div className="mt-4 flex items-center justify-between">
            <Link to="/shop" className="text-[13px] font-semibold text-primary-600 transition hover:text-primary-700">
              Continue shopping
            </Link>
            <button
              type="button"
              onClick={async () => {
                await cart.clear();
                toast.info("Cart cleared");
              }}
              className="text-[13px] font-semibold text-mist transition hover:text-danger"
            >
              Clear cart
            </button>
          </div>
          <p className="mt-5 rounded-xl bg-paper px-3 py-2.5 text-xs leading-relaxed text-mist">
            Prices are verified against the seller's catalog at checkout. Cash on delivery — pay when your furniture arrives.
          </p>
        </aside>
      </div>
    </div>
  );
}
