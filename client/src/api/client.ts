import type { DeliveryDetails, MenuItem, Order } from "../types";

export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Content-Type is only sent when there is a body to describe. Attaching it
  // to a bodyless GET would disqualify the request from being a CORS "simple
  // request", forcing the browser into an extra preflight round-trip before
  // every read.
  const headers: HeadersInit = init?.body
    ? { "Content-Type": "application/json", ...init?.headers }
    : { ...init?.headers };

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });

  // 204 responses carry no body, so parsing them as JSON would throw.
  if (res.status === 204) {
    if (!res.ok) throw new ApiError("Request failed", res.status);
    return undefined as T;
  }

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(body.error ?? "Request failed", res.status, body.details);
  }

  return body as T;
}

export const api = {
  getMenu: () => request<{ items: MenuItem[] }>("/api/menu"),

  createOrder: (payload: {
    items: { menuItemId: string; quantity: number }[];
    delivery: DeliveryDetails;
  }) =>
    request<{ order: Order }>("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getOrder: (id: string) => request<{ order: Order }>(`/api/orders/${id}`),

  cancelOrder: (id: string) =>
    request<void>(`/api/orders/${id}`, { method: "DELETE" }),
};
