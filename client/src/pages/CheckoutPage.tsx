import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { CheckoutForm } from "../components/CheckoutForm";
import { api, ApiError } from "../api/client";
import type { DeliveryDetails } from "../types";

export function CheckoutPage() {
  const { lines, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (lines.length === 0) {
    return (
      <div className="container">
        <p className="state-message">
          Your cart is empty. <Link to="/">Head back to the board</Link> to add something.
        </p>
      </div>
    );
  }

  const handleSubmit = async (delivery: DeliveryDetails) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { order } = await api.createOrder({
        items: lines.map((l) => ({ menuItemId: l.menuItem.id, quantity: l.quantity })),
        delivery,
      });
      clear();
      navigate(`/track/${order.id}`);
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : "Could not place the order. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-page">
      <h1 style={{ marginBottom: "1.5rem" }}>Checkout</h1>
      <div className="ticket-card" style={{ marginBottom: "1.5rem" }}>
        <div className="ticket-card__body">
          <h3 style={{ marginBottom: "0.75rem" }}>Order summary</h3>
          {lines.map((line) => (
            <div className="order-summary-line" key={line.menuItem.id}>
              <span>
                {line.quantity} &times; {line.menuItem.name}
              </span>
              <span>${(line.menuItem.price * line.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="order-summary-line" style={{ fontWeight: 700, marginTop: "0.5rem" }}>
            <span>Total</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="ticket-card">
        <div className="ticket-card__body">
          <h3 style={{ marginBottom: "1rem" }}>Delivery details</h3>
          <CheckoutForm
            onSubmit={handleSubmit}
            submitting={submitting}
            submitError={submitError}
          />
        </div>
      </div>
    </div>
  );
}
