import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ShoppingBag, MapPin, Truck, ShieldCheck, RotateCcw, Store, Check } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { Badge, Button, Price, QtyStepper, Spinner, Stars } from "../components/common/ui.jsx";
import { DetailsSkeleton, EmptyState } from "../components/common/States.jsx";
import ProductGrid from "../components/products/ProductGrid.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import FavoriteButton from "../components/common/FavoriteButton.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { productService } from "../services/productService.js";
import { cn } from "../utils/format.js";

export default function ProductDetails() {
  const { slug } = useParams();
  const cart = useCart();
  const toast = useToast();
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  const { data: product, isPending, isError, error } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => productService.getProduct(slug),
  });

  useEffect(() => {
    setImgIdx(0);
    setQty(1);
  }, [slug]);

  usePageMeta(product?.name, product?.description);

  const related = useQuery({
    queryKey: ["products", { category: product?.category?.slug, exclude: product?.id, limit: 4, sort: "rating" }],
    queryFn: () => productService.getProducts({ category: product.category.slug, exclude: product.id, limit: 4, sort: "rating" }),
    enabled: Boolean(product?.category?.slug),
  });

  const images = useMemo(() => (product?.images?.length ? product.images : [product?.category?.image].filter(Boolean)), [product]);

  if (isPending)
    return (
      <div className="wrap py-10">
        <DetailsSkeleton />
      </div>
    );

  if (isError || !product)
    return (
      <div className="wrap py-10">
        <EmptyState
          title="Product not found"
          body={error?.status === 404 ? "This piece may have sold out or been removed by its seller." : error?.message}
          action={<Link to="/shop" className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-700">Back to shop</Link>}
        />
      </div>
    );

  const out = product.stock <= 0;

  const handleAdd = async () => {
    setAdding(true);
    try {
      await cart.addItem(product, qty);
      toast.success(`${qty} × ${product.name} added to your cart`, "Cart");
    } catch (err) {
      toast.error(err.message || "Could not add to cart", "Cart");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="wrap py-8">
      {/* breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-[13px] font-medium text-mist">
        <Link to="/" className="transition hover:text-ink">Home</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link to="/shop" className="transition hover:text-ink">Shop</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link to={`/shop?category=${product.category?.slug}`} className="transition hover:text-ink">{product.category?.name}</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        {/* gallery */}
        <div>
          <div className="relative overflow-hidden rounded-[20px] border border-line bg-slate-100">
            <SmartImage
              key={imgIdx}
              srcs={[images[imgIdx], ...images]}
              alt={`${product.name} — photo ${imgIdx + 1}`}
              eager
              className={cn("anim-fade-up aspect-[4/3] w-full object-cover", out && "opacity-60 saturate-50")}
            />
            <div className="absolute left-4 top-4 flex flex-col items-start gap-2">
              {product.discount > 0 && <Badge tone="amber" className="px-3 py-1 text-[13px]">Save {product.discount}%</Badge>}
              {out && <Badge tone="gray" className="bg-white/90 px-3 py-1">Out of stock</Badge>}
              {product.featured && !out && <Badge tone="navy" className="px-3 py-1">Featured</Badge>}
            </div>
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setImgIdx(i)}
                  aria-label={`View photo ${i + 1}`}
                  aria-pressed={i === imgIdx}
                  className={cn(
                    "size-20 overflow-hidden rounded-xl border-2 transition",
                    i === imgIdx ? "border-primary-600" : "border-transparent opacity-70 hover:opacity-100"
                  )}
                >
                  <SmartImage srcs={[img]} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* info */}
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600">{product.category?.name}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">{product.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <Stars value={product.rating} starClass="size-4" />
            <span className="text-sm font-bold">{Number(product.rating).toFixed(1)}</span>
            <span className="text-sm text-mist">· sold by</span>
            <Link to={`/shop?seller=${product.seller?.id}`} className="inline-flex items-center gap-1 text-sm font-bold text-primary-600 transition hover:text-primary-700">
              <Store className="size-4" aria-hidden /> {product.seller?.storeName}
            </Link>
          </div>

          <div className="mt-5 flex items-end gap-3">
            <Price price={product.price} oldPrice={product.oldPrice} size="lg" />
            {product.discount > 0 && <Badge tone="amber">−{product.discount}%</Badge>}
          </div>

          <p className={cn("mt-2 text-sm font-semibold", out ? "text-danger" : product.stock <= 5 ? "text-accent-600" : "text-emerald-600")}>
            {out ? "Currently out of stock" : product.stock <= 5 ? `Hurry — only ${product.stock} left in stock` : `In stock · ${product.stock} available`}
          </p>

          <p className="mt-5 max-w-xl leading-relaxed text-mist">{product.description}</p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <QtyStepper value={qty} onChange={(v) => setQty(Math.max(1, Math.min(v, Math.max(product.stock, 1))))} max={Math.max(product.stock, 1)} />
            <Button size="lg" className="min-w-[190px]" onClick={handleAdd} disabled={out} loading={adding}>
              {!adding && (out ? "Out of stock" : <><ShoppingBag className="size-4.5" aria-hidden /> Add to Cart</>)}
            </Button>
            <FavoriteButton product={product} solidBg={false} className="size-12" />
          </div>

          <div className="mt-4 flex items-center gap-2 text-[13px] text-mist">
            <MapPin className="size-4 text-primary-600" aria-hidden />
            Ships from <span className="font-semibold text-ink">{product.location || "the seller's studio"}</span>
          </div>

          <div className="mt-8 grid gap-3 rounded-2xl border border-line bg-white p-5 text-sm sm:grid-cols-3">
            {[
              { icon: Truck, t: "Free delivery", s: "Orders over $499" },
              { icon: RotateCcw, t: "30-day returns", s: "Easy & free" },
              { icon: ShieldCheck, t: "2-year warranty", s: "Included" },
            ].map(({ icon: Icon, t, s }) => (
              <div key={t} className="flex items-center gap-2.5">
                <Icon className="size-5 shrink-0 text-primary-600" aria-hidden />
                <span>
                  <span className="block font-bold text-ink">{t}</span>
                  <span className="block text-xs text-mist">{s}</span>
                </span>
              </div>
            ))}
          </div>

          <dl className="mt-6 divide-y divide-line rounded-2xl border border-line bg-white text-sm">
            {[
              ["Seller", product.seller?.storeName],
              ["Ships from", product.location],
              ["Category", product.category?.name],
              ["Availability", out ? "Out of stock" : `${product.stock} in stock`],
              ["SKU", product.slug.toUpperCase().slice(0, 24)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-5 py-3">
                <dt className="font-medium text-mist">{k}</dt>
                <dd className="text-right font-semibold text-ink">{v || "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* related */}
      <section className="mt-20">
        <h2 className="mb-6 font-display text-2xl font-semibold text-ink md:text-3xl">More from {product.category?.name}</h2>
        <ProductGrid
          products={related.data?.products || []}
          loading={related.isPending}
          gridClassName="grid-cols-2 lg:grid-cols-4"
          skeletonCount={4}
          emptyTitle="Nothing else here yet"
          emptyBody="This category is small — check the full catalog."
        />
      </section>
    </div>
  );
}
