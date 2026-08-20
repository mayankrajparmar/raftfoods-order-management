import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MenuGrid } from "./MenuGrid";
import type { MenuItem } from "../types";

const items: MenuItem[] = [
  {
    id: "itm_margherita",
    name: "Margherita Pizza",
    description: "Tomato, mozzarella, basil.",
    price: 13.5,
    image: "https://example.com/a.jpg",
    category: "pizza",
  },
  {
    id: "itm_classic_burger",
    name: "Classic Smash Burger",
    description: "Two patties, house sauce.",
    price: 11.75,
    image: "https://example.com/b.jpg",
    category: "burger",
  },
  {
    id: "itm_fries",
    name: "Truffle Parmesan Fries",
    description: "Hand-cut, truffle oil.",
    price: 6.5,
    image: "https://example.com/c.jpg",
    category: "sides",
  },
];

describe("MenuGrid", () => {
  it("renders each menu item with its name, description and price", () => {
    render(<MenuGrid items={items} quantities={{}} onAdd={vi.fn()} onRemoveOne={vi.fn()} />);

    expect(screen.getByText("Margherita Pizza")).toBeInTheDocument();
    expect(screen.getByText("Tomato, mozzarella, basil.")).toBeInTheDocument();
    expect(screen.getByText("$13.50")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Add to cart" })).toHaveLength(3);
  });

  it("calls onAdd with the correct item when Add to cart is clicked", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<MenuGrid items={items} quantities={{}} onAdd={onAdd} onRemoveOne={vi.fn()} />);

    const buttons = screen.getAllByRole("button", { name: "Add to cart" });
    await user.click(buttons[0]);

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(items[0]);
  });

  it("filters the board by category", async () => {
    const user = userEvent.setup();
    render(<MenuGrid items={items} quantities={{}} onAdd={vi.fn()} onRemoveOne={vi.fn()} />);

    await user.click(screen.getByRole("tab", { name: "Burgers" }));

    expect(screen.getByText("Classic Smash Burger")).toBeInTheDocument();
    expect(screen.queryByText("Margherita Pizza")).not.toBeInTheDocument();
  });

  it("restores the full board when 'Full Board' is selected again", async () => {
    const user = userEvent.setup();
    render(<MenuGrid items={items} quantities={{}} onAdd={vi.fn()} onRemoveOne={vi.fn()} />);

    await user.click(screen.getByRole("tab", { name: "Sides" }));
    await user.click(screen.getByRole("tab", { name: "Full Board" }));

    expect(screen.getAllByRole("button", { name: "Add to cart" })).toHaveLength(3);
  });

  it("swaps 'Add to cart' for a quantity stepper once the item is in the cart", () => {
    render(
      <MenuGrid
        items={items}
        quantities={{ itm_margherita: 2 }}
        onAdd={vi.fn()}
        onRemoveOne={vi.fn()}
      />
    );

    // The item in the cart shows the stepper instead of the add button...
    expect(
      screen.getByRole("button", { name: "Increase quantity of Margherita Pizza" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Decrease quantity of Margherita Pizza" })
    ).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();

    // ...while the other two items still offer "Add to cart".
    expect(screen.getAllByRole("button", { name: "Add to cart" })).toHaveLength(2);
  });

  it("calls onAdd when the stepper's + is clicked", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(
      <MenuGrid
        items={items}
        quantities={{ itm_margherita: 1 }}
        onAdd={onAdd}
        onRemoveOne={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Increase quantity of Margherita Pizza" })
    );

    expect(onAdd).toHaveBeenCalledWith(items[0]);
  });

  it("calls onRemoveOne when the stepper's - is clicked", async () => {
    const user = userEvent.setup();
    const onRemoveOne = vi.fn();
    render(
      <MenuGrid
        items={items}
        quantities={{ itm_margherita: 1 }}
        onAdd={vi.fn()}
        onRemoveOne={onRemoveOne}
      />
    );

    await user.click(
      screen.getByRole("button", { name: "Decrease quantity of Margherita Pizza" })
    );

    expect(onRemoveOne).toHaveBeenCalledWith(items[0]);
  });

  it("keeps each card's stepper independent of the others", () => {
    render(
      <MenuGrid
        items={items}
        quantities={{ itm_margherita: 3, itm_fries: 1 }}
        onAdd={vi.fn()}
        onRemoveOne={vi.fn()}
      />
    );

    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    // Only the burger, which isn't in the cart, still shows the add button.
    expect(screen.getAllByRole("button", { name: "Add to cart" })).toHaveLength(1);
  });
});
