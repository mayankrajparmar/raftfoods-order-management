import { Link, useParams } from "react-router-dom";
import { useOrderSocket } from "../hooks/useOrderSocket";
import { StatusRail } from "../components/StatusRail";
import { CancelOrderButton } from "../components/CancelOrderButton";
import { useSlowLoad } from "../hooks/useSlowLoad";
import { ORDER_STATUS_LABELS } from "../types";

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { order, loading, error, isLive } = useOrderSocket(orderId);
  const wakingUp = useSlowLoad(loading);

  if (loading) {
    return (
      <p className="state-message">
        {wakingUp
          ? "Waking up the kitchen - the API sleeps on free hosting, so this first load can take up to a minute."
          : "Finding your ticket..."}
      </p>
    );
  }

  if (error || !order) {
    return (
      <p className="state-message">
        {error ?? "We couldn't find that order."}{" "}
        <Link to="/">Back to the board</Link>
      </p>
    );
  }

  return (
    <div className="tracker-page">
      <div className="tracker-ticket">
        <div className="tracker-ticket__header">
          <div className="tracker-ticket__eyebrow">Ticket</div>
          <div className="tracker-ticket__id">{order.id.replace("ord_", "#")}</div>
          <div className={`live-indicator ${isLive ? "" : "live-indicator--offline"}`}>
            <span className="live-dot" aria-hidden="true" />
            {isLive ? "Live updates on" : "Reconnecting"}
          </div>
        </div>

        <div className="ticket-perforation" aria-hidden="true" />

        <div aria-live="polite" className="visually-hidden">
          Order status: {ORDER_STATUS_LABELS[order.status]}
        </div>

        <StatusRail order={order} />

        <div className="tracker-ticket__items">
          <h3>Delivering to</h3>
          <p className="mono" style={{ fontSize: "0.85rem", color: "var(--steam-dark)" }}>
            {order.delivery.name}
            <br />
            {order.delivery.address}
            <br />
            {order.delivery.phone}
          </p>
        </div>

        <div className="tracker-ticket__items">
          <h3>Items</h3>
          {order.items.map((item) => (
            <div className="order-summary-line" key={item.menuItemId}>
              <span>
                {item.quantity} &times; {item.name}
              </span>
              <span>${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <div className="tracker-ticket__total">
            <span>Total</span>
            <span>${order.total.toFixed(2)}</span>
          </div>
        </div>
        <CancelOrderButton order={order} />
      </div>

      <p className="state-message">
        <Link to="/">Order something else</Link>
      </p>
    </div>
  );
}
