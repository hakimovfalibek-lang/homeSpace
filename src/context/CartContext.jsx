import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cartService } from "../services/cartService.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";
import { deliveryFeeFor, clamp } from "../utils/format.js";

const CartCtx = createContext(null);
const GUEST_KEY = "homespace_guest_cart_v1";

function readGuestCart() {
  try {
    return JSON.parse(localStorage.getItem(GUEST_KEY) || "[]");
  } catch {
    return [];
  }
}

/**
 * Unified cart for guests (localStorage) and signed-in users (server cart).
 * On login, the guest cart is merged into the server cart — quantities are
 * summed per product and capped at available stock — then cleared locally.
 */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [guestItems, setGuestItems] = useState(readGuestCart);
  const mergedRef = useRef(false);

  const { data: serverCart, isLoading: cartLoading } = useQuery({
    queryKey: ["cart"],
    queryFn: cartService.getCart,
    enabled: Boolean(user),
    staleTime: 20_000,
  });

  const persistGuest = useCallback((items) => {
    setGuestItems(items);
    localStorage.setItem(GUEST_KEY, JSON.stringify(items));
  }, []);

  // Merge guest cart into the server cart right after authentication.
  useEffect(() => {
    if (!user || mergedRef.current) return;
    mergedRef.current = true;
    const local = readGuestCart();
    if (local.length === 0) return;
    cartService
      .mergeItems(local.map(({ productId, quantity }) => ({ productId, quantity })))
      .then((cart) => {
        queryClient.setQueryData(["cart"], cart);
        persistGuest([]);
        toast.success("We merged your saved items into your account cart", "Welcome back");
      })
      .catch(() => {});
  }, [user, queryClient, persistGuest, toast]);

  useEffect(() => {
    if (!user) mergedRef.current = false;
  }, [user]);

  const addMutation = useMutation({
    mutationFn: ({ productId, quantity }) => cartService.addItem(productId, quantity),
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
    onError: (err) => toast.error(err.message || "Could not add to cart", "Cart"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }) => cartService.updateItem(itemId, quantity),
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
    onError: (err) => toast.error(err.message || "Could not update quantity", "Cart"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  const removeMutation = useMutation({
    mutationFn: ({ itemId }) => cartService.removeItem(itemId),
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
    onError: (err) => toast.error(err.message || "Could not remove item", "Cart"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  const clearMutation = useMutation({
    mutationFn: () => cartService.clearCart(),
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  const value = useMemo(() => {
    const isGuest = !user;
    const items = isGuest
      ? guestItems.map((i) => ({
          key: i.productId,
          id: i.productId,
          productId: i.productId,
          quantity: i.quantity,
          lineTotal: +(i.product.price * i.quantity).toFixed(2),
          product: i.product,
        }))
      : (serverCart?.items || []).map((i) => ({ ...i, key: i.id }));

    const subtotal = +items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2);
    const delivery = deliveryFeeFor(subtotal);
    const count = items.reduce((s, i) => s + i.quantity, 0);

    return {
      isGuest,
      loading: !isGuest && cartLoading,
      items,
      count,
      subtotal,
      delivery,
      total: +(subtotal + delivery).toFixed(2),

      async addItem(product, quantity = 1) {
        if (isGuest) {
          const existing = guestItems.find((i) => i.productId === product.id);
          const nextQty = (existing?.quantity || 0) + quantity;
          if (product.stock < 1) throw new Error("This product is out of stock");
          if (nextQty > product.stock) throw new Error(`Only ${product.stock} in stock`);
          const snapshot = {
            id: product.id,
            name: product.name,
            slug: product.slug,
            price: product.price,
            stock: product.stock,
            image: product.images?.[0] || "",
            category: product.category?.name,
          };
          persistGuest(
            existing
              ? guestItems.map((i) => (i.productId === product.id ? { ...i, quantity: nextQty } : i))
              : [...guestItems, { productId: product.id, quantity, product: snapshot }]
          );
          return;
        }
        await addMutation.mutateAsync({ productId: product.id, quantity });
      },

      async updateQuantity(item, quantity) {
        const qty = clamp(Math.round(quantity), 1, item.product?.stock || 99);
        if (isGuest) {
          persistGuest(guestItems.map((i) => (i.productId === item.productId ? { ...i, quantity: qty } : i)));
          return;
        }
        await updateMutation.mutateAsync({ itemId: item.id, quantity: qty });
      },

      async removeItem(item) {
        if (isGuest) {
          persistGuest(guestItems.filter((i) => i.productId !== item.productId));
          return;
        }
        await removeMutation.mutateAsync({ itemId: item.id });
      },

      async clear() {
        if (isGuest) {
          persistGuest([]);
          return;
        }
        await clearMutation.mutateAsync();
      },

      busy: addMutation.isPending || updateMutation.isPending || removeMutation.isPending || clearMutation.isPending,
    };
  }, [user, guestItems, serverCart, cartLoading, persistGuest, addMutation, updateMutation, removeMutation, clearMutation]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const ctx = useContext(CartCtx);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
