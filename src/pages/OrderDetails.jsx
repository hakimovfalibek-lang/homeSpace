import React from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, PackageCheck, Truck, Home, ClipboardCheck, Ban, MapPin, Phone, Banknote } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { StatusPill, PaymentPill, Badge } from "../components/common/ui.jsx";
import { DetailsSkeleton, ErrorState } from "../components/common/States.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import { orderService } from "../services/orderService.js";
import { money, formatDate, formatDateTime, cn } from "../utils/format.js";

const STEPS = [
  { key: "PENDING", label: "Placed", icon: ClipboardCheck },
  { key: "CONFIRMED", label: "Confirmed", icon: PackageCheck },
  { key: "SHIPPED", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Home },
];

export default function OrderDetails() {
  const { id } = useParams();
  const { data: order, isPending, isError, error, refetch } = useQuery({
    queryKey: ["order", id],
    queryFn: () => orderService.getOrder(id),
  });
  usePageMeta(order ? `Order ${order.code}` : "Order details");

  if (isPending)
    return (
      <div className="wrap py-10">
        <DetailsSkeleton />
      </div>
    );

  if (isError || !order)
    return (
      <div className="wrap py-10">
        <ErrorState message={error?.message || "Order not found"} onRetry={refetch} />
      </div>
    );

  const cancelled = order.status === "CANCELLED";
  const currentIdx = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="wrap max-w-5xl py-10">
      <Link to="/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 transition hover:text-primary-700">
        <ChevronLeft className="size-4" aria-hidden /> All orders
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">{order.code}</h1>
          <p className="mt-1 text-sm text-mist">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={order.status} />
          <PaymentPill status={order.paymentStatus} />
        </div>
      </div>

      {cancelled ? (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5">
          <Ban className="size-6 shrink-0 text-danger" aria-hidden />
          <p className="text-sm font-semibold text-red-800">
            This order was cancelled. Any reserved stock has been returned to the sellers.
          </p>
        </div>
      ) : (
        <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Order progress">
          {STEPS.map((step, i) => {
            const done = i <= currentIdx;
            const Icon = step.icon;
            return (
              <li key={step.key} className="relative flex flex-col items-center text-center">
                {i > 0 && (
                  <span
                    className={cn("absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2", i <= currentIdx ? "bg-emerald-500" : "bg-line")}
                    aria-hidden
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 grid size-10 place-items-center rounded-full border-2 transition",
                    done ? "border-emerald-500 bg-emerald-500 text-white" : "border-line bg-white text-mist"
                  )}
                >
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <span className={cn("mt-2 text-xs font-bold", done ? "text-ink" : "text-mist")}>{step.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* items */}
        <section className="rounded-2xl border border-line bg-white">
          <h2 className="border-b border-line px-6 py-4 font-display text-lg font-semibold text-ink">Items</h2>
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 px-6 py-4">
                <span className="block size-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  <SmartImage srcs={[item.image]} alt={item.name} className="size-full object-cover" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{item.name}</p>
                  <p className="text-[13px] text-mist">
                    {money(item.price)} × {item.quantity}
                  </p>
                </div>
                <p className="font-bold text-ink">{money(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-line px-6 py-5 text-sm">
            <div className="flex justify-between"><dt className="text-mist">Subtotal</dt><dd className="font-semibold">{money(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-mist">Delivery</dt><dd className={order.deliveryFee === 0 ? "font-bold text-emerald-600" : "font-semibold"}>{order.deliveryFee === 0 ? "Free" : money(order.deliveryFee)}</dd></div>
            <div className="flex justify-between pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-display text-xl font-bold">{money(order.total)}</dd></div>
          </dl>
        </section>

        {/* side info */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-ink">Delivery</h2>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-primary-600" aria-hidden /><span><span className="block font-bold text-ink">{order.fullName}</span><span className="text-mist">{order.address}, {order.city}</span></span></li>
              <li className="flex items-center gap-2.5"><Phone className="size-4 shrink-0 text-primary-600" aria-hidden /><span className="text-mist">{order.phone}</span></li>
            </ul>
            {order.notes && (
              <p className="mt-3 rounded-xl bg-paper px-3 py-2.5 text-[13px] italic text-mist">“{order.notes}”</p>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-ink">Payment</h2>
            <div className="mt-3 flex items-center gap-2.5 text-sm">
              <Banknote className="size-4 shrink-0 text-primary-600" aria-hidden />
              <span className="font-semibold text-ink">Cash on delivery</span>
            </div>
            <div className="mt-2.5"><PaymentPill status={order.paymentStatus} /></div>
            <p className="mt-3 text-[13px] leading-relaxed text-mist">
              {order.paymentStatus === "PAID"
                ? "Payment collected on delivery — thank you!"
                : "Have the total ready in cash — you'll pay the courier when your furniture arrives."}
            </p>
          </section>

          <section className="rounded-2xl bg-navy-900 p-6 text-sm text-white/70">
            <Badge tone="amber" className="mb-2">Need help?</Badge>
            <p className="leading-relaxed">
              Questions about this order? Your sellers see the same live status you do — reach out from your order confirmation email.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
