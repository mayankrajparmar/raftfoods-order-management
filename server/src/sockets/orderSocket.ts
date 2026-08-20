import { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { OrderStore } from "../store/orderStore";
import { Order } from "../types";

const orderRoom = (orderId: string) => `order:${orderId}`;

/**
 * Wires the OrderStore's change events to Socket.io rooms, one room per
 * order. Clients join the room for the order they're tracking and receive
 * "order:update" events pushed whenever that order's status changes -
 * no polling required.
 */
export function attachOrderSocket(httpServer: HttpServer, store: OrderStore) {
  // Sockets use the same origin allowlist as the REST API - locking down one
  // transport but leaving the other open would defeat the purpose.
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",")
    .map((o) => o.trim())
    .filter(Boolean) ?? ["http://localhost:5173", "http://localhost:4173"];

  const io = new SocketIOServer(httpServer, {
    cors: { origin: allowedOrigins },
  });

  io.on("connection", (socket) => {
    socket.on("order:subscribe", (orderId: string) => {
      socket.join(orderRoom(orderId));
    });

    socket.on("order:unsubscribe", (orderId: string) => {
      socket.leave(orderRoom(orderId));
    });
  });

  const handleUpdate = (order: Order) => {
    io.to(orderRoom(order.id)).emit("order:update", order);
  };

  store.on("order:update", handleUpdate);

  return io;
}
