import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { OrderStore } from "../src/store/orderStore";

describe("GET /api/menu", () => {
  it("returns the list of menu items with required fields", async () => {
    const app = createApp(new OrderStore({ autoAdvance: false }));

    const res = await request(app).get("/api/menu");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThan(0);

    for (const item of res.body.items) {
      expect(item).toHaveProperty("id");
      expect(item).toHaveProperty("name");
      expect(item).toHaveProperty("description");
      expect(item).toHaveProperty("price");
      expect(item).toHaveProperty("image");
    }
  });
});
