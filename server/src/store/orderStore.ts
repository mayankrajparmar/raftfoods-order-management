import { EventEmitter } from "node:events";
import { randomUUID } from "node:crypto";
import {
  CreateOrderInput,
  Order,
  ORDER_STATUS_SEQUENCE,
  OrderStatus,
} from "../types";
import { MENU_ITEMS } from "../data/menu";

export class OrderNotFoundError extends Error {
  constructor(id: string) {
    super(`Order ${id} not found`);
    this.name = "OrderNotFoundError";
  }
}

export class InvalidOrderItemsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidOrderItemsError";
  }
}

export class OrderNotCancellableError extends Error {
  constructor(status: string) {
    super(`Order cannot be cancelled once its status is "${status}".`);
    this.name = "OrderNotCancellableError";
  }
}

interface OrderStoreOptions {
  /** Auto-advance order status on a timer, simulating a kitchen. Disable in tests. */
  autoAdvance?: boolean;
  /** Ms between automatic status advances. */
  autoAdvanceIntervalMs?: number;
}

/**
 * In-memory order store. Owns the order status state machine and emits
 * "order:update" whenever an order changes, so the socket layer (or tests)
 * can react without the store knowing anything about HTTP or sockets.
 */
export class OrderStore extends EventEmitter {
  private orders = new Map<string, Order>();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private autoAdvance: boolean;
  private autoAdvanceIntervalMs: number;

  constructor(options: OrderStoreOptions = {}) {
    super();
    this.autoAdvance = options.autoAdvance ?? true;
    this.autoAdvanceIntervalMs = options.autoAdvanceIntervalMs ?? 5000;
  }

  createOrder(input: CreateOrderInput): Order {
    if (!input.items || input.items.length === 0) {
      throw new InvalidOrderItemsError("Order must contain at least one item.");
    }

    const lineItems = input.items.map(({ menuItemId, quantity }) => {
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new InvalidOrderItemsError(
          `Quantity for ${menuItemId} must be a positive integer.`
        );
      }
      const menuItem = MENU_ITEMS.find((m) => m.id === menuItemId);
      if (!menuItem) {
        throw new InvalidOrderItemsError(`Unknown menu item: ${menuItemId}`);
      }
      return {
        menuItemId,
        name: menuItem.name,
        price: menuItem.price,
        quantity,
      };
    });

    const total = lineItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const now = new Date().toISOString();
    const order: Order = {
      id: `ord_${randomUUID().slice(0, 8)}`,
      items: lineItems,
      total: Math.round(total * 100) / 100,
      delivery: input.delivery,
      status: "order_received",
      createdAt: now,
      updatedAt: now,
      statusHistory: [{ status: "order_received", at: now }],
    };

    this.orders.set(order.id, order);
    this.emit("order:update", order);

    if (this.autoAdvance) {
      this.scheduleNextAdvance(order.id);
    }

    return order;
  }

  getOrder(id: string): Order {
    const order = this.orders.get(id);
    if (!order) throw new OrderNotFoundError(id);
    return order;
  }

  listOrders(): Order[] {
    return Array.from(this.orders.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  /** Manually move an order to a specific status (used by tests and optional admin override). */
  setStatus(id: string, status: OrderStatus): Order {
    const order = this.getOrder(id);
    const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(order.status);
    const targetIndex = ORDER_STATUS_SEQUENCE.indexOf(status);

    if (targetIndex < currentIndex) {
      throw new InvalidOrderItemsError(
        `Cannot move order status backwards from ${order.status} to ${status}.`
      );
    }

    order.status = status;
    order.updatedAt = new Date().toISOString();
    order.statusHistory.push({ status, at: order.updatedAt });
    this.emit("order:update", order);

    this.clearTimer(id);
    if (this.autoAdvance && status !== "delivered") {
      this.scheduleNextAdvance(id);
    }

    return order;
  }

  /**
   * Cancel and remove an order. Only allowed while the order is still in the
   * kitchen - once a driver has it, cancelling is a support problem, not an
   * API call, so we reject it rather than silently deleting a live delivery.
   */
  cancelOrder(id: string): void {
    const order = this.getOrder(id);

    if (order.status === "out_for_delivery" || order.status === "delivered") {
      throw new OrderNotCancellableError(order.status);
    }

    this.clearTimer(id);
    this.orders.delete(id);
    this.emit("order:cancelled", id);
  }

  /** Advance to the next status in the sequence, if any remain. */
  advanceStatus(id: string): Order {
    const order = this.getOrder(id);
    const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(order.status);
    const nextStatus = ORDER_STATUS_SEQUENCE[currentIndex + 1];
    if (!nextStatus) return order; // already delivered
    return this.setStatus(id, nextStatus);
  }

  private scheduleNextAdvance(id: string) {
    this.clearTimer(id);
    const timer = setTimeout(() => {
      try {
        this.advanceStatus(id);
      } catch {
        // Order may have been removed; ignore.
      }
    }, this.autoAdvanceIntervalMs);
    // Don't let this timer keep the process alive on its own.
    if (typeof timer.unref === "function") timer.unref();
    this.timers.set(id, timer);
  }

  private clearTimer(id: string) {
    const existing = this.timers.get(id);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(id);
    }
  }

  /** For tests: stop all pending timers so the process can exit cleanly. */
  dispose() {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }
}
