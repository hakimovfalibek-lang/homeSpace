import { http } from "./http.js";

export const adminService = {
  async getDashboard() {
    const res = await http.get("/admin/dashboard");
    return res.data;
  },
  async getUsers(params = {}) {
    const res = await http.get("/admin/users", params);
    return res.data;
  },
  async getSellers(params = {}) {
    const res = await http.get("/admin/sellers", params);
    return res.data;
  },
  async getProducts(params = {}) {
    const res = await http.get("/admin/products", params);
    return res.data;
  },
  async getOrders(params = {}) {
    const res = await http.get("/admin/orders", params);
    return res.data;
  },
  async updateUserRole(id, role) {
    const res = await http.patch(`/admin/users/${id}`, { role });
    return res.data.user;
  },
  async deleteUser(id) {
    await http.delete(`/admin/users/${id}`);
  },
};
