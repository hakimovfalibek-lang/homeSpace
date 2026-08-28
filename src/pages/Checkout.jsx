import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Banknote, CreditCard, Lock, ArrowRight, BadgeCheck } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { TextInput, Textarea } from "../components/forms/Field.jsx";
import { Button, Badge } from "../components/common/ui.jsx";
import { PageLoader } from "../components/common/States.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { orderService } from "../services/orderService.js";
import { money } from "../utils/format.js";

export default function Checkout() {
  usePageMeta("Checkout");
  const cart = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    fullName: user?.name || "",
    phone: "",
    city: "",
    address: "",
    notes: "",
  });
  const [errors, setErrors] = useState({});

  const mutation = useMutation({
    mutationFn: () => orderService.createOrder({ shipping: form, paymentMethod: "COD" }),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success(`Order ${order.code} confirmed — pay on delivery`, "Order placed");
      navigate(`/orders/${order.id}?placed=1`, { replace: true });
    },
    onError: (err) => toast.error(err.message || "Could not place the order", "Checkout"),
  });

  if (cart.loading) return <PageLoader label="Preparing checkout…" />;
  if (!cart.loading && cart.items.length === 0) return <Navigate to="/cart" replace />;

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (form.fullName.trim().length < 2) errs.fullName = "Enter the recipient's full name";
    if (form.phone.replace(/\D/g, "").length < 7) errs.phone = "Enter a valid phone number";
    if (form.city.trim().length < 2) errs.city = "Enter your city";
    if (form.address.trim().length < 5) errs.address = "Enter a full street address";
    setErrors(errs);
    if (Object.keys(errs).length === 0) mutation.mutate();
  };

  return (
    <div className="wrap py-10">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">Checkout</h1>
      <p className="mt-1.5 text-sm text-mist">Almost there — where should we send it?</p>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Delivery details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <TextInput
                id="fullName"
                label="Full name"
                required
                autoComplete="name"
                placeholder="Jordan Ellis"
                value={form.fullName}
                error={errors.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
              <TextInput
                id="phone"
                label="Phone"
                required
                type="tel"
                autoComplete="tel"
                placeholder="+1 555 0134"
                value={form.phone}
                error={errors.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <TextInput
                id="city"
                label="City"
                required
                autoComplete="address-level2"
                placeholder="Brooklyn"
                value={form.city}
                error={errors.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
              <div className="sm:col-span-2">
                <TextInput
                  id="address"
                  label="Street address"
                  required
                  autoComplete="street-address"
                  placeholder="88 Greene Avenue, Apt 4B"
                  value={form.address}
                  error={errors.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  id="notes"
                  label="Additional notes"
                  rows={3}
                  placeholder="Door codes, delivery windows, fragile items… (optional)"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Payment method</h2>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-primary-600 bg-primary-50/50 p-4">
                <input type="radio" name="payment" defaultChecked className="size-4 accent-[#2563eb]" readOnly />
                <Banknote className="size-6 text-primary-600" aria-hidden />
                <span className="flex-1">
                  <span className="block text-sm font-bold text-ink">Cash on delivery</span>
                  <span className="block text-[13px] text-mist">Pay in cash or by card when your furniture arrives.</span>
                </span>
                <Badge tone="green">No fees</Badge>
              </label>
              <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper p-4 opacity-60" aria-disabled="true">
                <input type="radio" name="payment" disabled className="size-4" />
                <CreditCard className="size-6 text-mist" aria-hidden />
                <span className="flex-1">
                  <span className="block text-sm font-bold text-ink">Card payment</span>
                  <span className="block text-[13px] text-mist">Online card payments are coming soon.</span>
                </span>
                <Badge tone="gray">Soon</Badge>
              </div>
            </div>
          </section>
        </div>

        {/* summary */}
        <aside className="h-fit rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-[132px]">
          <h2 className="font-display text-xl font-semibold text-ink">Your order</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1 thin-scroll">
            {cart.items.map((item) => (
              <li key={item.key} className="flex items-center gap-3">
                <span className="relative block size-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  <SmartImage srcs={[item.product.images?.[0] || item.product.image]} alt="" className="size-full object-cover" />
                  <span className="absolute -right-0 -top-0 grid min-w-[18px] place-items-center rounded-bl-lg bg-navy-900 px-1 text-[10px] font-bold text-white">
                    {item.quantity}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-ink">{item.product.name}</span>
                  <span className="block text-xs text-mist">{item.product.category?.name}</span>
                </span>
                <span className="text-[13px] font-bold text-ink">{money(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-mist">Subtotal</dt><dd className="font-semibold">{money(cart.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-mist">Delivery</dt><dd className={cart.delivery === 0 ? "font-bold text-emerald-600" : "font-semibold"}>{cart.delivery === 0 ? "Free" : money(cart.delivery)}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-base"><dt className="font-bold">Total</dt><dd className="font-display text-xl font-bold">{money(cart.total)}</dd></div>
          </dl>
          <Button type="submit" full size="lg" className="mt-6" loading={mutation.isPending}>
            {!mutation.isPending && <><Lock className="size-4" aria-hidden /> Place order · {money(cart.total)}</>}
          </Button>
          <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-mist">
            <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden />
            Prices and stock are re-verified with each seller when you place the order.
          </p>
          <button
            type="button"
            onClick={() => navigate("/cart")}
            className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary-600 transition hover:text-primary-700"
          >
            Back to cart <ArrowRight className="size-3.5 rotate-180" aria-hidden />
          </button>
        </aside>
      </form>
    </div>
  );
}
