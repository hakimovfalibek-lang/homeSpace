import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Minus, Plus, Loader2, ArrowRight } from "lucide-react";
import { cn, clamp } from "../../utils/format.js";

function formatMoney(v) {
  const num = Number(v) || 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
  }).format(num);
}

/* ---------------- Spinner ---------------- */
export function Spinner({ className = "size-5" }) {
  return <Loader2 aria-hidden className={cn(className, "animate-spin")} />;
}

/* ---------------- Button ---------------- */
const VARIANTS = {
  primary: "bg-primary-600 text-white hover:bg-primary-700 shadow-sm shadow-primary-600/20",
  dark: "bg-navy-900 text-white hover:bg-navy-700",
  accent: "bg-accent text-navy-900 hover:bg-accent-400",
  outline: "border border-line bg-white text-ink hover:border-ink/25 hover:shadow-sm",
  ghost: "text-ink hover:bg-ink/5",
  danger: "bg-danger text-white hover:bg-red-700",
  dangerGhost: "text-danger hover:bg-red-50",
};
const SIZES = {
  sm: "px-3 py-1.5 text-[13px] rounded-lg gap-1.5",
  md: "px-4 py-2.5 text-sm rounded-xl gap-2",
  lg: "px-6 py-3 text-[15px] rounded-xl gap-2",
};

export function Button({ variant = "primary", size = "md", loading = false, full = false, className, children, disabled, ...rest }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        VARIANTS[variant],
        SIZES[size],
        full && "w-full",
        className
      )}
      {...rest}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

/* ---------------- Badges & pills ---------------- */
const TONES = {
  gray: "bg-ink/5 text-mist",
  amber: "bg-accent-100 text-accent-600",
  blue: "bg-primary-50 text-primary-700",
  green: "bg-emerald-50 text-emerald-700",
  red: "bg-red-50 text-red-700",
  indigo: "bg-indigo-50 text-indigo-700",
  navy: "bg-navy-900 text-white",
};

export function Badge({ tone = "gray", className, children }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone], className)}>
      {children}
    </span>
  );
}

export function StatusPill({ status }) {
  const meta = {
    PENDING: { label: "Pending", tone: "amber" },
    CONFIRMED: { label: "Confirmed", tone: "blue" },
    SHIPPED: { label: "Shipped", tone: "indigo" },
    DELIVERED: { label: "Delivered", tone: "green" },
    CANCELLED: { label: "Cancelled", tone: "red" },
  }[status] || { label: status, tone: "gray" };
  return (
    <Badge tone={meta.tone}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {meta.label}
    </Badge>
  );
}

export function PaymentPill({ status }) {
  const meta = {
    PENDING: { label: "Payment pending", tone: "amber" },
    PAID: { label: "Paid", tone: "green" },
    FAILED: { label: "Payment failed", tone: "red" },
  }[status] || { label: status, tone: "gray" };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

/* ---------------- Stars ---------------- */
export function Stars({ value = 0, className, starClass = "size-3.5" }) {
  const pct = clamp((value / 5) * 100, 0, 100);
  const Row = ({ cls }) => (
    <span className={cn("flex", cls)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} aria-hidden className={cn(starClass, "shrink-0 fill-current")} />
      ))}
    </span>
  );
  return (
    <span className={cn("relative inline-block leading-none", className)} role="img" aria-label={`Rated ${value} out of 5`}>
      <Row cls="text-slate-200" />
      <span className="absolute inset-0 overflow-hidden" style={{ width: `${pct}%` }}>
        <Row cls="text-accent-500" />
      </span>
    </span>
  );
}

/* ---------------- Price ---------------- */
export function Price({ price, oldPrice, size = "md", className }) {
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-bold tracking-tight text-ink", size === "lg" ? "text-2xl" : "text-[15px]")}>{formatMoney(price)}</span>
      {oldPrice && oldPrice > price && (
        <span className={cn("text-mist line-through", size === "lg" ? "text-base" : "text-xs")}>{formatMoney(oldPrice)}</span>
      )}
    </span>
  );
}

/* ---------------- Quantity stepper ---------------- */
export function QtyStepper({ value, onChange, min = 1, max = 99, compact = false }) {
  const btn = cn(
    "grid place-items-center rounded-lg text-ink transition hover:bg-ink/5 disabled:opacity-30 disabled:pointer-events-none",
    compact ? "size-7" : "size-9"
  );
  return (
    <div className={cn("inline-flex items-center rounded-xl border border-line bg-white", compact ? "gap-0.5 p-0.5" : "gap-1 p-1")} aria-label="Quantity">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className={cn("text-center font-semibold tabular-nums", compact ? "w-6 text-sm" : "w-8")}>{value}</span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

/* ---------------- Section heading ---------------- */
export function SectionHead({ eyebrow, title, action, className }) {
  return (
    <div className={cn("mb-8 flex flex-wrap items-end justify-between gap-4", className)}>
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-primary-600">{eyebrow}</p>}
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink md:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* ---------------- Link with arrow ---------------- */
export function ArrowLink({ to, children, className }) {
  return (
    <Link
      to={to}
      className={cn("group inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 transition hover:text-primary-700", className)}
    >
      {children}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/* ---------------- Reveal on scroll ---------------- */
export function Reveal({ children, delay = 0, className }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -36px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={cn("reveal", inView && "reveal-in", className)}>
      {children}
    </div>
  );
}

/* ---------------- Avatar ---------------- */
export function Avatar({ name = "", className }) {
  const init = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-navy-900 text-xs font-bold text-accent-400", className)}>
      {init || "HS"}
    </span>
  );
}
