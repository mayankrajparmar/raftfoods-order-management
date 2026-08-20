import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { OrderStore } from "../src/store/orderStore";

describe("Security middleware", () => {
  let store: OrderStore;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    store = new OrderStore({ autoAdvance: false });
    app = createApp(store);
  });

  afterEach(() => {
    store.dispose();
  });

  it("sets hardening headers on responses", async () => {
    const res = await request(app).get("/api/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBeDefined();
  });

  it("does not leak the Express fingerprint", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("rejects malformed JSON with a 400 rather than a 500", async () => {
    const res = await request(app)
      .post("/api/orders")
      .set("Content-Type", "application/json")
      .send("{ this is not json");

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/malformed json/i);
  });

  it("rejects an oversized request body", async () => {
    const huge = {
      items: [{ menuItemId: "itm_margherita", quantity: 1 }],
      delivery: {
        name: "x".repeat(20000),
        address: "1 Test Lane, Testville",
        phone: "9999999999",
      },
    };

    const res = await request(app).post("/api/orders").send(huge);

    expect(res.status).toBe(413);
  });

  it("returns 404 JSON for unknown routes instead of an HTML error page", async () => {
    const res = await request(app).get("/api/not-a-real-route");

    expect(res.status).toBe(404);
    expect(res.body.error).toBe("Not found");
  });

  it("allows requests from an allowlisted origin", async () => {
    const res = await request(app)
      .get("/api/menu")
      .set("Origin", "http://localhost:5173");

    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });

  it("does not grant CORS access to an unlisted origin", async () => {
    const res = await request(app)
      .get("/api/menu")
      .set("Origin", "https://evil.example.com");

    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
