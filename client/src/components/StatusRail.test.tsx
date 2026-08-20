import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { StatusRail } from "./StatusRail";
import type { Order, OrderStatus } from "../types";

function makeOrder(status: OrderStatus, history: OrderStatus[]): Order {
  const now = new Date().toISOString();
  return {
    id: "ord_test1234",
    items: [
      { menuItemId: "itm_margherita", name: "Margherita Pizza", price: 13.5, quantity: 1 },
    ],
    total: 13.5,
    delivery: { name: "Test User", address: "1 Test Lane", phone: "9999999999" },
    status,
    createdAt: now,
    updatedAt: now,
    statusHistory: history.map((s) => ({ status: s, at: now })),
  };
}

describe("StatusRail", () => {
  it("renders every stage of the order lifecycle", () => {
    render(<StatusRail order={makeOrder("order_received", ["order_received"])} />);

    expect(screen.getByText("Order Received")).toBeInTheDocument();
    expect(screen.getByText("Preparing")).toBeInTheDocument();
    expect(screen.getByText("Out for Delivery")).toBeInTheDocument();
    expect(screen.getByText("Delivered")).toBeInTheDocument();
  });

  it("marks the current status and completes the ones before it", () => {
    const { container } = render(
      <StatusRail order={makeOrder("out_for_delivery", ["order_received", "preparing", "out_for_delivery"])} />
    );

    expect(container.querySelectorAll(".status-station.is-complete")).toHaveLength(2);
    expect(container.querySelectorAll(".status-station.is-current")).toHaveLength(1);
    expect(container.querySelectorAll(".status-station.is-pending")).toHaveLength(1);
  });

  it("shows no completed stages for a brand new order", () => {
    const { container } = render(
      <StatusRail order={makeOrder("order_received", ["order_received"])} />
    );

    expect(container.querySelectorAll(".status-station.is-complete")).toHaveLength(0);
    expect(container.querySelectorAll(".status-station.is-pending")).toHaveLength(3);
  });

  it("marks every stage complete or current once delivered", () => {
    const { container } = render(
      <StatusRail
        order={makeOrder("delivered", [
          "order_received",
          "preparing",
          "out_for_delivery",
          "delivered",
        ])}
      />
    );

    expect(container.querySelectorAll(".status-station.is-pending")).toHaveLength(0);
    expect(container.querySelectorAll(".status-station.is-complete")).toHaveLength(3);
  });

  it("shows a timestamp for stages the order has reached", () => {
    render(<StatusRail order={makeOrder("preparing", ["order_received", "preparing"])} />);

    // Two history entries -> two rendered timestamps
    const times = document.querySelectorAll(".status-station__time");
    expect(times).toHaveLength(2);
  });
});
