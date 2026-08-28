import React, { createContext, useContext, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { favoriteService } from "../services/favoriteService.js";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./ToastContext.jsx";

const FavCtx = createContext(null);

export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: favorites = [] } = useQuery({
    queryKey: ["favorites"],
    queryFn: favoriteService.getFavorites,
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const mutation = useMutation({
    mutationFn: ({ product, removing }) =>
      removing ? favoriteService.removeFavorite(product.id) : favoriteService.addFavorite(product.id),
    onMutate: async ({ product, removing }) => {
      await queryClient.cancelQueries({ queryKey: ["favorites"] });
      const previous = queryClient.getQueryData(["favorites"]);
      queryClient.setQueryData(["favorites"], (old) => {
        if (!old) return old;
        return removing ? old.filter((p) => p.id !== product.id) : [product, ...old];
      });
      return { previous };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(["favorites"], ctx.previous);
      if (err?.status !== 401) toast.error(err.message || "Could not update wishlist");
    },
    onSuccess: (_d, { removing }) =>
      removing ? toast.info("Removed from your wishlist") : toast.success("Saved to your wishlist", "Favorites"),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  const ids = useMemo(() => new Set(favorites.map((p) => p.id)), [favorites]);

  const value = useMemo(
    () => ({
      favorites,
      ids,
      pendingId: mutation.isPending ? mutation.variables?.product?.id : null,
      toggle(product) {
        if (!user) {
          toast.info("Sign in to save pieces to your wishlist", "Wishlist");
          navigate("/login?next=/favorites");
          return;
        }
        mutation.mutate({ product, removing: ids.has(product.id) });
      },
    }),
    [favorites, ids, mutation, user, toast, navigate]
  );

  return <FavCtx.Provider value={value}>{children}</FavCtx.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavCtx);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
