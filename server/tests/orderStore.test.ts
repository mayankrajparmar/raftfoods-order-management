import { describe, it, expect, afterEach } from "vitest";
import { OrderStore } from "../src/store/orderStore";

const payload = {
  items: [{ menuItemId: "itm_classic_burger", quantity: 1 }],
  delivery: { name: "Dev User", address: "1 Test Lane, Testville", phone: "9999999999" },
};

describe("OrderStore", () => {
  let store: OrderStore;

  afterEach(() => {
    store?.dispose();
  });

  it("emits order:update when an order is created", () => {
    store = new OrderStore({ autoAdvance: false });
    const events: string[] = [];
    store.on("order:update", (order) => events.push(order.status));

    store.createOrder(payload);

    expect(events).toEqual(["order_received"]);
  });

  it("auto-advances status on a timer when enabled", async () => {
    store = new OrderStore({ autoAdvance: true, autoAdvanceIntervalMs: 10 });
    const order = store.createOrder(payload);

    await new Promise((resolve) => setTimeout(resolve, 30));

    const updated = store.getOrder(order.id);
    expect(updated.status).not.toBe("order_received");
  });

  it("does not advance past 'delivered'", () => {
    store = new OrderStore({ autoAdvance: false });
    const order = store.createOrder(payload);

    store.advanceStatus(order.id);
    store.advanceStatus(order.id);
    store.advanceStatus(order.id);
    const final = store.advanceStatus(order.id); // already delivered, should no-op

    expect(final.status).toBe("delivered");
  });
});
