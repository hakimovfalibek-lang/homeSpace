import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { SlidersHorizontal, X } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { Button } from "../components/common/ui.jsx";
import ProductGrid from "../components/products/ProductGrid.jsx";
import Filters from "../components/products/Filters.jsx";
import Pagination from "../components/common/Pagination.jsx";
import { productService } from "../services/productService.js";
import { categoryService, sellerDirectoryService } from "../services/categoryService.js";

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top rated" },
  { value: "oldest", label: "Oldest" },
];

const DEFAULTS = { search: "", category: "", minPrice: "", maxPrice: "", rating: "", seller: "", featured: "", sort: "featured", page: "1" };

export default function Products() {
  usePageMeta("Shop Furniture", "Browse the full HomeSpace catalog — filter by room, price, rating and seller.");
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const filters = useMemo(() => {
    const f = {};
    for (const k of Object.keys(DEFAULTS)) f[k] = searchParams.get(k) || DEFAULTS[k];
    f.limit = 12;
    return f;
  }, [searchParams]);

  const [searchInput, setSearchInput] = useState(filters.search);
  useEffect(() => setSearchInput(filters.search), [filters.search]);

  const update = (patch) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      const isDefault = String(v) === DEFAULTS[k] || v === "" || v === null || v === undefined;
      if (isDefault) next.delete(k);
      else next.set(k, String(v));
    }
    setSearchParams(next, { replace: true });
  };

  // Debounced search box → URL
  useEffect(() => {
    if (searchInput === filters.search) return;
    const t = setTimeout(() => update({ search: searchInput, page: 1 }), 380);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: categoryService.getCategories, staleTime: 5 * 60_000 });
  const { data: sellers = [] } = useQuery({ queryKey: ["sellersDirectory"], queryFn: sellerDirectoryService.getSellers, staleTime: 5 * 60_000 });

  const productsQuery = useQuery({
    queryKey: ["products", filters],
    queryFn: () => productService.getProducts(filters),
    placeholderData: keepPreviousData,
  });

  const { data, isPending, isError, error, refetch, isFetching } = productsQuery;
  const activeCount = ["category", "minPrice", "maxPrice", "rating", "seller", "featured"].filter((k) => filters[k] && filters[k] !== DEFAULTS[k]).length;

  const filtersPanel = (
    <Filters
      filters={filters}
      onChange={update}
      onClear={() => update({ category: "", minPrice: "", maxPrice: "", rating: "", seller: "", featured: "" })}
      categories={categories}
      sellers={sellers}
      activeCount={activeCount}
    />
  );

  return (
    <div className="wrap py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-600">The catalog</p>
          <h1 className="mt-1.5 font-display text-4xl font-semibold tracking-tight text-ink">
            {filters.category
              ? categories.find((c) => c.slug === filters.category)?.name || "Shop"
              : "Shop furniture"}
          </h1>
          <p className="mt-1.5 text-sm text-mist" aria-live="polite">
            {isPending ? "Loading…" : `${data?.pagination?.total ?? 0} pieces`}
            {filters.search && <> for “<span className="font-semibold text-ink">{filters.search}</span>”</>}
            {filters.seller && <> from <span className="font-semibold text-ink">{sellers.find((s) => s.id === filters.seller)?.storeName}</span></>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="md" className="lg:hidden" onClick={() => setDrawerOpen(true)}>
            <SlidersHorizontal className="size-4" aria-hidden />
            Filters{activeCount > 0 && ` (${activeCount})`}
          </Button>
          <label className="sr-only" htmlFor="sort">Sort products</label>
          <select id="sort" value={filters.sort} onChange={(e) => update({ sort: e.target.value, page: 1 })} className="field-input w-48 py-2.5 text-sm font-medium">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[270px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-[132px] space-y-4">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, description, seller…"
              aria-label="Search products"
              className="field-input"
            />
            {filtersPanel}
          </div>
        </aside>

        <div className={isFetching && !isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <ProductGrid
            products={data?.products || []}
            loading={isPending}
            error={isError ? error : null}
            onRetry={refetch}
            skeletonCount={9}
            gridClassName="grid-cols-2 md:grid-cols-2 xl:grid-cols-3"
            emptyTitle="No furniture found"
            emptyBody="Try a different search term or clear a few filters — the right piece is in here somewhere."
            emptyAction={
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setSearchParams(new URLSearchParams(), { replace: true });
                }}
              >
                <X className="size-4" aria-hidden /> Clear all filters
              </Button>
            }
          />
          <Pagination className="mt-10" pagination={data?.pagination} onChange={(page) => update({ page })} />
        </div>
      </div>

      {/* mobile filter drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" className="absolute inset-0 bg-navy-900/55 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />
          <div className="anim-fade-up absolute inset-y-0 left-0 flex w-[min(88vw,340px)] flex-col bg-paper shadow-lift">
            <div className="flex items-center justify-between border-b border-line bg-white p-4">
              <h2 className="font-display text-lg font-semibold">Filters</h2>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close filters" className="grid size-10 place-items-center rounded-xl transition hover:bg-ink/5">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 thin-scroll">{filtersPanel}</div>
            <div className="border-t border-line bg-white p-4">
              <Button full onClick={() => setDrawerOpen(false)}>
                Show {data?.pagination?.total ?? ""} results
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
