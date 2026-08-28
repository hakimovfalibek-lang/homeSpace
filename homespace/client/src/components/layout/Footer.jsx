import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Send } from "lucide-react";
import { Logo } from "./Header.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { ConfirmDialog } from "../common/Modal.jsx";
import { categoryService } from "../../services/categoryService.js";
import { IS_DEMO, resetDemoData } from "../../services/http.js";
import { isValidEmail } from "../../utils/format.js";

export default function Footer() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: categoryService.getCategories, staleTime: 5 * 60_000 });

  const subscribe = (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      toast.error("Please enter a valid email address", "Newsletter");
      return;
    }
    toast.success("You're on the list — welcome to HomeSpace", "Newsletter");
    setEmail("");
  };

  return (
    <footer className="mt-20 bg-navy-900 text-white">
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
            A marketplace of trusted independent furniture sellers — sofas, beds, desks and the
            pieces that make a house feel like yours.
          </p>
          <form onSubmit={subscribe} className="mt-6 flex max-w-sm gap-2" aria-label="Newsletter">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              aria-label="Email address for newsletter"
              className="w-full rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-accent-400 focus:outline-none"
            />
            <button type="submit" aria-label="Subscribe" className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-navy-900 transition hover:bg-accent-400">
              <Send className="size-4" aria-hidden />
            </button>
          </form>
        </div>

        <nav aria-label="Shop">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">Shop</p>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/shop" className="text-white/70 transition hover:text-white">All furniture</Link></li>
            <li><Link to="/shop?featured=true" className="text-white/70 transition hover:text-white">Featured pieces</Link></li>
            <li><Link to="/shop?sort=newest" className="text-white/70 transition hover:text-white">New arrivals</Link></li>
            {categories.slice(0, 4).map((c) => (
              <li key={c.id}>
                <Link to={`/shop?category=${c.slug}`} className="text-white/70 transition hover:text-white">{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Account">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">Account</p>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/login" className="text-white/70 transition hover:text-white">Sign in</Link></li>
            <li><Link to="/register" className="text-white/70 transition hover:text-white">Create account</Link></li>
            <li><Link to="/orders" className="text-white/70 transition hover:text-white">My orders</Link></li>
            <li><Link to="/favorites" className="text-white/70 transition hover:text-white">Wishlist</Link></li>
            <li><Link to="/seller" className="text-white/70 transition hover:text-white">Sell on HomeSpace</Link></li>
          </ul>
        </nav>

        <div>
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/40">
            {IS_DEMO ? "Demo environment" : "Platform"}
          </p>
          {IS_DEMO ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-white/65">
              <p>
                This preview runs on an <strong className="text-white">in-browser API</strong> that mirrors the real
                Express + Prisma backend — accounts, carts and orders persist in your browser.
              </p>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-3 inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-[13px] font-semibold text-white transition hover:bg-white/10"
              >
                <RefreshCw className="size-3.5" aria-hidden /> Reset demo data
              </button>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-white/60">
              React · Express · Prisma · PostgreSQL. Deployed on Vercel + Render + Neon.
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="wrap flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/45 sm:flex-row">
          <p>© 2026 HomeSpace Inc. All rights reserved.</p>
          <div className="flex items-center gap-2" aria-label="Accepted payment methods">
            <span>Cash on delivery</span>
            <span aria-hidden>·</span>
            <span className="inline-flex gap-1.5">
              {["VISA", "MC", "AMEX"].map((m) => (
                <span key={m} className="rounded-md border border-white/15 px-2 py-0.5 font-bold tracking-wide text-white/60">{m}</span>
              ))}
            </span>
            <span className="hidden sm:inline" aria-hidden>·</span>
            <span className="hidden sm:inline">Card payments coming soon</span>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset demo data?"
        message="This wipes all locally stored demo data (accounts you created, carts, orders, product edits) and restores the original seed catalog."
        confirmLabel="Reset data"
        onConfirm={() => {
          resetDemoData();
          window.location.href = "/";
        }}
      />
    </footer>
  );
}
