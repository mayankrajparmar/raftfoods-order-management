import express, { Express, NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { OrderStore } from "./store/orderStore";
import { menuRouter } from "./routes/menu";
import { ordersRouter } from "./routes/orders";
import {
  buildCorsOptions,
  generalLimiter,
  createOrderLimiter,
  JSON_BODY_LIMIT,
} from "./middleware/security";

interface AppOptions {
  /** Rate limiting is disabled in tests so a suite doesn't trip its own limits. */
  enableRateLimiting?: boolean;
}

export function createApp(store: OrderStore, options: AppOptions = {}): Express {
  const { enableRateLimiting = process.env.NODE_ENV !== "test" } = options;
  const app = express();

  // Security headers (CSP, no-sniff, frameguard, HSTS, etc.)
  app.use(helmet());

  // Only our own frontend may call this API.
  app.use(cors(buildCorsOptions()));

  // Bounded JSON body - rejects oversized payloads before parsing them.
  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  if (enableRateLimiting) {
    app.use("/api", generalLimiter);
    app.use("/api/orders", (req, res, next) =>
      req.method === "POST" ? createOrderLimiter(req, res, next) : next()
    );
  }

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/menu", menuRouter());
  app.use("/api/orders", ordersRouter(store));

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Central error handler. Errors are logged server-side but never leaked to
  // the client - a stack trace in a response body is an information disclosure.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    // body-parser tags its own failures with a `type`, so we can map them to
    // accurate client-error codes instead of letting them fall through as 500s.
    const parserType = (err as { type?: string })?.type;

    if (parserType === "entity.too.large") {
      return res.status(413).json({ error: "Request body is too large." });
    }
    if (parserType === "entity.parse.failed" || (err instanceof SyntaxError && "body" in err)) {
      return res.status(400).json({ error: "Malformed JSON body." });
    }
    if (err instanceof Error && err.message.includes("not allowed by CORS")) {
      return res.status(403).json({ error: "Origin not allowed." });
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
