import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users, Store, Boxes, ClipboardList, CircleDollarSign, LayoutDashboard, Trash2, Pencil, Check, X, Search, Plus } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { Button, Badge, Avatar, StatusPill } from "../components/common/ui.jsx";
import { StatCardSkeleton, TableSkeleton } from "../components/common/States.jsx";
import { ConfirmDialog } from "../components/common/Modal.jsx";
import { TextInput } from "../components/forms/Field.jsx";
import { SmartImage } from "../components/products/ProductCard.jsx";
import Pagination from "../components/common/Pagination.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { adminService } from "../services/adminService.js";
import { categoryService } from "../services/categoryService.js";
import { productService } from "../services/productService.js";
import { orderService } from "../services/orderService.js";
import { money, formatDate, ORDER_STATUSES, cn } from "../utils/format.js";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "users", label: "Users", icon: Users },
  { key: "sellers", label: "Sellers", icon: Store },
  { key: "products", label: "Products", icon: Boxes },
  { key: "categories", label: "Categories", icon: Plus },
  { key: "orders", label: "Orders", icon: ClipboardList },
];

function Th({ children, right }) {
  return <th className={cn("px-4 py-3 text-xs font-bold uppercase tracking-wide text-mist", right && "text-right")}>{children}</th>;
}

function StatCard({ icon: Icon, label, value, tone }) {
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

export default function AdminDashboard() {
  usePageMeta("Admin Console");
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("overview");
  const [userSearch, setUserSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [deletingUser, setDeletingUser] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [newCat, setNewCat] = useState({ name: "", image: "" });
  const [editingCat, setEditingCat] = useState(null);

  const dash = useQuery({ queryKey: ["adminDashboard"], queryFn: adminService.getDashboard });
  const users = useQuery({ queryKey: ["adminUsers", userSearch, page], queryFn: () => adminService.getUsers({ search: userSearch, page, limit: 8 }), enabled: tab === "users" });
  const sellers = useQuery({ queryKey: ["adminSellers", page], queryFn: () => adminService.getSellers({ page, limit: 8 }), enabled: tab === "sellers" });
  const products = useQuery({ queryKey: ["adminProducts", productSearch, page], queryFn: () => adminService.getProducts({ search: productSearch, page, limit: 8 }), enabled: tab === "products" });
  const orders = useQuery({ queryKey: ["adminOrders", orderSearch, orderStatus, page], queryFn: () => adminService.getOrders({ search: orderSearch, status: orderStatus, page, limit: 8 }), enabled: tab === "orders" });
  const categories = useQuery({ queryKey: ["categories"], queryFn: categoryService.getCategories, staleTime: 30_000 });

  const switchTab = (t) => { setTab(t); setPage(1); };
  const bump = () => {
    queryClient.invalidateQueries({ queryKey: ["adminDashboard"] });
    queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
    queryClient.invalidateQueries({ queryKey: ["adminSellers"] });
    queryClient.invalidateQueries({ queryKey: ["adminProducts"] });
    queryClient.invalidateQueries({ queryKey: ["adminOrders"] });
    queryClient.invalidateQueries({ queryKey: ["categories"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["sellerDashboard"] });
  };

  const roleMutation = useMutation({
    mutationFn: ({ id, role }) => adminService.updateUserRole(id, role),
    onSuccess: (u) => { toast.success(`${u.name} is now ${u.role.toLowerCase()}`); bump(); },
    onError: (err) => toast.error(err.message),
  });
  const userDelete = useMutation({
    mutationFn: (id) => adminService.deleteUser(id),
    onSuccess: () => { toast.info("User deleted"); setDeletingUser(null); bump(); },
    onError: (err) => toast.error(err.message),
  });
  const productDelete = useMutation({
    mutationFn: (id) => productService.deleteProduct(id),
    onSuccess: () => { toast.info("Product deleted"); setDeletingProduct(null); bump(); },
    onError: (err) => toast.error(err.message),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => orderService.updateStatus(id, status),
    onSuccess: (o) => { toast.success(`${o.code} → ${o.status.toLowerCase()}`); queryClient.invalidateQueries({ queryKey: ["adminOrders"] }); queryClient.invalidateQueries({ queryKey: ["orders"] }); queryClient.invalidateQueries({ queryKey: ["order"] }); queryClient.invalidateQueries({ queryKey: ["sellerOrders"] }); },
    onError: (err) => toast.error(err.message),
  });
  const catCreate = useMutation({
    mutationFn: () => categoryService.createCategory(newCat),
    onSuccess: () => { toast.success("Category created"); setNewCat({ name: "", image: "" }); bump(); },
    onError: (err) => toast.error(err.message),
  });
  const catUpdate = useMutation({
    mutationFn: (payload) => categoryService.updateCategory(editingCat.id, payload),
    onSuccess: () => { toast.success("Category updated"); setEditingCat(null); bump(); },
    onError: (err) => toast.error(err.message),
  });
  const catDelete = useMutation({
    mutationFn: (id) => categoryService.deleteCategory(id),
    onSuccess: () => { toast.info("Category deleted"); bump(); },
    onError: (err) => toast.error(err.message),
  });

  const s = dash.data?.stats;

  return (
    <div className="wrap py-10">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-600">Admin console</p>
      <h1 className="mt-1.5 font-display text-4xl font-semibold tracking-tight text-ink">Marketplace control room</h1>
      <p className="mt-1 text-sm text-mist">Signed in as {user?.name} — full marketplace oversight.</p>

      <div className="mt-8 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 no-scrollbar">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => switchTab(key)}
            aria-pressed={tab === key}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition",
              tab === key ? "bg-navy-900 text-white shadow-sm" : "text-mist hover:text-ink"
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      {/* ============ OVERVIEW ============ */}
      {tab === "overview" && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {dash.isPending ? (
              Array.from({ length: 5 }).map((_, i) => <StatCardSkeleton key={i} />)
            ) : (
              <>
                <StatCard icon={Users} label="Total users" value={s?.totalUsers ?? 0} tone="bg-primary-50 text-primary-600" />
                <StatCard icon={Store} label="Total sellers" value={s?.totalSellers ?? 0} tone="bg-accent-100 text-accent-600" />
                <StatCard icon={Boxes} label="Total products" value={s?.totalProducts ?? 0} tone="bg-indigo-50 text-indigo-600" />
                <StatCard icon={ClipboardList} label="Total orders" value={s?.totalOrders ?? 0} tone="bg-emerald-50 text-emerald-600" />
                <StatCard icon={CircleDollarSign} label="Revenue" value={money(s?.revenue ?? 0, { compact: true })} tone="bg-navy-900 text-accent-400" />
              </>
            )}
          </div>
          <section className="overflow-hidden rounded-2xl border border-line bg-white">
            <h2 className="border-b border-line px-5 py-4 font-display text-lg font-semibold text-ink">Recent orders</h2>
            {dash.isPending ? (
              <TableSkeleton rows={4} />
            ) : (
              <div className="overflow-x-auto thin-scroll">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line"><Th>Order</Th><Th>Customer</Th><Th>Date</Th><Th>Total</Th><Th>Status</Th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(dash.data?.recentOrders || []).map((o) => (
                      <tr key={o.id} className="transition hover:bg-paper/60">
                        <td className="px-4 py-3 font-bold text-ink">{o.code}</td>
                        <td className="px-4 py-3 text-mist">{o.customer?.name || o.fullName}</td>
                        <td className="px-4 py-3 text-mist">{formatDate(o.createdAt)}</td>
                        <td className="px-4 py-3 font-semibold">{money(o.total)}</td>
                        <td className="px-4 py-3"><StatusPill status={o.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ============ USERS ============ */}
      {tab === "users" && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
            <h2 className="font-display text-lg font-semibold text-ink">Users · {users.data?.pagination?.total ?? "…"}</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" aria-hidden />
              <input value={userSearch} onChange={(e) => { setUserSearch(e.target.value); setPage(1); }} placeholder="Search name or email" aria-label="Search users" className="field-input w-64 py-2 pl-9 text-sm" />
            </div>
          </div>
          {users.isPending ? (
            <TableSkeleton rows={6} />
          ) : (
            <>
              <div className="overflow-x-auto thin-scroll">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line"><Th>User</Th><Th>Role</Th><Th>Joined</Th><Th right>Actions</Th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(users.data?.users || []).map((u) => (
                      <tr key={u.id} className="transition hover:bg-paper/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} className="size-9 text-[11px]" />
                            <div><p className="font-semibold text-ink">{u.name}</p><p className="text-xs text-mist">{u.email}</p></div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <label className="sr-only" htmlFor={`role-${u.id}`}>Change role for {u.name}</label>
                          <select
                            id={`role-${u.id}`}
                            value={u.role}
                            disabled={u.id === user.id}
                            onChange={(e) => roleMutation.mutate({ id: u.id, role: e.target.value })}
                            className="field-input w-32 py-1.5 text-[13px] font-semibold disabled:opacity-50"
                          >
                            {["CUSTOMER", "SELLER", "ADMIN"].map((r) => <option key={r} value={r}>{r[0] + r.slice(1).toLowerCase()}</option>)}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-mist">{formatDate(u.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <button type="button" disabled={u.id === user.id} onClick={() => setDeletingUser(u)} aria-label={`Delete ${u.name}`} className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-red-50 hover:text-danger disabled:opacity-30">
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination className="p-4" pagination={users.data?.pagination} onChange={setPage} />
            </>
          )}
        </section>
      )}

      {/* ============ SELLERS ============ */}
      {tab === "sellers" && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
          <h2 className="border-b border-line px-5 py-4 font-display text-lg font-semibold text-ink">Sellers · {sellers.data?.pagination?.total ?? "…"}</h2>
          {sellers.isPending ? (
            <TableSkeleton rows={5} />
          ) : (
            <div className="overflow-x-auto thin-scroll">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line"><Th>Store</Th><Th>Owner</Th><Th>Location</Th><Th>Products</Th><Th>Joined</Th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(sellers.data?.sellers || []).map((sl) => (
                    <tr key={sl.id} className="transition hover:bg-paper/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{sl.storeName}</p>
                        <p className="max-w-[260px] truncate text-xs text-mist">{sl.description}</p>
                      </td>
                      <td className="px-4 py-3"><p className="font-medium">{sl.ownerName}</p><p className="text-xs text-mist">{sl.ownerEmail}</p></td>
                      <td className="px-4 py-3 text-mist">{sl.location || "—"}</td>
                      <td className="px-4 py-3"><Badge tone="blue">{sl.productCount}</Badge></td>
                      <td className="px-4 py-3 text-mist">{formatDate(sl.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ============ PRODUCTS ============ */}
      {tab === "products" && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
            <h2 className="font-display text-lg font-semibold text-ink">All products · {products.data?.pagination?.total ?? "…"}</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" aria-hidden />
              <input value={productSearch} onChange={(e) => { setProductSearch(e.target.value); setPage(1); }} placeholder="Search products" aria-label="Search products" className="field-input w-64 py-2 pl-9 text-sm" />
            </div>
          </div>
          {products.isPending ? (
            <TableSkeleton rows={6} />
          ) : (
            <>
              <div className="overflow-x-auto thin-scroll">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line"><Th>Product</Th><Th>Seller</Th><Th>Price</Th><Th>Stock</Th><Th right>Actions</Th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(products.data?.products || []).map((p) => (
                      <tr key={p.id} className="transition hover:bg-paper/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="block size-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                              <SmartImage srcs={[p.images?.[0], p.category?.image]} alt="" className="size-full object-cover" />
                            </span>
                            <div><p className="max-w-[220px] truncate font-semibold text-ink">{p.name}</p>{p.featured && <Badge tone="amber">Featured</Badge>}</div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-mist">{p.seller?.storeName}</td>
                        <td className="px-4 py-3 font-semibold">{money(p.price)}</td>
                        <td className="px-4 py-3">{p.stock <= 5 ? <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock === 0 ? "Out" : `${p.stock} left`}</Badge> : <span className="font-semibold">{p.stock}</span>}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <button type="button" onClick={() => setDeletingProduct(p)} aria-label={`Delete ${p.name}`} className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-red-50 hover:text-danger">
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination className="p-4" pagination={products.data?.pagination} onChange={setPage} />
            </>
          )}
        </section>
      )}

      {/* ============ CATEGORIES ============ */}
      {tab === "categories" && (
        <section className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
          <form
            className="h-fit space-y-4 rounded-2xl border border-line bg-white p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (newCat.name.trim().length < 2) return toast.error("Category name is required");
              catCreate.mutate();
            }}
          >
            <h2 className="font-display text-lg font-semibold text-ink">New category</h2>
            <TextInput id="cat-name" label="Name" required placeholder="Bathroom" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} />
            <TextInput id="cat-image" label="Image URL" placeholder="https://…" value={newCat.image} onChange={(e) => setNewCat({ ...newCat, image: e.target.value })} />
            <Button type="submit" full loading={catCreate.isPending}><Plus className="size-4" aria-hidden /> Create category</Button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            {categories.isPending ? (
              <TableSkeleton rows={6} />
            ) : (
              <ul className="divide-y divide-line">
                {(categories.data || []).map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <span className="block size-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      <SmartImage srcs={[c.image]} alt="" className="size-full object-cover" />
                    </span>
                    {editingCat?.id === c.id ? (
                      <>
                        <input defaultValue={c.name} aria-label="Category name" className="field-input w-40 py-1.5 text-sm" id={`edit-name-${c.id}`} />
                        <input defaultValue={c.image} aria-label="Category image URL" className="field-input min-w-0 flex-1 py-1.5 text-sm" id={`edit-img-${c.id}`} />
                        <button
                          type="button"
                          aria-label="Save category"
                          onClick={() => catUpdate.mutate({ name: document.getElementById(`edit-name-${c.id}`).value, image: document.getElementById(`edit-img-${c.id}`).value })}
                          className="grid size-8 place-items-center rounded-lg text-emerald-600 transition hover:bg-emerald-50"
                        >
                          <Check className="size-4" aria-hidden />
                        </button>
                        <button type="button" aria-label="Cancel editing" onClick={() => setEditingCat(null)} className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-ink/5">
                          <X className="size-4" aria-hidden />
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink">{c.name}</p>
                          <p className="text-xs text-mist">/{c.slug} · {c.productCount} products</p>
                        </div>
                        <button type="button" onClick={() => setEditingCat(c)} aria-label={`Edit ${c.name}`} className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-primary-50 hover:text-primary-600">
                          <Pencil className="size-4" aria-hidden />
                        </button>
                        <button type="button" onClick={() => catDelete.mutate(c.id)} disabled={c.productCount > 0} aria-label={`Delete ${c.name}`} title={c.productCount > 0 ? "Move or delete its products first" : "Delete category"} className="grid size-8 place-items-center rounded-lg text-mist transition hover:bg-red-50 hover:text-danger disabled:opacity-30">
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ============ ORDERS ============ */}
      {tab === "orders" && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
            <h2 className="font-display text-lg font-semibold text-ink">All orders · {orders.data?.pagination?.total ?? "…"}</h2>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" aria-hidden />
                <input value={orderSearch} onChange={(e) => { setOrderSearch(e.target.value); setPage(1); }} placeholder="Code, name, email" aria-label="Search orders" className="field-input w-56 py-2 pl-9 text-sm" />
              </div>
              <label className="sr-only" htmlFor="order-status-filter">Filter by status</label>
              <select id="order-status-filter" value={orderStatus} onChange={(e) => { setOrderStatus(e.target.value); setPage(1); }} className="field-input w-36 py-2 text-sm font-semibold">
                <option value="ALL">All statuses</option>
                {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st[0] + st.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
          </div>
          {orders.isPending ? (
            <TableSkeleton rows={6} />
          ) : (
            <>
              <div className="overflow-x-auto thin-scroll">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line"><Th>Order</Th><Th>Customer</Th><Th>Items</Th><Th>Date</Th><Th>Total</Th><Th>Payment</Th><Th right>Status</Th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(orders.data?.orders || []).map((o) => (
                      <tr key={o.id} className="transition hover:bg-paper/60">
                        <td className="px-4 py-3 font-bold text-ink">{o.code}</td>
                        <td className="px-4 py-3"><p className="font-medium">{o.customer?.name || o.fullName}</p><p className="text-xs text-mist">{o.city}</p></td>
                        <td className="px-4 py-3 text-mist">{o.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                        <td className="px-4 py-3 text-mist">{formatDate(o.createdAt)}</td>
                        <td className="px-4 py-3 font-semibold">{money(o.total)}</td>
                        <td className="px-4 py-3"><Badge tone={o.paymentStatus === "PAID" ? "green" : "amber"}>{o.paymentStatus.toLowerCase()}</Badge></td>
                        <td className="px-4 py-3">
                          <label className="sr-only" htmlFor={`admin-status-${o.id}`}>Update status for {o.code}</label>
                          <select
                            id={`admin-status-${o.id}`}
                            value={o.status}
                            onChange={(e) => statusMutation.mutate({ id: o.id, status: e.target.value })}
                            className="field-input w-36 py-1.5 text-[13px] font-semibold"
                          >
                            {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st[0] + st.slice(1).toLowerCase()}</option>)}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination className="p-4" pagination={orders.data?.pagination} onChange={setPage} />
            </>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        title={`Delete ${deletingUser?.name}?`}
        message="This permanently removes the account, their seller store (with all products), wishlist and cart. Order history is kept for accounting."
        confirmLabel="Delete user"
        loading={userDelete.isPending}
        onConfirm={() => deletingUser && userDelete.mutate(deletingUser.id)}
      />
      <ConfirmDialog
        open={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        title={`Delete "${deletingProduct?.name}"?`}
        message="The product disappears from the shop, wishlists and carts immediately. Past orders keep their history."
        confirmLabel="Delete product"
        loading={productDelete.isPending}
        onConfirm={() => deletingProduct && productDelete.mutate(deletingProduct.id)}
      />
    </div>
  );
}
