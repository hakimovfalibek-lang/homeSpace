import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Boxes, ClipboardList, CircleDollarSign, Package, Plus, Pencil, Trash2, Search, Star, Store } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { Button, Badge, StatusPill } from "../components/common/ui.jsx";
import { StatCardSkeleton, TableSkeleton, EmptyState } from "../components/common/States.jsx";
import { Modal, ConfirmDialog } from "../components/common/Modal.jsx";
import { TextInput, Textarea, Select } from "../components/forms/Field.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { sellerService } from "../services/sellerService.js";
import { productService } from "../services/productService.js";
import { orderService } from "../services/orderService.js";
import { categoryService } from "../services/categoryService.js";
import { money, formatDate, ORDER_STATUSES, cn } from "../utils/format.js";

function StatCard({ icon: Icon, label, value, tone = "bg-primary-50 text-primary-600" }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 transition hover:shadow-card">
      <span className={cn("grid size-10 place-items-center rounded-xl", tone)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="mt-3 font-display text-[26px] font-bold leading-none text-ink">{value}</p>
      <p className="mt-1.5 text-[13px] font-medium text-mist">{label}</p>
    </div>
  );
}

function ProductForm({ initial, categories, submitting, onSubmit }) {
  const [form, setForm] = useState(() => ({
    name: initial?.name || "",
    categoryId: initial?.categoryId || categories[0]?.id || "",
    price: initial?.price ?? "",
    oldPrice: initial?.oldPrice ?? "",
    stock: initial?.stock ?? 10,
    location: initial?.location || "",
    images: (initial?.images || []).join("\n"),
    featured: initial?.featured || false,
    description: initial?.description || "",
  }));
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 3) errs.name = "Name must be at least 3 characters";
    if (!(Number(form.price) > 0)) errs.price = "Enter a price greater than 0";
    if (form.oldPrice !== "" && Number(form.oldPrice) <= Number(form.price)) errs.oldPrice = "Old price must be higher than price";
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) errs.stock = "Stock must be 0 or more";
    if (!form.categoryId) errs.categoryId = "Pick a category";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({
      name: form.name.trim(),
      categoryId: form.categoryId,
      price: Number(form.price),
      oldPrice: form.oldPrice === "" ? null : Number(form.oldPrice),
      stock: Number(form.stock),
      location: form.location.trim(),
      images: form.images.split("\n").map((s) => s.trim()).filter(Boolean),
      featured: form.featured,
      description: form.description.trim(),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <TextInput id="pf-name" label="Name" required placeholder="Oslo Bouclé 3-Seat Sofa" value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select id="pf-cat" label="Category" required value={form.categoryId} error={errors.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
        <TextInput id="pf-location" label="Ships from" placeholder="Portland, OR" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        <TextInput id="pf-price" label="Price (USD)" required type="number" min="1" step="0.01" placeholder="1299" value={form.price} error={errors.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <TextInput id="pf-old" label="Old price (optional)" type="number" min="0" step="0.01" placeholder="1599" value={form.oldPrice} error={errors.oldPrice} onChange={(e) => setForm({ ...form, oldPrice: e.target.value })} />
        <TextInput id="pf-stock" label="Stock" required type="number" min="0" value={form.stock} error={errors.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
        <label className="flex cursor-pointer items-center gap-2.5 self-end pb-2.5 text-sm font-semibold text-ink">
          <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="size-4 accent-[#2563eb]" />
          <Star className="size-4 text-accent-500" aria-hidden /> Featured piece
        </label>
      </div>
      <Textarea
        id="pf-images"
        label="Image URLs"
        rows={3}
        hint="One URL per line — up to 6. In production these come from Cloudinary uploads."
        placeholder={"https://…/sofa-front.jpg\nhttps://…/sofa-side.jpg"}
        value={form.images}
        onChange={(e) => setForm({ ...form, images: e.target.value })}
      />
      <Textarea id="pf-desc" label="Description" rows={4} placeholder="Materials, dimensions, what makes it special…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="submit" loading={submitting}>{initial ? "Save changes" : "Publish product"}</Button>
      </div>
    </form>
  );
}

export default function SellerDashboard() {
  usePageMeta("Seller Dashboard");
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("products");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const stats = useQuery({ queryKey: ["sellerDashboard"], queryFn: sellerService.getDashboard });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: categoryService.getCategories, staleTime: 5 * 60_000 });
  const products = useQuery({
    queryKey: ["sellerProducts", search],
    queryFn: () => sellerService.getProducts({ search, limit: 48 }),
  });
  const orders = useQuery({ queryKey: ["sellerOrders"], queryFn: sellerService.getOrders });

  const invalidateShop = () => {
    queryClient.invalidateQueries({ queryKey: ["sellerDashboard"] });
    queryClient.invalidateQueries({ queryKey: ["sellerProducts"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["product"] });
    queryClient.invalidateQueries({ queryKey: ["categories"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) => (editing ? productService.updateProduct(editing.id, payload) : productService.createProduct(payload)),
    onSuccess: (p) => {
      toast.success(editing ? "Product updated" : `"${p.name}" is now live in the shop`, editing ? "Saved" : "Product published");
      setFormOpen(false);
      setEditing(null);
      invalidateShop();
    },
    onError: (err) => toast.error(err.message || "Could not save product"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => productService.deleteProduct(id),
    onSuccess: () => {
      toast.info("Product deleted");
      setDeleting(null);
      invalidateShop();
    },
    onError: (err) => toast.error(err.message || "Could not delete product"),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => orderService.updateStatus(id, status),
    onSuccess: (order) => {
      toast.success(`${order.code} → ${order.status.toLowerCase()}`, "Status updated");
      queryClient.invalidateQueries({ queryKey: ["sellerOrders"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order"] });
      queryClient.invalidateQueries({ queryKey: ["sellerDashboard"] });
    },
    onError: (err) => toast.error(err.message || "Could not update status"),
  });

  return (
    <div className="wrap py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-primary-600">
            <Store className="size-4" aria-hidden /> Seller Studio
          </p>
          <h1 className="mt-1.5 font-display text-4xl font-semibold tracking-tight text-ink">{user?.seller?.storeName || "Your store"}</h1>
          <p className="mt-1 max-w-lg text-sm text-mist">{user?.seller?.description || "Manage your catalog, stock and incoming orders."}</p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="size-4" aria-hidden /> Add Product
        </Button>
      </div>

      {/* stats */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.isPending ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard icon={Boxes} label="Total products" value={stats.data?.totalProducts ?? 0} />
            <StatCard icon={ClipboardList} label="Total orders" value={stats.data?.totalOrders ?? 0} tone="bg-accent-100 text-accent-600" />
            <StatCard icon={CircleDollarSign} label="Revenue" value={money(stats.data?.revenue ?? 0)} tone="bg-emerald-50 text-emerald-600" />
            <StatCard icon={Package} label="Pending orders" value={stats.data?.pendingOrders ?? 0} tone="bg-indigo-50 text-indigo-600" />
          </>
        )}
      </div>

      {/* tabs */}
      <div className="mt-10 flex gap-1 rounded-xl border border-line bg-white p-1 sm:w-fit">
        {[
          { key: "products", label: "Products" },
          { key: "orders", label: "Orders" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            aria-pressed={tab === t.key}
            className={cn(
              "flex-1 rounded-lg px-5 py-2 text-sm font-bold transition sm:flex-none",
              tab === t.key ? "bg-navy-900 text-white shadow-sm" : "text-mist hover:text-ink"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "products" && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
            <h2 className="font-display text-lg font-semibold text-ink">Your catalog</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" aria-hidden />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your products" aria-label="Search your products" className="field-input w-60 py-2 pl-9 text-sm" />
            </div>
          </div>
          {products.isPending ? (
            <TableSkeleton rows={5} />
          ) : (products.data?.products || []).length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No products yet"
              body="Publish your first piece — it appears in the public shop instantly."
              action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="size-4" aria-hidden /> Add your first product</Button>}
            />
          ) : (
            <div className="overflow-x-auto thin-scroll">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs font-bold uppercase tracking-wide text-mist">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {products.data.products.map((p) => (
                    <tr key={p.id} className="transition hover:bg-paper/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="block size-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            <SmartImage srcs={[p.images?.[0], p.category?.image]} alt="" className="size-full object-cover" />
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate font-semibold text-ink">{p.name}</p>
                            <p className="text-xs text-mist">added {formatDate(p.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-mist">{p.category?.name}</td>
                      <td className="px-4 py-3 font-semibold text-ink">{money(p.price)}</td>
                      <td className="px-4 py-3">
                        {p.stock <= 5 ? <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock === 0 ? "Out" : `${p.stock} left`}</Badge> : <span className="font-semibold">{p.stock}</span>}
                      </td>
                      <td className="px-4 py-3">{p.featured ? <Badge tone="amber"><Star className="size-3 fill-current" aria-hidden /> Featured</Badge> : <Badge tone="gray">Live</Badge>}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => { setEditing(p); setFormOpen(true); }} aria-label={`Edit ${p.name}`} className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-primary-50 hover:text-primary-600">
                            <Pencil className="size-4" aria-hidden />
                          </button>
                          <button type="button" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`} className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-red-50 hover:text-danger">
                            <Trash2 className="size-4" aria-hidden />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "orders" && (
        <section className="mt-6 space-y-4">
          {orders.isPending ? (
            <TableSkeleton rows={3} />
          ) : (orders.data || []).length === 0 ? (
            <EmptyState icon={ClipboardList} title="No orders yet" body="When customers buy your pieces, the orders land here with live status controls." />
          ) : (
            orders.data.map((order) => (
              <article key={order.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-ink">{order.code} <span className="font-normal text-mist">· {order.customer?.name} · {order.city}</span></p>
                    <p className="text-[13px] text-mist">Placed {formatDate(order.createdAt)} · order total {money(order.total)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={order.status} />
                    <label className="sr-only" htmlFor={`status-${order.id}`}>Update status for {order.code}</label>
                    <select
                      id={`status-${order.id}`}
                      value={order.status}
                      onChange={(e) => statusMutation.mutate({ id: order.id, status: e.target.value })}
                      disabled={statusMutation.isPending}
                      className="field-input w-36 py-1.5 text-[13px] font-semibold"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <ul className="mt-4 divide-y divide-line border-t border-line">
                  {order.myItems.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                      <span className="block size-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <SmartImage srcs={[item.image]} alt="" className="size-full object-cover" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-ink">{item.name}</span>
                      <span className="text-mist">× {item.quantity}</span>
                      <span className="w-20 text-right font-bold text-ink">{money(item.price * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-right text-sm text-mist">
                  Your share: <span className="font-display text-base font-bold text-ink">{money(order.myRevenue)}</span>
                </p>
              </article>
            ))
          )}
        </section>
      )}

      <Modal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        title={editing ? `Edit — ${editing.name}` : "Add a new product"}
        size="lg"
      >
        <ProductForm
          key={editing?.id || "new"}
          initial={editing}
          categories={categories}
          submitting={saveMutation.isPending}
          onSubmit={(payload) => saveMutation.mutate(payload)}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete "${deleting?.name}"?`}
        message="This removes the product from the shop, all wishlists and all carts. Past orders keep their history. This can't be undone."
        confirmLabel="Delete product"
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
