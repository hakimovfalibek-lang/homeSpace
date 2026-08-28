import { http } from "./http.js";

export const productService = {
  /** params: search, category, minPrice, maxPrice, rating, seller, featured, sort, page, limit, exclude */
  async getProducts(params = {}) {
    const res = await http.get("/products", params);
    return res.data; // { products, pagination }
  },
  async getProduct(slugOrId) {
    const res = await http.get(`/products/${slugOrId}`);
    return res.data.product;
  },
  async createProduct(payload) {
    const res = await http.post("/products", payload);
    return res.data.product;
  },
  async updateProduct(id, payload) {
    const res = await http.patch(`/products/${id}`, payload);
    return res.data.product;
  },
  async deleteProduct(id) {
    await http.delete(`/products/${id}`);
  },
};
