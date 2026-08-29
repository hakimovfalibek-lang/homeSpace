import { http } from "./http.js";

export const authService = {
  async login(email, password) {
    const res = await http.post("/auth/login", { email, password });
    return res.data.user;
  },
  async register({ name, email, password }) {
    const res = await http.post("/auth/register", { name, email, password });
    return res.data.user;
  },
  async me() {
    const res = await http.get("/auth/me");
    return res.data.user;
  },
  async logout() {
    await http.post("/auth/logout");
  },
  async updateProfile({ name }) {
    const res = await http.patch("/auth/me", { name });
    return res.data.user;
  },
};
