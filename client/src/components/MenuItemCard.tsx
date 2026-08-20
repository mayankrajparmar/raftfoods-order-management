import type { MenuItem } from "../types";

interface MenuItemCardProps {
  item: MenuItem;
  /** How many of this item are currently in the cart. 0 means "not in the cart". */
  quantity: number;
  onAdd: (item: MenuItem) => void;
  onRemoveOne: (item: MenuItem) => void;
}

/**
 * The footer control is quantity-aware: an item that isn't in the cart shows
 * "Add to cart", and once it is in the cart the button is replaced by a
 * stepper. Stepping the last unit down removes the line, so the card falls
 * back to "Add to cart" - the menu always mirrors the cart's real state.
 */
export function MenuItemCard({ item, quantity, onAdd, onRemoveOne }: MenuItemCardProps) {
  const inCart = quantity > 0;

  return (
    <article className="menu-card">
      <div className="menu-card__image-wrap">
        <img src={item.image} alt="" loading="lazy" />
      </div>
      <div className="menu-card__body">
        <h3 className="menu-card__name">{item.name}</h3>
        <p className="menu-card__desc">{item.description}</p>
        <div className="menu-card__footer">
          <span className="menu-card__price mono">${item.price.toFixed(2)}</span>

          {inCart ? (
            <div className="menu-stepper" aria-label={`Quantity of ${item.name}`}>
              <button
                className="menu-stepper__button"
                onClick={() => onRemoveOne(item)}
                aria-label={`Decrease quantity of ${item.name}`}
              >
                &minus;
              </button>
              <span className="menu-stepper__value mono" aria-live="polite">
                {quantity}
              </span>
              <button
                className="menu-stepper__button"
                onClick={() => onAdd(item)}
                aria-label={`Increase quantity of ${item.name}`}
              >
                +
              </button>
            </div>
          ) : (
            <button className="add-button" onClick={() => onAdd(item)}>
              Add to cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
