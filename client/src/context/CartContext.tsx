import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { CartLine, MenuItem } from "../types";

interface CartContextValue {
  lines: CartLine[];
  addItem: (item: MenuItem) => void;
  removeItem: (menuItemId: string) => void;
  setQuantity: (menuItemId: string, quantity: number) => void;
  decrementItem: (menuItemId: string) => void;
  quantityOf: (menuItemId: string) => number;
  clear: () => void;
  itemCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);

  const addItem = (item: MenuItem) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.menuItem.id === item.id);
      if (existing) {
        return prev.map((l) =>
          l.menuItem.id === item.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const removeItem = (menuItemId: string) => {
    setLines((prev) => prev.filter((l) => l.menuItem.id !== menuItemId));
  };

  const setQuantity = (menuItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(menuItemId);
      return;
    }
    setLines((prev) =>
      prev.map((l) => (l.menuItem.id === menuItemId ? { ...l, quantity } : l))
    );
  };

  /**
   * Remove a single unit. Dropping to zero takes the line out of the cart
   * entirely, which is what lets the menu card fall back to "Add to cart".
   */
  const decrementItem = (menuItemId: string) => {
    const existing = lines.find((l) => l.menuItem.id === menuItemId);
    if (!existing) return;
    setQuantity(menuItemId, existing.quantity - 1);
  };

  const quantityOf = (menuItemId: string) =>
    lines.find((l) => l.menuItem.id === menuItemId)?.quantity ?? 0;

  const clear = () => setLines([]);

  const itemCount = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity, 0),
    [lines]
  );

  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity * l.menuItem.price, 0),
    [lines]
  );

  return (
    <CartContext.Provider
      value={{
        lines,
        addItem,
        removeItem,
        setQuantity,
        decrementItem,
        quantityOf,
        clear,
        itemCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
