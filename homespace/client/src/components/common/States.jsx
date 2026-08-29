import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "../../utils/format.js";
import { Button, Spinner } from "./ui.jsx";

export function PageLoader({ label = "Loading…" }) {
  return (
    <div className="flex min-h-[52vh] flex-col items-center justify-center gap-3 text-mist">
      <Spinner className="size-7 text-primary-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, action, className }) {
  return (
    <div className={cn("anim-fade-up mx-auto flex max-w-md flex-col items-center py-16 text-center", className)}>
      {Icon && (
        <span className="mb-5 grid size-16 place-items-center rounded-2xl border border-line bg-white shadow-card">
          <Icon className="size-7 text-primary-600" aria-hidden />
        </span>
      )}
      <h3 className="font-display text-2xl font-semibold text-ink">{title}</h3>
      {body && <p className="mt-2 text-sm leading-relaxed text-mist">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = "Something went wrong.", onRetry, compact = false }) {
  return (
    <div className={cn("flex flex-col items-center text-center", compact ? "py-10" : "py-20")}>
      <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-red-50 text-danger">
        <AlertCircle className="size-6" aria-hidden />
      </span>
      <p className="max-w-sm text-sm font-medium text-ink">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="size-3.5" aria-hidden /> Try again
        </Button>
      )}
    </div>
  );
}

/* ---------------- Skeletons ---------------- */
export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="skeleton aspect-[4/5]" />
      <div className="space-y-2.5 p-4">
        <div className="skeleton h-3 w-1/3 rounded" />
        <div className="skeleton h-4 w-4/5 rounded" />
        <div className="skeleton h-3 w-1/2 rounded" />
        <div className="flex justify-between pt-1">
          <div className="skeleton h-5 w-16 rounded" />
          <div className="skeleton h-8 w-20 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function DetailsSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="skeleton aspect-[4/3] rounded-2xl" />
        <div className="flex gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton size-20 rounded-xl" />
          ))}
        </div>
      </div>
      <div className="space-y-4 pt-2">
        <div className="skeleton h-3 w-24 rounded" />
        <div className="skeleton h-9 w-3/4 rounded" />
        <div className="skeleton h-4 w-32 rounded" />
        <div className="skeleton h-7 w-40 rounded" />
        <div className="skeleton h-24 w-full rounded-xl" />
        <div className="skeleton h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <div className="skeleton mb-3 size-9 rounded-xl" />
      <div className="skeleton h-6 w-20 rounded" />
      <div className="skeleton mt-2 h-3 w-28 rounded" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2 p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}
