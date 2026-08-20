import { useEffect, useMemo, useState } from "react";
import type { MenuItem } from "../types";
import { api, ApiError } from "../api/client";
import { useCart } from "../context/CartContext";
import { MenuGrid } from "../components/MenuGrid";
import { useSlowLoad } from "../hooks/useSlowLoad";

export function MenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { lines, addItem, decrementItem } = useCart();
  const wakingUp = useSlowLoad(loading);

  // Menu cards need to know what's already in the cart so they can render a
  // stepper instead of "Add to cart". A lookup map keeps that O(1) per card.
  const quantities = useMemo(
    () => Object.fromEntries(lines.map((l) => [l.menuItem.id, l.quantity])),
    [lines]
  );

  useEffect(() => {
    api
      .getMenu()
      .then((res) => setItems(res.items))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load the menu.")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container">
      <section className="hero">
        <span className="hero__eyebrow">Tonight's Board</span>
        <h1>Order what's firing on the line right now.</h1>
        <p>
          Every dish below is made to order. Add what you're craving, check out, and
          watch your ticket move down the line in real time.
        </p>
      </section>

      {loading && (
        <p className="state-message">
          {wakingUp
            ? "Waking up the kitchen - the API sleeps on free hosting, so this first load can take up to a minute."
            : "Loading the board..."}
        </p>
      )}
      {error && <p className="state-message">{error}</p>}
      {!loading && !error && (
        <MenuGrid
          items={items}
          quantities={quantities}
          onAdd={addItem}
          onRemoveOne={(item) => decrementItem(item.id)}
        />
      )}
    </div>
  );
}
