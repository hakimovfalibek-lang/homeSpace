import { http } from "./http.js";

export const cartService = {
  async getCart() {
    const res = await http.get("/cart");
    return res.data.cart;
  },
  async addItem(productId, quantity = 1) {
    const res = await http.post("/cart/items", { productId, quantity });
    return res.data.cart;
  },
  async mergeItems(items) {
    // items: [{ productId, quantity }] — used to merge the guest cart on login
    const res = await http.post("/cart/merge", { items });
    return res.data.cart;
  },
  async updateItem(itemId, quantity) {
    const res = await http.patch(`/cart/items/${itemId}`, { quantity });
    return res.data.cart;
  },
  async removeItem(itemId) {
    const res = await http.delete(`/cart/items/${itemId}`);
    return res.data.cart;
  },
  async clearCart() {
    const res = await http.delete("/cart");
    return res.data.cart;
  },
};
