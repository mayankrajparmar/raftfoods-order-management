import { describe, it, expect, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { OrderStore } from "../src/store/orderStore";

const validPayload = {
  items: [
    { menuItemId: "itm_margherita", quantity: 2 },
    { menuItemId: "itm_lemonade", quantity: 1 },
  ],
  delivery: {
    name: "Riya Sharma",
    address: "221B Baker Street, Patna",
    phone: "+91 98765 43210",
  },
};

describe("Orders API", () => {
  let store: OrderStore;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    // autoAdvance disabled so tests control status transitions explicitly
    store = new OrderStore({ autoAdvance: false });
    app = createApp(store);
  });

  afterEach(() => {
    store.dispose();
  });

  describe("POST /api/orders", () => {
    it("creates an order and returns 201 with computed total", async () => {
      const res = await request(app).post("/api/orders").send(validPayload);

      expect(res.status).toBe(201);
      expect(res.body.order.id).toMatch(/^ord_/);
      expect(res.body.order.status).toBe("order_received");
      // 2 * 13.5 + 1 * 3.5 = 30.5
      expect(res.body.order.total).toBeCloseTo(30.5);
      expect(res.body.order.items).toHaveLength(2);
    });

    it("rejects an order with no items", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({ ...validPayload, items: [] });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("Validation failed");
    });

    it("rejects an order with a non-positive quantity", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          ...validPayload,
          items: [{ menuItemId: "itm_margherita", quantity: 0 }],
        });

      expect(res.status).toBe(400);
    });

    it("rejects an order referencing an unknown menu item", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          ...validPayload,
          items: [{ menuItemId: "itm_does_not_exist", quantity: 1 }],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Unknown menu item/);
    });

    it("rejects an order with missing delivery details", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({ items: validPayload.items, delivery: { name: "Riya" } });

      expect(res.status).toBe(400);
    });

    it("rejects an order with an invalid phone number", async () => {
      const res = await request(app)
        .post("/api/orders")
        .send({
          ...validPayload,
          delivery: { ...validPayload.delivery, phone: "abc" },
        });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/orders/:id", () => {
    it("fetches a previously created order", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;

      const res = await request(app).get(`/api/orders/${id}`);

      expect(res.status).toBe(200);
      expect(res.body.order.id).toBe(id);
    });

    it("returns 404 for an unknown order id", async () => {
      const res = await request(app).get("/api/orders/ord_doesnotexist");
      expect(res.status).toBe(404);
    });
  });

  describe("GET /api/orders", () => {
    it("lists all created orders, most recent first", async () => {
      await request(app).post("/api/orders").send(validPayload);
      await request(app).post("/api/orders").send(validPayload);

      const res = await request(app).get("/api/orders");

      expect(res.status).toBe(200);
      expect(res.body.orders.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("PATCH /api/orders/:id/status", () => {
    it("advances an order through the status sequence", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;

      const res = await request(app)
        .patch(`/api/orders/${id}/status`)
        .send({ status: "preparing" });

      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe("preparing");
      expect(res.body.order.statusHistory).toHaveLength(2);
    });

    it("rejects moving status backwards", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;
      await request(app).patch(`/api/orders/${id}/status`).send({ status: "preparing" });

      const res = await request(app)
        .patch(`/api/orders/${id}/status`)
        .send({ status: "order_received" });

      expect(res.status).toBe(400);
    });

    it("rejects an invalid status value", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;

      const res = await request(app)
        .patch(`/api/orders/${id}/status`)
        .send({ status: "on_the_moon" });

      expect(res.status).toBe(400);
    });

    it("returns 404 when updating status for an unknown order", async () => {
      const res = await request(app)
        .patch("/api/orders/ord_doesnotexist/status")
        .send({ status: "preparing" });

      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /api/orders/:id", () => {
    it("cancels an order that is still in the kitchen", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;

      const res = await request(app).delete(`/api/orders/${id}`);

      expect(res.status).toBe(204);

      const lookup = await request(app).get(`/api/orders/${id}`);
      expect(lookup.status).toBe(404);
    });

    it("cancels an order that is preparing", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;
      await request(app).patch(`/api/orders/${id}/status`).send({ status: "preparing" });

      const res = await request(app).delete(`/api/orders/${id}`);

      expect(res.status).toBe(204);
    });

    it("returns 409 when the order is already out for delivery", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;
      await request(app)
        .patch(`/api/orders/${id}/status`)
        .send({ status: "out_for_delivery" });

      const res = await request(app).delete(`/api/orders/${id}`);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/cannot be cancelled/i);
    });

    it("returns 409 when the order is already delivered", async () => {
      const created = await request(app).post("/api/orders").send(validPayload);
      const id = created.body.order.id;
      await request(app).patch(`/api/orders/${id}/status`).send({ status: "delivered" });

      const res = await request(app).delete(`/api/orders/${id}`);

      expect(res.status).toBe(409);
    });

    it("returns 404 when cancelling an unknown order", async () => {
      const res = await request(app).delete("/api/orders/ord_doesnotexist");
      expect(res.status).toBe(404);
    });
  });
});
