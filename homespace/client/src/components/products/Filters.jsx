import React from "react";
import { Star, X } from "lucide-react";
import { cn } from "../../utils/format.js";

const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "4.5", label: "4.5 & up" },
  { value: "4", label: "4.0 & up" },
  { value: "3.5", label: "3.5 & up" },
];

function Section({ title, children }) {
  return (
    <fieldset className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <legend className="mb-3 text-[13px] font-bold uppercase tracking-[0.12em] text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

export default function Filters({ filters, onChange, onClear, categories = [], sellers = [], activeCount = 0 }) {
  const { category, minPrice, maxPrice, rating, seller, featured } = filters;

  return (
    <div className="space-y-5 rounded-2xl border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-ink">Filters</h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-primary-600 transition hover:bg-primary-50"
          >
            <X className="size-3.5" aria-hidden /> Clear all ({activeCount})
          </button>
        )}
      </div>

      <Section title="Category">
        <div className="space-y-1">
          {[{ slug: "", name: "All categories", productCount: null }, ...categories].map((c) => {
            const active = (category || "") === c.slug;
            return (
              <button
                key={c.slug || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ category: c.slug || "", page: 1 })}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition",
                  active ? "bg-navy-900 text-white shadow-sm" : "text-ink hover:bg-paper"
                )}
              >
                <span>{c.name}</span>
                {c.productCount != null && (
                  <span className={cn("text-xs font-semibold", active ? "text-white/60" : "text-mist")}>{c.productCount}</span>
                )}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Price">
        <div className="flex items-center gap-2">
          <label className="flex-1">
            <span className="sr-only">Minimum price</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => onChange({ minPrice: e.target.value, page: 1 })}
              className="field-input px-3 py-2 text-sm"
            />
          </label>
          <span className="text-mist" aria-hidden>—</span>
          <label className="flex-1">
            <span className="sr-only">Maximum price</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => onChange({ maxPrice: e.target.value, page: 1 })}
              className="field-input px-3 py-2 text-sm"
            />
          </label>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            ["", "Any"],
            ["0-500", "Under $500"],
            ["500-1000", "$500–1k"],
            ["1000-", "$1k+"],
          ].map(([v, label]) => {
            const [min, max] = v.split("-");
            const active = (minPrice || "") === min && (maxPrice || "") === max;
            return (
              <button
                key={label}
                type="button"
                onClick={() => onChange({ minPrice: min, maxPrice: max, page: 1 })}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-semibold transition",
                  active ? "border-primary-600 bg-primary-50 text-primary-700" : "border-line text-mist hover:border-ink/25 hover:text-ink"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Rating">
        <div className="space-y-1">
          {RATING_OPTIONS.map((opt) => {
            const active = (rating || "") === opt.value;
            return (
              <button
                key={opt.value || "any"}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ rating: opt.value, page: 1 })}
                className={cn(
                  "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition",
                  active ? "bg-navy-900 text-white" : "text-ink hover:bg-paper"
                )}
              >
                <Star className={cn("size-4", opt.value ? "fill-accent-500 text-accent-500" : "text-mist")} aria-hidden />
                {opt.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Seller">
        <label className="sr-only" htmlFor="filter-seller">Filter by seller</label>
        <select
          id="filter-seller"
          value={seller || ""}
          onChange={(e) => onChange({ seller: e.target.value, page: 1 })}
          className="field-input py-2 text-sm"
        >
          <option value="">All sellers</option>
          {sellers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.storeName}
            </option>
          ))}
        </select>
      </Section>

      <Section title="More">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
          <input
            type="checkbox"
            checked={featured === "true"}
            onChange={(e) => onChange({ featured: e.target.checked ? "true" : "", page: 1 })}
            className="size-4 accent-[#2563eb]"
          />
          Featured pieces only
        </label>
      </Section>
    </div>
  );
}
