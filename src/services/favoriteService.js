import { http } from "./http.js";

export const favoriteService = {
  async getFavorites() {
    const res = await http.get("/favorites");
    return res.data.favorites;
  },
  async addFavorite(productId) {
    const res = await http.post(`/favorites/${productId}`);
    return res.data;
  },
  async removeFavorite(productId) {
    const res = await http.delete(`/favorites/${productId}`);
    return res.data;
  },
};
