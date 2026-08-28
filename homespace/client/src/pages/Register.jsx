import React, { useState } from "react";
import { Link, useNavigate, useSearchParams, Navigate } from "react-router-dom";
import { Eye, EyeOff, UserPlus, AlertCircle } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { TextInput } from "../components/forms/Field.jsx";
import { Button } from "../components/common/ui.jsx";
import { Logo } from "../components/layout/Header.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { isValidEmail } from "../utils/format.js";

export default function Register() {
  usePageMeta("Create account");
  const { user, loading, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/";

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={next} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Enter your full name";
    if (!isValidEmail(form.email)) errs.email = "Enter a valid email address";
    if (form.password.length < 8) errs.password = "Use at least 8 characters";
    if (form.confirm !== form.password) errs.confirm = "Passwords don't match";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    setApiError("");
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success("Your account is ready — welcome to HomeSpace!", "Account created");
      navigate(next, { replace: true });
    } catch (err) {
      setApiError(err.message || "Could not create your account");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-110px)] lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-navy-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-[0.12] invert" aria-hidden />
        <Logo light />
        <blockquote className="relative max-w-md">
          <p className="font-display text-[34px] font-medium leading-snug text-white">
            “Your first order comes with a welcome — and free delivery if it's over $499.”
          </p>
          <footer className="mt-5 text-sm font-semibold text-accent-400">Join 12,000+ happy homes</footer>
        </blockquote>
        <p className="relative text-[13px] text-white/40">Free delivery over $499 · 30-day returns · Cash on delivery</p>
      </aside>

      <div className="paper-tint flex items-center justify-center px-4 py-14">
        <div className="anim-fade-up w-full max-w-md">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">Create your account</h1>
          <p className="mt-2 text-sm text-mist">
            Already have one?{" "}
            <Link to={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-primary-600 transition hover:text-primary-700">
              Sign in
            </Link>
          </p>

          {apiError && (
            <p role="alert" className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-danger">
              <AlertCircle className="size-4 shrink-0" aria-hidden /> {apiError}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <TextInput
              id="name"
              label="Full name"
              required
              autoComplete="name"
              placeholder="Jordan Ellis"
              value={form.name}
              error={errors.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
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
                autoComplete="new-password"
                placeholder="At least 8 characters"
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
            <TextInput
              id="confirm"
              label="Confirm password"
              type={showPw ? "text" : "password"}
              required
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={form.confirm}
              error={errors.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
            />
            <Button type="submit" size="lg" full loading={submitting}>
              {!submitting && <UserPlus className="size-4.5" aria-hidden />} Create account
            </Button>
            <p className="text-center text-xs text-mist">
              By registering you agree to our terms — be kind to your furniture and we'll be kind to you.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
