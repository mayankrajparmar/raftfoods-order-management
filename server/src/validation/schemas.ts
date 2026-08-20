import { z } from "zod";

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1, "menuItemId is required"),
        quantity: z
          .number()
          .int("quantity must be an integer")
          .positive("quantity must be at least 1"),
      })
    )
    .min(1, "Order must contain at least one item"),
  delivery: z.object({
    name: z.string().trim().min(1, "Name is required"),
    address: z.string().trim().min(5, "Address must be at least 5 characters"),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+()\-\s]{7,20}$/, "Phone number looks invalid"),
  }),
});

export const updateStatusSchema = z.object({
  status: z.enum([
    "order_received",
    "preparing",
    "out_for_delivery",
    "delivered",
  ]),
});
