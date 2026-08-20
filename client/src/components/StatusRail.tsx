import { ORDER_STATUS_LABELS, ORDER_STATUS_SEQUENCE } from "../types";
import type { Order } from "../types";

interface StatusRailProps {
  order: Order;
}

export function StatusRail({ order }: StatusRailProps) {
  const currentIndex = ORDER_STATUS_SEQUENCE.indexOf(order.status);

  return (
    <div className="status-rail">
      {ORDER_STATUS_SEQUENCE.map((status, index) => {
        const isComplete = index < currentIndex;
        const isCurrent = index === currentIndex;
        const historyEntry = order.statusHistory.find((h) => h.status === status);
        const stateClass = isComplete ? "is-complete" : isCurrent ? "is-current" : "is-pending";

        return (
          <div className={`status-station ${stateClass}`} key={status}>
            <div className="status-station__track">
              <div className="status-station__dot" aria-hidden="true">
                {isComplete ? "✓" : index + 1}
              </div>
              {index < ORDER_STATUS_SEQUENCE.length - 1 && (
                <div className="status-station__line" />
              )}
            </div>
            <div className="status-station__body">
              <div className="status-station__label">{ORDER_STATUS_LABELS[status]}</div>
              {historyEntry && (
                <div className="status-station__time mono">
                  {new Date(historyEntry.at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
