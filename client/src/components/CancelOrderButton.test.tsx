import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { CancelOrderButton } from "./CancelOrderButton";
import type { Order, OrderStatus } from "../types";

function makeOrder(status: OrderStatus): Order {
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
    statusHistory: [{ status: "order_received", at: now }],
  };
}

function renderButton(status: OrderStatus) {
  return render(
    <MemoryRouter>
      <CancelOrderButton order={makeOrder(status)} />
    </MemoryRouter>
  );
}

describe("CancelOrderButton", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("offers cancellation while the order is still received", () => {
    renderButton("order_received");
    expect(screen.getByRole("button", { name: "Cancel order" })).toBeInTheDocument();
  });

  it("offers cancellation while the order is preparing", () => {
    renderButton("preparing");
    expect(screen.getByRole("button", { name: "Cancel order" })).toBeInTheDocument();
  });

  it("hides cancellation once the order is out for delivery", () => {
    renderButton("out_for_delivery");
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
    expect(screen.getByText(/no longer be cancelled/i)).toBeInTheDocument();
  });

  it("hides cancellation once the order is delivered", () => {
    renderButton("delivered");
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
  });

  it("asks for confirmation before cancelling", async () => {
    const user = userEvent.setup();
    renderButton("order_received");

    await user.click(screen.getByRole("button", { name: "Cancel order" }));

    expect(screen.getByText(/can't be undone/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes, cancel order" })).toBeInTheDocument();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("backs out of the confirmation without calling the API", async () => {
    const user = userEvent.setup();
    renderButton("order_received");

    await user.click(screen.getByRole("button", { name: "Cancel order" }));
    await user.click(screen.getByRole("button", { name: "Keep order" }));

    expect(screen.getByRole("button", { name: "Cancel order" })).toBeInTheDocument();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("calls the delete endpoint once confirmed", async () => {
    const user = userEvent.setup();
    vi.mocked(globalThis.fetch).mockResolvedValue({
      ok: true,
      status: 204,
    } as unknown as Response);

    renderButton("order_received");
    await user.click(screen.getByRole("button", { name: "Cancel order" }));
    await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/orders/ord_test1234"),
      expect.objectContaining({ method: "DELETE" })
    );
  });

  it("surfaces a server rejection to the user", async () => {
    const user = userEvent.setup();
    vi.mocked(globalThis.fetch).mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: "Order cannot be cancelled once its status is \"out_for_delivery\"." }),
    } as unknown as Response);

    renderButton("order_received");
    await user.click(screen.getByRole("button", { name: "Cancel order" }));
    await user.click(screen.getByRole("button", { name: "Yes, cancel order" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/cannot be cancelled/i);
  });
});
