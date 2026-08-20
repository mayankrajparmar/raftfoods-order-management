import { Router } from "express";
import {
  OrderStore,
  OrderNotFoundError,
  InvalidOrderItemsError,
  OrderNotCancellableError,
} from "../store/orderStore";
import { createOrderSchema, updateStatusSchema } from "../validation/schemas";

export function ordersRouter(store: OrderStore): Router {
  const router = Router();

  // GET /api/orders - list all orders
  router.get("/", (_req, res) => {
    res.json({ orders: store.listOrders() });
  });

  // POST /api/orders - place a new order
  router.post("/", (req, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parsed.error.flatten(),
      });
    }

    try {
      const order = store.createOrder(parsed.data);
      res.status(201).json({ order });
    } catch (err) {
      if (err instanceof InvalidOrderItemsError) {
        return res.status(400).json({ error: err.message });
      }
      throw err;
    }
  });

  // GET /api/orders/:id - fetch a single order
  router.get("/:id", (req, res) => {
    try {
      const order = store.getOrder(req.params.id);
      res.json({ order });
    } catch (err) {
      if (err instanceof OrderNotFoundError) {
        return res.status(404).json({ error: err.message });
      }
      throw err;
    }
  });

  // PATCH /api/orders/:id/status - update order status
  router.patch("/:id/status", (req, res) => {
    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: parsed.error.flatten(),
      });
    }

    try {
      const order = store.setStatus(req.params.id, parsed.data.status);
      res.json({ order });
    } catch (err) {
      if (err instanceof OrderNotFoundError) {
        return res.status(404).json({ error: err.message });
      }
      if (err instanceof InvalidOrderItemsError) {
        return res.status(400).json({ error: err.message });
      }
      throw err;
    }
  });

  // DELETE /api/orders/:id - cancel an order (only while still in the kitchen)
  router.delete("/:id", (req, res) => {
    try {
      store.cancelOrder(req.params.id);
      res.status(204).send();
    } catch (err) {
      if (err instanceof OrderNotFoundError) {
        return res.status(404).json({ error: err.message });
      }
      if (err instanceof OrderNotCancellableError) {
        // 409: the request is valid, but conflicts with the order's current state.
        return res.status(409).json({ error: err.message });
      }
      throw err;
    }
  });

  return router;
}
