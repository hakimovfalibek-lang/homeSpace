import axios from "axios";
import { demoRequest, resetDemoData } from "./demo/api.js";

/**
 * Central transport layer.
 *
 * - When VITE_API_URL is configured, every call goes to the real Express +
 *   Prisma backend (homespace/server) over axios with cookie credentials.
 * - When it is not configured (e.g. a static preview build with no server
 *   reachable), calls are routed to an in-browser adapter that faithfully
 *   emulates the HomeSpace REST contract (auth, products, cart, orders,
 *   seller + admin APIs) on a seeded, persisted dataset.
 *
 * Both paths return the exact same response shape: { success, data }.
 */

const BASE_URL = import.meta.env.VITE_API_URL;
export const IS_DEMO = !BASE_URL;

export class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const client = BASE_URL
  ? axios.create({ baseURL: BASE_URL, withCredentials: true })
  : null;

async function axiosRequest(method, url, body, params) {
  try {
    const res = await client.request({ method, url, data: body, params });
    return res.data;
  } catch (err) {
    if (err.response) {
      throw new ApiError(
        err.response.data?.message || "Request failed",
        err.response.status
      );
    }
    throw new ApiError("Network error — could not reach the HomeSpace API.", 0);
  }
}

export const http = {
  get: (url, params) =>
    IS_DEMO ? demoRequest("GET", url, null, params) : axiosRequest("GET", url, null, params),
  post: (url, body) =>
    IS_DEMO ? demoRequest("POST", url, body) : axiosRequest("POST", url, body),
  patch: (url, body) =>
    IS_DEMO ? demoRequest("PATCH", url, body) : axiosRequest("PATCH", url, body),
  delete: (url) =>
    IS_DEMO ? demoRequest("DELETE", url) : axiosRequest("DELETE", url),
};

export { resetDemoData };
