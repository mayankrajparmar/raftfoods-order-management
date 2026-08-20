export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number; // in dollars, e.g. 12.99
  image: string; // URL
  category: "pizza" | "burger" | "sides" | "drinks" | "dessert";
}

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export type OrderStatus =
  | "order_received"
  | "preparing"
  | "out_for_delivery"
  | "delivered";

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  "order_received",
  "preparing",
  "out_for_delivery",
  "delivered",
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  order_received: "Order Received",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
};

export interface DeliveryDetails {
  name: string;
  address: string;
  phone: string;
}

export interface Order {
  id: string;
  items: OrderLineItem[];
  total: number;
  delivery: DeliveryDetails;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  statusHistory: { status: OrderStatus; at: string }[];
}

export interface CreateOrderInput {
  items: { menuItemId: string; quantity: number }[];
  delivery: DeliveryDetails;
}
