import { http } from "./http.js";

export const orderService = {
  /** payload: { shipping: { fullName, phone, city, address, notes }, paymentMethod } */
  async createOrder(payload) {
    const res = await http.post("/orders", payload);
    return res.data.order;
  },
  async getOrders() {
    const res = await http.get("/orders");
    return res.data.orders;
  },
  async getOrder(id) {
    const res = await http.get(`/orders/${id}`);
    return res.data.order;
  },
  async updateStatus(id, status) {
    const res = await http.patch(`/orders/${id}/status`, { status });
    return res.data.order;
  },
};
