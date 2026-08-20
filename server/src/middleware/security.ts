import rateLimit from "express-rate-limit";
import type { CorsOptions } from "cors";

/**
 * In production, only the deployed frontend may call this API. In development
 * we allow localhost so `npm run dev` works without extra setup.
 *
 * Set ALLOWED_ORIGINS as a comma-separated list on the hosting platform, e.g.
 *   ALLOWED_ORIGINS=https://raftfoods.vercel.app
 */
export function buildCorsOptions(): CorsOptions {
  const configured = process.env.ALLOWED_ORIGINS?.split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const allowlist = configured?.length
    ? configured
    : ["http://localhost:5173", "http://localhost:4173"];

  return {
    origin(origin, callback) {
      // Requests with no Origin header (curl, health checks, same-origin) are allowed.
      if (!origin || allowlist.includes(origin)) return callback(null, true);
      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    methods: ["GET", "POST", "PATCH", "DELETE"],
  };
}

/** Broad limit protecting the whole API from scraping and abuse. */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Try again shortly." },
});

/**
 * Tighter limit on order creation specifically. Placing an order is the only
 * endpoint that writes unbounded data, so it gets its own budget.
 */
export const createOrderLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many orders placed. Please wait a moment." },
});

/** Cap request bodies so a huge payload can't exhaust memory. */
export const JSON_BODY_LIMIT = "10kb";
