import React from "react";
import { Link } from "react-router-dom";
import { Sofa, ShieldAlert } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";

export function NotFound() {
  usePageMeta("Page not found");
  return (
    <div className="wrap flex flex-col items-center py-24 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-navy-900 shadow-lift">
        <Sofa className="size-9 text-accent-400" aria-hidden />
      </span>
      <p className="mt-8 font-display text-7xl font-bold tracking-tight text-ink">404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-ink">This room doesn't exist</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-mist">
        The page you're looking for was moved, sold out, or never made it off the drawing board.
      </p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-navy-700">
          Back home
        </Link>
        <Link to="/shop" className="rounded-xl border border-line bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:border-ink/25">
          Browse furniture
        </Link>
      </div>
    </div>
  );
}

export function Forbidden() {
  usePageMeta("Access denied");
  return (
    <div className="wrap flex flex-col items-center py-24 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-red-50">
        <ShieldAlert className="size-9 text-danger" aria-hidden />
      </span>
      <p className="mt-8 font-display text-7xl font-bold tracking-tight text-ink">403</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-ink">You can't enter this room</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-mist">
        This area is reserved for {window.location.pathname.startsWith("/admin") ? "administrators" : "sellers"}.
        Sign in with the right account to continue.
      </p>
      <div className="mt-8 flex gap-3">
        <Link to="/" className="rounded-xl bg-navy-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-navy-700">
          Back home
        </Link>
        <Link to="/login" className="rounded-xl border border-line bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:border-ink/25">
          Switch account
        </Link>
      </div>
    </div>
  );
}
