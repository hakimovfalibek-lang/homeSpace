import React, { useState } from "react";
import { Link, useNavigate, useSearchParams, Navigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, AlertCircle } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { TextInput } from "../components/forms/Field.jsx";
import { Button } from "../components/common/ui.jsx";
import { Logo } from "../components/layout/Header.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { IS_DEMO } from "../services/http.js";
import { isValidEmail } from "../utils/format.js";

const DEMO_ACCOUNTS = [
  { label: "Customer", email: "demo@homespace.com", password: "Demo@1234" },
  { label: "Seller", email: "nordic@homespace.com", password: "Seller@1234" },
  { label: "Admin", email: "admin@homespace.com", password: "Admin@1234" },
];

export default function Login() {
  usePageMeta("Sign in");
  const { user, loading, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={user.role === "SELLER" ? "/seller" : user.role === "ADMIN" ? "/admin" : next} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isValidEmail(form.email)) errs.email = "Enter a valid email address";
    if (form.password.length < 8) errs.password = "Password must be at least 8 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    setApiError("");
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.name.split(" ")[0]}!`, "Signed in");
      navigate(u.role === "SELLER" && next === "/" ? "/seller" : u.role === "ADMIN" && next === "/" ? "/admin" : next, { replace: true });
    } catch (err) {
      setApiError(err.message || "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-110px)] lg:grid-cols-2">
      {/* brand panel */}
      <aside className="relative hidden overflow-hidden bg-navy-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-[0.12] invert" aria-hidden />
        <Logo light />
        <blockquote className="relative max-w-md">
          <p className="font-display text-[34px] font-medium leading-snug text-white">
            “Good furniture is the difference between a place you live and a home you love.”
          </p>
          <footer className="mt-5 text-sm font-semibold text-accent-400">The HomeSpace promise</footer>
        </blockquote>
        <p className="relative text-[13px] text-white/40">Free delivery over $499 · 30-day returns · Cash on delivery</p>
      </aside>

      {/* form */}
      <div className="paper-tint flex items-center justify-center px-4 py-14">
        <div className="anim-fade-up w-full max-w-md">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">Welcome back</h1>
          <p className="mt-2 text-sm text-mist">
            New to HomeSpace?{" "}
            <Link to={`/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-primary-600 transition hover:text-primary-700">
              Create an account
            </Link>
          </p>

          {apiError && (
            <p role="alert" className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-danger">
              <AlertCircle className="size-4 shrink-0" aria-hidden /> {apiError}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <TextInput
              id="email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@email.com"
              value={form.email}
              error={errors.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <div className="relative">
              <TextInput
                id="password"
                label="Password"
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={form.password}
                error={errors.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-3 top-[38px] text-mist transition hover:text-ink"
              >
                {showPw ? <EyeOff className="size-4.5" aria-hidden /> : <Eye className="size-4.5" aria-hidden />}
              </button>
            </div>
            <Button type="submit" size="lg" full loading={submitting}>
              {!submitting && <LogIn className="size-4.5" aria-hidden />} Sign in
            </Button>
          </form>

          {IS_DEMO && (
            <div className="mt-6 rounded-2xl border border-dashed border-line bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-mist">Demo accounts</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => {
                      setForm({ email: a.email, password: a.password });
                      setErrors({});
                      setApiError("");
                    }}
                    className="rounded-full border border-line px-3.5 py-1.5 text-[13px] font-semibold text-ink transition hover:border-primary-600 hover:bg-primary-50 hover:text-primary-700"
                  >
                    {a.label} · {a.email}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-xs text-mist">Click to autofill, then hit “Sign in”.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
