import { http } from "./http.js";

export const sellerService = {
  async getDashboard() {
    const res = await http.get("/seller/dashboard");
    return res.data.stats;
  },
  async getProducts(params = {}) {
    const res = await http.get("/seller/products", params);
    return res.data;
  },
  async getOrders() {
    const res = await http.get("/seller/orders");
    return res.data.orders;
  },
};
