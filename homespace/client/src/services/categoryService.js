import { http } from "./http.js";

export const categoryService = {
  async getCategories() {
    const res = await http.get("/categories");
    return res.data.categories;
  },
  async getCategory(slug) {
    const res = await http.get(`/categories/${slug}`);
    return res.data.category;
  },
  async createCategory({ name, image }) {
    const res = await http.post("/categories", { name, image });
    return res.data.category;
  },
  async updateCategory(id, payload) {
    const res = await http.patch(`/categories/${id}`, payload);
    return res.data.category;
  },
  async deleteCategory(id) {
    await http.delete(`/categories/${id}`);
  },
};

export const sellerDirectoryService = {
  /** Public seller directory — used for the shop "seller" filter. */
  async getSellers() {
    const res = await http.get("/sellers");
    return res.data.sellers;
  },
};
