import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CartProvider, useCart } from "./CartContext";
import type { MenuItem } from "../types";

const pizza: MenuItem = {
  id: "itm_margherita",
  name: "Margherita Pizza",
  description: "Tomato, mozzarella, basil.",
  price: 13.5,
  image: "https://example.com/pizza.jpg",
  category: "pizza",
};

const drink: MenuItem = {
  id: "itm_lemonade",
  name: "Fresh Lemonade",
  description: "Lemon, mint, cane sugar.",
  price: 3.5,
  image: "https://example.com/lemonade.jpg",
  category: "drinks",
};

/** Minimal harness that exposes cart state and actions as testable DOM. */
function CartHarness() {
  const {
    lines,
    addItem,
    setQuantity,
    removeItem,
    decrementItem,
    quantityOf,
    clear,
    itemCount,
    subtotal,
  } = useCart();

  return (
    <div>
      <span data-testid="count">{itemCount}</span>
      <span data-testid="subtotal">{subtotal.toFixed(2)}</span>
      <span data-testid="lines">{lines.length}</span>
      <button onClick={() => addItem(pizza)}>add pizza</button>
      <button onClick={() => addItem(drink)}>add drink</button>
      <button onClick={() => setQuantity(pizza.id, 5)}>set pizza 5</button>
      <button onClick={() => setQuantity(pizza.id, 0)}>set pizza 0</button>
      <span data-testid="pizza-qty">{quantityOf(pizza.id)}</span>
      <button onClick={() => removeItem(pizza.id)}>remove pizza</button>
      <button onClick={() => decrementItem(pizza.id)}>decrement pizza</button>
      <button onClick={clear}>clear</button>
    </div>
  );
}

function renderCart() {
  return render(
    <CartProvider>
      <CartHarness />
    </CartProvider>
  );
}

describe("CartContext", () => {
  it("starts empty", () => {
    renderCart();
    expect(screen.getByTestId("count")).toHaveTextContent("0");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("0.00");
  });

  it("adds an item to the cart", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));

    expect(screen.getByTestId("count")).toHaveTextContent("1");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("13.50");
  });

  it("increments quantity instead of duplicating an existing line", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("add pizza"));

    expect(screen.getByTestId("lines")).toHaveTextContent("1");
    expect(screen.getByTestId("count")).toHaveTextContent("2");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("27.00");
  });

  it("computes a subtotal across multiple distinct items", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("add drink"));

    expect(screen.getByTestId("subtotal")).toHaveTextContent("17.00");
  });

  it("updates the quantity of a line", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("set pizza 5"));

    expect(screen.getByTestId("count")).toHaveTextContent("5");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("67.50");
  });

  it("removes the line when quantity drops to zero", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("set pizza 0"));

    expect(screen.getByTestId("lines")).toHaveTextContent("0");
  });

  it("removes an item explicitly", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("add drink"));
    await user.click(screen.getByText("remove pizza"));

    expect(screen.getByTestId("lines")).toHaveTextContent("1");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("3.50");
  });

  it("clears the cart", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("add drink"));
    await user.click(screen.getByText("clear"));

    expect(screen.getByTestId("count")).toHaveTextContent("0");
    expect(screen.getByTestId("lines")).toHaveTextContent("0");
  });

  it("reports the quantity of an item, and 0 when it isn't in the cart", async () => {
    const user = userEvent.setup();
    renderCart();

    expect(screen.getByTestId("pizza-qty")).toHaveTextContent("0");

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("add pizza"));

    expect(screen.getByTestId("pizza-qty")).toHaveTextContent("2");
  });

  it("decrements a line by one without removing it while more than one remains", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("decrement pizza"));

    expect(screen.getByTestId("pizza-qty")).toHaveTextContent("2");
    expect(screen.getByTestId("lines")).toHaveTextContent("1");
  });

  it("drops the line entirely when the last unit is decremented", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add pizza"));
    await user.click(screen.getByText("decrement pizza"));

    expect(screen.getByTestId("pizza-qty")).toHaveTextContent("0");
    expect(screen.getByTestId("lines")).toHaveTextContent("0");
    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });

  it("ignores a decrement for an item that isn't in the cart", async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByText("add drink"));
    await user.click(screen.getByText("decrement pizza"));

    expect(screen.getByTestId("lines")).toHaveTextContent("1");
    expect(screen.getByTestId("subtotal")).toHaveTextContent("3.50");
  });
});
