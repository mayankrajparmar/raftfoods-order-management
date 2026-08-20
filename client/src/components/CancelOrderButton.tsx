import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../api/client";
import type { Order } from "../types";

interface CancelOrderButtonProps {
  order: Order;
}

/**
 * Cancelling is only offered while the order is still in the kitchen. The
 * server enforces the same rule with a 409 - this is the UX half of it, so
 * the user never sees an action that's going to be rejected.
 */
export function CancelOrderButton({ order }: CancelOrderButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const cancellable = order.status === "order_received" || order.status === "preparing";

  if (!cancellable) {
    return (
      <p className="cancel-note">
        This order is on its way and can no longer be cancelled here.
      </p>
    );
  }

  const handleCancel = async () => {
    setCancelling(true);
    setError(null);
    try {
      await api.cancelOrder(order.id);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not cancel the order."
      );
      setCancelling(false);
      setConfirming(false);
    }
  };

  return (
    <div className="cancel-block">
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {confirming ? (
        <div className="cancel-confirm">
          <p>Cancel this order? This can't be undone.</p>
          <div className="cancel-confirm__actions">
            <button
              className="danger-button"
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? "Cancelling..." : "Yes, cancel order"}
            </button>
            <button
              className="ghost-button"
              onClick={() => setConfirming(false)}
              disabled={cancelling}
            >
              Keep order
            </button>
          </div>
        </div>
      ) : (
        <button className="ghost-button" onClick={() => setConfirming(true)}>
          Cancel order
        </button>
      )}
    </div>
  );
}
