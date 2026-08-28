import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Package, ArrowRight, CheckCircle2 } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { StatusPill, PaymentPill } from "../components/common/ui.jsx";
import { EmptyState, ErrorState } from "../components/common/States.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import { orderService } from "../services/orderService.js";
import { money, formatDate } from "../utils/format.js";

export default function Orders() {
  usePageMeta("My Orders");
  const [params] = useSearchParams();
  const placed = params.get("placed") === "1";

  const { data: orders = [], isPending, isError, error, refetch } = useQuery({
    queryKey: ["orders"],
    queryFn: orderService.getOrders,
  });

  return (
    <div className="wrap py-10">
      {placed && (
        <div className="anim-fade-up mb-8 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <CheckCircle2 className="size-8 shrink-0 text-emerald-600" aria-hidden />
          <div>
            <p className="font-display text-lg font-semibold text-emerald-900">Order placed — thank you!</p>
            <p className="text-sm text-emerald-800/80">Your seller has been notified. Keep the cash ready — you'll pay on delivery.</p>
          </div>
        </div>
      )}

      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">My Orders</h1>
      <p className="mt-1.5 text-sm text-mist">{isPending ? "Fetching your orders…" : `${orders.length} ${orders.length === 1 ? "order" : "orders"} on this account`}</p>

      <div className="mt-8 space-y-4">
        {isPending &&
          Array.from({ length: 2 }).map((_, i) => <div key={i} className="skeleton h-36 rounded-2xl" />)}

        {isError && <ErrorState message={error?.message} onRetry={refetch} />}

        {!isPending && !isError && orders.length === 0 && (
          <EmptyState
            icon={Package}
            title="No orders yet"
            body="When you check out, your orders and their live delivery status will appear here."
            action={
              <Link to="/shop" className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-700">
                Start shopping <ArrowRight className="size-4" aria-hidden />
              </Link>
            }
          />
        )}

        {orders.map((order) => (
          <Link
            key={order.id}
            to={`/orders/${order.id}`}
            className="anim-fade-up group flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lift sm:flex-row sm:items-center"
          >
            <div className="flex -space-x-3">
              {order.items.slice(0, 3).map((item) => (
                <span key={item.id} className="block size-16 overflow-hidden rounded-xl border-2 border-white bg-slate-100 shadow-sm">
                  <SmartImage srcs={[item.image]} alt="" className="size-full object-cover" />
                </span>
              ))}
              {order.items.length > 3 && (
                <span className="grid size-16 place-items-center rounded-xl border-2 border-white bg-navy-900 text-xs font-bold text-white shadow-sm">
                  +{order.items.length - 3}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">{order.code}</p>
              <p className="text-[13px] text-mist">
                Placed {formatDate(order.createdAt)} · {order.items.reduce((s, i) => s + i.quantity, 0)} items · ships to {order.city}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={order.status} />
              <PaymentPill status={order.paymentStatus} />
            </div>
            <p className="font-display text-xl font-bold text-ink">{money(order.total)}</p>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-primary-600 transition group-hover:gap-2">
              Details <ArrowRight className="size-4" aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
