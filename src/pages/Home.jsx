import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, Truck, ShieldCheck, RotateCcw, Banknote, ArrowUpRight } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { ArrowLink, Badge, Price, Reveal, SectionHead, Stars } from "../components/common/ui.jsx";
import ProductGrid from "../components/products/ProductGrid.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import { categoryService, sellerDirectoryService } from "../services/categoryService.js";
import { productService } from "../services/productService.js";
import { HERO_IMAGE, OFFICE_IMAGE } from "../utils/images.js";
import { cn, money } from "../utils/format.js";

function useHomeData() {
  const categories = useQuery({ queryKey: ["categories"], queryFn: categoryService.getCategories, staleTime: 5 * 60_000 });
  const sellers = useQuery({ queryKey: ["sellersDirectory"], queryFn: sellerDirectoryService.getSellers, staleTime: 5 * 60_000 });
  const featured = useQuery({
    queryKey: ["products", { featured: "true", sort: "featured", limit: 8 }],
    queryFn: () => productService.getProducts({ featured: "true", sort: "featured", limit: 8 }),
  });
  const meta = useQuery({
    queryKey: ["products", { limit: 1 }],
    queryFn: () => productService.getProducts({ limit: 1 }),
  });
  return { categories, sellers, featured, meta };
}

export default function Home() {
  usePageMeta(
    "Modern Furniture Marketplace",
    "Discover modern furniture from trusted sellers and create a home you truly love."
  );
  const { categories, sellers, featured, meta } = useHomeData();
  const featuredProducts = featured.data?.products || [];
  const totalProducts = meta.data?.pagination?.total ?? null;
  const avgRating = featuredProducts.length
    ? (featuredProducts.reduce((s, p) => s + Number(p.rating), 0) / featuredProducts.length).toFixed(1)
    : null;
  const heroProduct = featuredProducts[0];

  const marqueeItems = [
    ...(sellers.data || []).map((s) => s.storeName),
    "Free delivery over $499",
    "Cash on delivery",
    "30-day returns",
    "2-year warranty",
  ];

  return (
    <>
      {/* ================= HERO ================= */}
      <section className="paper-tint relative overflow-hidden">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
        <div className="wrap relative grid items-center gap-12 py-14 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-6">
            <div className="anim-fade-up">
              <Badge tone="amber" className="mb-6 px-3 py-1 text-[12px]">
                <Sparkles className="size-3.5" aria-hidden /> The 2026 Home Edit is here
              </Badge>
            </div>
            <h1 className="anim-fade-up font-display text-[44px] font-semibold leading-[1.04] tracking-tight text-ink sm:text-6xl xl:text-[72px]" style={{ animationDelay: "80ms" }}>
              Make Your Space
              <br />
              Feel Like{" "}
              <em className="relative whitespace-nowrap italic text-primary-600">
                Home.
                <svg viewBox="0 0 120 12" className="absolute -bottom-2 left-0 w-full text-accent-500" aria-hidden>
                  <path d="M3 9c30-6 84-6 114-2" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </em>
            </h1>
            <p className="anim-fade-up mt-6 max-w-md text-lg leading-relaxed text-mist" style={{ animationDelay: "160ms" }}>
              Discover modern furniture from trusted sellers and create a home you truly love.
            </p>
            <div className="anim-fade-up mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-7 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-primary-600/25 transition hover:bg-primary-700 active:scale-[0.98]"
              >
                Shop Furniture
                <ArrowUpRight className="size-4" aria-hidden />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-7 py-3.5 text-[15px] font-semibold text-ink transition hover:border-ink/25 hover:shadow-sm active:scale-[0.98]"
              >
                Explore Categories
              </a>
            </div>
            <dl className="anim-fade-up mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6" style={{ animationDelay: "320ms" }}>
              {[
                { k: totalProducts != null ? `${totalProducts}+` : "—", v: "curated pieces" },
                { k: sellers.data?.length ?? "5", v: "trusted sellers" },
                { k: avgRating ? `${avgRating} ★` : "—", v: "average rating" },
              ].map((s) => (
                <div key={s.v}>
                  <dt className="sr-only">{s.v}</dt>
                  <dd className="font-display text-2xl font-bold text-ink">{s.k}</dd>
                  <dd className="text-[13px] font-medium text-mist">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="anim-fade-up relative lg:col-span-6" style={{ animationDelay: "200ms" }}>
            <div className="absolute -right-5 -top-5 hidden h-full w-full rounded-[28px] bg-accent-100 sm:block" aria-hidden />
            <div className="relative overflow-hidden rounded-[24px] shadow-lift">
              <img src={HERO_IMAGE} alt="A sunlit living room with a cream boucle sofa and navy armchair" className="hero-img aspect-[5/4] w-full object-cover" />
            </div>
            <div className="absolute -top-4 right-4 hidden items-center gap-2 rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-white shadow-pop md:flex">
              <Truck className="size-4 text-accent-400" aria-hidden /> Free delivery over $499
            </div>
            {heroProduct && (
              <Link
                to={`/products/${heroProduct.slug}`}
                className="anim-float absolute -bottom-6 left-4 flex w-64 items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-lift transition hover:-translate-y-0.5 sm:left-8"
              >
                <SmartImage srcs={[heroProduct.images?.[0]]} alt={heroProduct.name} className="size-14 shrink-0 rounded-xl object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-bold text-ink">{heroProduct.name}</span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <Stars value={heroProduct.rating} starClass="size-3" />
                    <Price price={heroProduct.price} />
                  </span>
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ================= MARQUEE ================= */}
      {marqueeItems.length > 1 && (
        <section className="marquee border-y border-line bg-white py-3.5" aria-hidden>
          <div className="marquee-track items-center gap-8">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center gap-8">
                {marqueeItems.map((item, i) => (
                  <span key={`${dup}-${i}`} className="flex items-center gap-8 whitespace-nowrap text-[13px] font-bold uppercase tracking-[0.14em] text-mist">
                    {item}
                    <svg viewBox="0 0 8 8" className="size-2 text-accent-500"><circle cx="4" cy="4" r="4" fill="currentColor" /></svg>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================= CATEGORIES ================= */}
      <section id="categories" className="wrap scroll-mt-28 py-16 lg:py-20">
        <Reveal>
          <SectionHead
            eyebrow="Browse by room"
            title="Shop the whole home"
            action={<ArrowLink to="/shop">All products</ArrowLink>}
          />
        </Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {(categories.data || []).map((c, i) => (
            <Reveal key={c.id} delay={i * 70}>
              <Link
                to={`/shop?category=${c.slug}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl shadow-card transition-shadow duration-300 hover:shadow-lift"
              >
                <img src={c.image} alt={`${c.name} furniture`} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
                <span className="absolute inset-0 bg-gradient-to-t from-navy-900/80 via-navy-900/10 to-transparent" aria-hidden />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                  <span>
                    <span className="block font-display text-lg font-semibold leading-tight text-white">{c.name}</span>
                    <span className="mt-0.5 block text-xs font-medium text-white/70">{c.productCount} pieces</span>
                  </span>
                  <span className="grid size-8 translate-y-1 place-items-center rounded-full bg-white/90 text-navy-900 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    <ArrowUpRight className="size-4" aria-hidden />
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
          {categories.isPending &&
            Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton aspect-[4/5] rounded-2xl" />)}
        </div>
      </section>

      {/* ================= FEATURED ================= */}
      <section className="bg-white py-16 lg:py-20">
        <div className="wrap">
          <Reveal>
            <SectionHead
              eyebrow="Hand-picked by our sellers"
              title="Featured pieces"
              action={<ArrowLink to="/shop?featured=true">View all</ArrowLink>}
            />
          </Reveal>
          <Reveal delay={100}>
            <ProductGrid
              products={featuredProducts}
              loading={featured.isPending}
              error={featured.error}
              onRetry={() => featured.refetch()}
              gridClassName="grid-cols-2 lg:grid-cols-4"
              skeletonCount={4}
            />
          </Reveal>
        </div>
      </section>

      {/* ================= PROMO SPLIT ================= */}
      <section className="wrap py-16 lg:py-20">
        <Reveal>
          <div className="group grid overflow-hidden rounded-[28px] bg-navy-900 shadow-lift lg:grid-cols-2">
            <div className="flex flex-col justify-center p-10 lg:p-14">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-400">The Office Edit</p>
              <h2 className="mt-4 font-display text-4xl font-semibold leading-tight text-white lg:text-5xl">
                Desks worth
                <br />
                sitting down to.
              </h2>
              <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/60">
                Sit-stand desks, ergonomic chairs and quiet acoustic panels — everything a focused
                workday needs, from {money(149)} to {money(949)}.
              </p>
              <Link
                to="/shop?category=office"
                className="mt-8 inline-flex w-fit items-center gap-2 rounded-xl bg-accent px-6 py-3 text-[15px] font-bold text-navy-900 transition hover:bg-accent-400 active:scale-[0.98]"
              >
                Shop office <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="relative min-h-[280px] lg:min-h-full">
              <img
                src={OFFICE_IMAGE}
                alt="A walnut home office desk with a task chair and brass lamp"
                loading="lazy"
                className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
            </div>
          </div>
        </Reveal>
      </section>

      {/* ================= VALUES ================= */}
      <section className="wrap pb-4">
        <Reveal>
          <div className="flex flex-col justify-between gap-8 rounded-[24px] border border-line bg-white px-8 py-8 sm:flex-row sm:flex-wrap sm:items-center sm:px-10">
            {[
              { icon: Truck, t: "Free delivery", s: "On all orders over $499" },
              { icon: ShieldCheck, t: "2-year warranty", s: "On every single order" },
              { icon: RotateCcw, t: "30-day returns", s: "No questions asked" },
              { icon: Banknote, t: "Cash on delivery", s: "Pay when it arrives" },
            ].map(({ icon: Icon, t, s }) => (
              <div key={t} className="flex items-center gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-100 text-accent-600">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-bold text-ink">{t}</span>
                  <span className="block text-[13px] text-mist">{s}</span>
                </span>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="wrap py-16 lg:py-20">
        <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
          <Reveal>
            <figure className="flex h-full flex-col justify-between rounded-[24px] border border-line bg-white p-9 lg:p-11">
              <blockquote className="font-display text-2xl font-medium leading-snug text-ink md:text-[28px]">
                “We furnished our first apartment entirely on HomeSpace — three different sellers,
                one checkout, everything delivered within a week.”
              </blockquote>
              <figcaption className="mt-7 flex items-center gap-3">
                <Stars value={5} starClass="size-4" />
                <span className="text-sm font-semibold text-ink">Amelia & Josh R.</span>
                <span className="text-sm text-mist">· Brooklyn, NY</span>
              </figcaption>
            </figure>
          </Reveal>
          <Reveal delay={120}>
            <figure className="flex h-full flex-col justify-between rounded-[24px] bg-navy-900 p-9">
              <blockquote className="font-display text-xl font-medium leading-snug text-white">
                “The seller dashboard pays for itself. I list a piece in the morning and it ships by
                Friday.”
              </blockquote>
              <figcaption className="mt-7 text-sm font-semibold text-accent-400">
                Daniel Reyes <span className="font-normal text-white/50">· Oak & Ember</span>
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>
    </>
  );
}
