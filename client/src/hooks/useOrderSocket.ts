import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import type { Order } from "../types";
import { API_BASE_URL, api, ApiError } from "../api/client";

interface UseOrderSocketResult {
  order: Order | null;
  loading: boolean;
  error: string | null;
  isLive: boolean; // true once the socket connection is confirmed
}

/**
 * Fetches an order once over REST, then subscribes to its room over
 * Socket.io so subsequent status changes arrive as push events instead
 * of being polled for.
 */
export function useOrderSocket(orderId: string | undefined): UseOrderSocketResult {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!orderId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .getOrder(orderId)
      .then(({ order }) => {
        if (!cancelled) setOrder(order);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load order");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const socket = io(API_BASE_URL, { transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsLive(true);
      socket.emit("order:subscribe", orderId);
    });

    socket.on("disconnect", () => setIsLive(false));

    socket.on("order:update", (updated: Order) => {
      if (updated.id === orderId) setOrder(updated);
    });

    return () => {
      cancelled = true;
      socket.emit("order:unsubscribe", orderId);
      socket.disconnect();
    };
  }, [orderId]);

  return { order, loading, error, isLive };
}
