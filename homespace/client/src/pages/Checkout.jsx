import React, { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Banknote, ChevronLeft, Lock } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { TextInput, Textarea } from "../components/forms/Field.jsx";
import { Button } from "../components/common/ui.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { orderService } from "../services/orderService.js";
import { money } from "../utils/format.js";

export default function Checkout() {
  usePageMeta("Checkout");
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: "", phone: "", city: "", address: "", notes: "" });
  const [errors, setErrors] = useState({});

  const orderMutation = useMutation({
    mutationFn: () => orderService.createOrder({ shipping: form, paymentMethod: "COD" }),
    onSuccess: async (order) => {
      await cart.clear().catch(() => {});
      toast.success(`Order ${order.code} is confirmed by your sellers`, "Order placed");
      navigate(`/orders/${order.id}?placed=1`, { replace: true });
    },
    onError: (err) => toast.error(err.message || "Could not place your order", "Checkout"),
  });

  if (!cart.loading && cart.items.length === 0 && !orderMutation.isPending)
    return <Navigate to="/cart" replace />;

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (form.fullName.trim().length < 2) errs.fullName = "Full name is required";
    if (form.phone.trim().length < 7) errs.phone = "Enter a valid phone number";
    if (form.city.trim().length < 2) errs.city = "City is required";
    if (form.address.trim().length < 5) errs.address = "Enter your full street address";
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error("Please fix the highlighted fields", "Checkout");
      return;
    }
    orderMutation.mutate();
  };

  return (
    <div className="wrap py-10">
      <Link to="/cart" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 transition hover:text-primary-700">
        <ChevronLeft className="size-4" aria-hidden /> Back to cart
      </Link>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink">Checkout</h1>
      <p className="mt-1.5 text-sm text-mist">Almost there — where should we deliver your furniture?</p>

      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]" noValidate>
        <section className="space-y-5 rounded-2xl border border-line bg-white p-6">
          <h2 className="font-display text-xl font-semibold text-ink">Delivery details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput id="fullName" label="Full name" required placeholder="Jordan Ellis" value={form.fullName} error={errors.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <TextInput id="phone" label="Phone" required placeholder="+1 555 010 2030" value={form.phone} error={errors.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <TextInput id="city" label="City" required placeholder="Brooklyn" value={form.city} error={errors.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <TextInput id="address" label="Street address" required placeholder="88 Greene Avenue, Apt 4B" value={form.address} error={errors.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <Textarea id="notes" label="Delivery notes (optional)" rows={3} placeholder="Door codes, preferred time windows…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />

          <div className="rounded-2xl border border-accent-100 bg-accent-100/40 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-ink">
              <Banknote className="size-4.5 text-accent-600" aria-hidden /> Cash on Delivery
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-mist">
              Pay in cash when your furniture arrives. Online card payments are coming soon — nothing is charged today.
            </p>
          </div>
        </section>

        <aside className="h-fit space-y-5 lg:sticky lg:top-[132px]">
          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-xl font-semibold text-ink">Your order</h2>
            <ul className="mt-4 space-y-3">
              {cart.items.map((item) => (
                <li key={item.key} className="flex items-center gap-3">
                  <span className="block size-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <SmartImage srcs={[item.product.images?.[0] || item.product.image, item.product.category?.image]} alt="" className="size-full object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{item.product.name}</span>
                    <span className="block text-xs text-mist">Qty {item.quantity} · {money(item.product.price)} each</span>
                  </span>
                  <span className="text-sm font-bold text-ink">{money(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-mist">Subtotal</dt><dd className="font-semibold">{money(cart.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-mist">Delivery</dt><dd className={cart.delivery === 0 ? "font-bold text-emerald-600" : "font-semibold"}>{cart.delivery === 0 ? "Free" : money(cart.delivery)}</dd></div>
              <div className="flex justify-between pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-display text-xl font-bold">{money(cart.total)}</dd></div>
            </dl>
            <Button type="submit" full size="lg" className="mt-5" loading={orderMutation.isPending}>
              {orderMutation.isPending ? "Placing your order…" : `Place order · ${money(cart.total)}`}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-mist">
              <Lock className="size-3.5" aria-hidden /> Stock is reserved and prices re-verified when you place the order.
            </p>
          </section>
        </aside>
      </form>
    </div>
  );
}
