import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { UserRound, Store, LogOut, RefreshCw, CalendarDays } from "lucide-react";
import usePageMeta from "../components/common/Seo.jsx";
import { Button, Badge, Avatar } from "../components/common/ui.jsx";
import { TextInput } from "../components/forms/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { IS_DEMO } from "../services/http.js";
import { formatDate } from "../utils/format.js";

export default function Profile() {
  usePageMeta("Your Profile");
  const { user, updateProfile, logout, isSeller } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name || "");

  const mutation = useMutation({
    mutationFn: () => updateProfile({ name: name.trim() }),
    onSuccess: () => toast.success("Profile updated", "Saved"),
    onError: (err) => toast.error(err.message || "Could not update profile"),
  });

  if (!user) return null;

  return (
    <div className="wrap max-w-3xl py-10">
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">Your Profile</h1>

      <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-white">
        <div className="flex flex-wrap items-center gap-5 border-b border-line bg-paper/60 p-6">
          <Avatar name={user.name} className="size-16 text-lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl font-semibold text-ink">{user.name}</p>
            <p className="truncate text-sm text-mist">{user.email}</p>
          </div>
          <Badge tone={user.role === "ADMIN" ? "navy" : user.role === "SELLER" ? "amber" : "blue"}>{user.role.toLowerCase()}</Badge>
        </div>

        <dl className="grid gap-4 p-6 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-paper px-4 py-3">
            <dt className="text-xs font-bold uppercase tracking-wide text-mist">Email</dt>
            <dd className="mt-1 font-semibold text-ink">{user.email}</dd>
          </div>
          <div className="rounded-xl bg-paper px-4 py-3">
            <dt className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-mist"><CalendarDays className="size-3.5" aria-hidden /> Member since</dt>
            <dd className="mt-1 font-semibold text-ink">{formatDate(user.createdAt)}</dd>
          </div>
          {isSeller && user.seller && (
            <div className="rounded-xl bg-accent-100/60 px-4 py-3 sm:col-span-2">
              <dt className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-accent-600"><Store className="size-3.5" aria-hidden /> Store</dt>
              <dd className="mt-1 font-semibold text-ink">
                {user.seller.storeName} <span className="font-normal text-mist">· {user.seller.location}</span>
              </dd>
            </div>
          )}
        </dl>

        <form
          className="flex flex-wrap items-end gap-3 border-t border-line p-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length < 2) {
              toast.error("Name must be at least 2 characters");
              return;
            }
            mutation.mutate();
          }}
        >
          <div className="min-w-[220px] flex-1">
            <TextInput id="profile-name" label="Display name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Button type="submit" loading={mutation.isPending} disabled={name.trim() === user.name}>
            <UserRound className="size-4" aria-hidden /> Save changes
          </Button>
        </form>
      </section>

      {IS_DEMO && (
        <section className="mt-6 rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-mist">
          <p className="font-bold text-ink">Demo environment</p>
          <p className="mt-1 leading-relaxed">
            Accounts, carts and orders live in your browser's storage and mirror the real API contract. Use the footer's
            “Reset demo data” to start fresh at any time.
          </p>
        </section>
      )}

      <div className="mt-6 flex justify-end">
        <Button
          variant="outline"
          onClick={async () => {
            await logout();
            toast.info("Signed out — see you soon");
            window.location.href = "/";
          }}
        >
          <LogOut className="size-4" aria-hidden /> Sign out
        </Button>
      </div>
    </div>
  );
}
