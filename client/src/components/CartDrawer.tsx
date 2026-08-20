import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";

interface CartDrawerProps {
  onClose: () => void;
}

export function CartDrawer({ onClose }: CartDrawerProps) {
  const { lines, setQuantity, removeItem, subtotal } = useCart();
  const navigate = useNavigate();

  const goToCheckout = () => {
    onClose();
    navigate("/checkout");
  };

  return (
    <>
      <div className="cart-overlay" onClick={onClose} />
      <aside className="cart-drawer" role="dialog" aria-label="Your cart">
        <div className="cart-drawer__header">
          <h2>Your Order</h2>
          <button className="cart-drawer__close" onClick={onClose} aria-label="Close cart">
            &times;
          </button>
        </div>
        <div className="ticket-perforation" aria-hidden="true" />

        {lines.length === 0 ? (
          <div className="cart-drawer__empty">
            Your cart is empty. Add something from the board.
          </div>
        ) : (
          <div className="cart-drawer__lines">
            {lines.map((line) => (
              <div className="cart-line" key={line.menuItem.id}>
                <span className="cart-line__name">{line.menuItem.name}</span>
                <span className="cart-line__price">
                  ${(line.menuItem.price * line.quantity).toFixed(2)}
                </span>
                <div className="cart-line__controls">
                  <button
                    className="qty-button"
                    onClick={() => setQuantity(line.menuItem.id, line.quantity - 1)}
                    aria-label={`Decrease quantity of ${line.menuItem.name}`}
                  >
                    &minus;
                  </button>
                  <span className="qty-value">{line.quantity}</span>
                  <button
                    className="qty-button"
                    onClick={() => setQuantity(line.menuItem.id, line.quantity + 1)}
                    aria-label={`Increase quantity of ${line.menuItem.name}`}
                  >
                    +
                  </button>
                  <button
                    className="remove-link"
                    onClick={() => removeItem(line.menuItem.id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="cart-drawer__footer">
          <div className="cart-drawer__subtotal">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <button
            className="primary-button"
            disabled={lines.length === 0}
            onClick={goToCheckout}
          >
            Checkout
          </button>
        </div>
      </aside>
    </>
  );
}
