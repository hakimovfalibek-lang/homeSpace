import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Heart, ShoppingBag, Menu, X, ChevronDown, User, Package, LayoutDashboard, LogOut, Store } from "lucide-react";
import { cn } from "../../utils/format.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useFavorites } from "../../context/FavoritesContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { Avatar, Badge } from "../common/ui.jsx";
import { categoryService } from "../../services/categoryService.js";
import { IS_DEMO } from "../../services/http.js";

export function Logo({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="HomeSpace — home">
      <span className="grid size-9 place-items-center rounded-xl bg-navy-900 shadow-sm">
        <svg viewBox="0 0 64 64" className="size-5" aria-hidden>
          <path d="M13 35v-7a4 4 0 0 1 8 0v3h22v-3a4 4 0 0 1 8 0v7v7h-3.5v5h-7v-5H23.5v5h-7v-5H13z" fill="#F59E0B" />
        </svg>
      </span>
      <span className={cn("font-display text-[22px] font-bold tracking-tight", light ? "text-white" : "text-ink")}>
        HomeSpace<span className="text-accent-500">.</span>
      </span>
    </Link>
  );
}

function SearchBox({ className, autoFocus, onDone }) {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`/shop${q.trim() ? `?search=${encodeURIComponent(q.trim())}` : ""}`);
        setQ("");
        onDone?.();
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" aria-hidden />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoFocus={autoFocus}
        placeholder="Search sofas, desks, sellers…"
        aria-label="Search products"
        className="field-input pl-9"
      />
    </form>
  );
}

function IconBtn({ to, label, count, children }) {
  return (
    <Link
      to={to}
      aria-label={label}
      className="relative grid size-10 place-items-center rounded-xl text-ink transition hover:bg-ink/5"
    >
      {children}
      {count > 0 && (
        <span
          key={count}
          className="anim-pop absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold leading-[18px] text-navy-900"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

export default function Header() {
  const { user, loading, logout, isSeller, isAdmin } = useAuth();
  const { favorites } = useFavorites();
  const { count } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: categoryService.getCategories, staleTime: 5 * 60_000 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => setMobileOpen(false), []);

  const navCls = ({ isActive }) =>
    cn(
      "rounded-lg px-3 py-2 text-sm font-semibold transition",
      isActive ? "bg-primary-50 text-primary-700" : "text-ink hover:bg-ink/5"
    );

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileOpen(false);
    await logout();
    toast.info("You have been signed out", "See you soon");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40">
      {/* announcement strip */}
      <div className="bg-navy-900 text-white">
        <div className="wrap flex h-9 items-center justify-between gap-4 text-[12.5px]">
          <p className="truncate font-medium text-white/80">
            Free delivery on orders over <span className="font-bold text-accent-400">$499</span> · Cash on delivery available
          </p>
          {IS_DEMO && (
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white/75 sm:inline-flex">
              <span className="size-1.5 animate-pulse rounded-full bg-accent-400" aria-hidden />
              Demo build — in-browser API
            </span>
          )}
        </div>
      </div>

      {/* main bar */}
      <div className={cn("border-b bg-white/85 backdrop-blur-md transition-shadow", scrolled ? "border-line shadow-card" : "border-transparent")}>
        <div className="wrap flex h-[68px] items-center gap-3">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-xl text-ink transition hover:bg-ink/5 lg:hidden"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" aria-hidden />
          </button>

          <Logo />

          <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Primary">
            <NavLink to="/" end className={navCls}>
              Home
            </NavLink>
            <NavLink to="/shop" className={navCls}>
              Shop
            </NavLink>
            <div className="group relative">
              <button
                type="button"
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-ink transition hover:bg-ink/5"
                aria-haspopup="true"
              >
                Categories
                <ChevronDown className="size-3.5 text-mist transition-transform group-hover:rotate-180" aria-hidden />
              </button>
              <div className="invisible absolute left-0 top-full w-[420px] translate-y-2 rounded-2xl border border-line bg-white p-3 opacity-0 shadow-lift transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <div className="grid grid-cols-2 gap-1.5">
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      to={`/shop?category=${c.slug}`}
                      className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-paper"
                    >
                      <img src={c.image} alt="" className="size-11 rounded-lg object-cover" loading="lazy" />
                      <span>
                        <span className="block text-sm font-semibold text-ink">{c.name}</span>
                        <span className="block text-xs text-mist">{c.productCount} pieces</span>
                      </span>
                    </Link>
                  ))}
                </div>
                <Link to="/shop" className="mt-2 block rounded-xl bg-paper px-3 py-2.5 text-center text-sm font-semibold text-primary-600 transition hover:bg-primary-50">
                  Browse all furniture
                </Link>
              </div>
            </div>
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <SearchBox className="hidden w-60 xl:block" />
            <IconBtn to="/favorites" label="Wishlist" count={user ? favorites.length : 0}>
              <Heart className="size-5" aria-hidden />
            </IconBtn>
            <IconBtn to="/cart" label="Cart" count={count}>
              <ShoppingBag className="size-5" aria-hidden />
            </IconBtn>

            {loading ? (
              <span className="mx-1 hidden h-9 w-24 animate-pulse rounded-xl bg-ink/5 sm:block" aria-hidden />
            ) : user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  className="flex items-center gap-2 rounded-xl p-1.5 pr-2.5 transition hover:bg-ink/5"
                >
                  <Avatar name={user.name} />
                  <span className="hidden text-sm font-semibold sm:block">{user.name.split(" ")[0]}</span>
                  <ChevronDown className={cn("hidden size-3.5 text-mist transition-transform sm:block", userMenuOpen && "rotate-180")} aria-hidden />
                </button>
                {userMenuOpen && (
                  <div role="menu" className="anim-fade-up absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-white py-1.5 shadow-lift">
                    <div className="border-b border-line px-4 pb-2.5 pt-1.5">
                      <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-mist">{user.email}</p>
                      <Badge tone={isAdmin ? "navy" : isSeller ? "amber" : "blue"} className="mt-1.5">
                        {user.role.toLowerCase()}
                      </Badge>
                    </div>
                    {[
                      { to: "/profile", icon: User, label: "Profile" },
                      { to: "/orders", icon: Package, label: "My orders" },
                      ...(isSeller ? [{ to: "/seller", icon: Store, label: "Seller dashboard" }] : []),
                      ...(isAdmin ? [{ to: "/admin", icon: LayoutDashboard, label: "Admin console" }] : []),
                    ].map(({ to, icon: Icon, label }) => (
                      <Link key={to} to={to} role="menuitem" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-paper">
                        <Icon className="size-4 text-mist" aria-hidden /> {label}
                      </Link>
                    ))}
                    <button type="button" role="menuitem" onClick={handleLogout} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-danger transition hover:bg-red-50">
                      <LogOut className="size-4" aria-hidden /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="ml-1 inline-flex items-center rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-navy-700">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-navy-900/55 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <div className="anim-fade-up absolute inset-y-0 left-0 flex w-[min(88vw,340px)] flex-col overflow-y-auto bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-line p-4">
              <Logo />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="grid size-10 place-items-center rounded-xl transition hover:bg-ink/5">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="p-4">
              <SearchBox onDone={() => setMobileOpen(false)} />
            </div>
            <nav className="flex flex-col px-3" aria-label="Mobile">
              {[
                { to: "/", label: "Home" },
                { to: "/shop", label: "Shop all" },
                { to: "/favorites", label: "Wishlist" },
                { to: "/cart", label: "Cart" },
                { to: "/orders", label: "My orders" },
              ].map((l) => (
                <NavLink key={l.to} to={l.to} end={l.to === "/"} onClick={() => setMobileOpen(false)} className="rounded-xl px-4 py-3 text-[15px] font-semibold text-ink transition hover:bg-paper">
                  {l.label}
                </NavLink>
              ))}
              <p className="mt-4 px-4 text-xs font-bold uppercase tracking-[0.18em] text-mist">Categories</p>
              {categories.map((c) => (
                <NavLink key={c.id} to={`/shop?category=${c.slug}`} onClick={() => setMobileOpen(false)} className="rounded-xl px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-paper">
                  {c.name}
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto border-t border-line p-4">
              {user ? (
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{user.name}</p>
                    <p className="truncate text-xs text-mist">{user.email}</p>
                  </div>
                  <button type="button" onClick={handleLogout} className="rounded-xl border border-line px-3 py-2 text-sm font-semibold text-danger transition hover:bg-red-50">
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-xl bg-navy-900 px-4 py-2.5 text-center text-sm font-semibold text-white">
                    Sign in
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="rounded-xl border border-line px-4 py-2.5 text-center text-sm font-semibold text-ink">
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
