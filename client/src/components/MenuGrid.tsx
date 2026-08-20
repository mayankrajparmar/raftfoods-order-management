import { useMemo, useState } from "react";
import type { MenuItem } from "../types";
import { MenuItemCard } from "./MenuItemCard";

interface MenuGridProps {
  items: MenuItem[];
  /** Cart quantities keyed by menu item id; missing ids mean "not in the cart". */
  quantities: Record<string, number>;
  onAdd: (item: MenuItem) => void;
  onRemoveOne: (item: MenuItem) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  all: "Full Board",
  pizza: "Pizza",
  burger: "Burgers",
  sides: "Sides",
  drinks: "Drinks",
  dessert: "Dessert",
};

export function MenuGrid({ items, quantities, onAdd, onRemoveOne }: MenuGridProps) {
  const [category, setCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const present = new Set(items.map((i) => i.category));
    return ["all", ...Array.from(present)];
  }, [items]);

  const filtered = useMemo(
    () => (category === "all" ? items : items.filter((i) => i.category === category)),
    [items, category]
  );

  return (
    <>
      <div className="category-tabs" role="tablist" aria-label="Menu categories">
        {categories.map((cat) => (
          <button
            key={cat}
            role="tab"
            aria-pressed={category === cat}
            className="category-tab"
            onClick={() => setCategory(cat)}
          >
            {CATEGORY_LABELS[cat] ?? cat}
          </button>
        ))}
      </div>

      <div className="menu-grid">
        {filtered.map((item) => (
          <MenuItemCard
            key={item.id}
            item={item}
            quantity={quantities[item.id] ?? 0}
            onAdd={onAdd}
            onRemoveOne={onRemoveOne}
          />
        ))}
      </div>
    </>
  );
}
