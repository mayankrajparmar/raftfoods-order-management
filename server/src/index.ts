import { createServer } from "node:http";
import { createApp } from "./app";
import { OrderStore } from "./store/orderStore";
import { attachOrderSocket } from "./sockets/orderSocket";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

const store = new OrderStore({ autoAdvance: true, autoAdvanceIntervalMs: 6000 });
const app = createApp(store);
const httpServer = createServer(app);

attachOrderSocket(httpServer, store);

httpServer.listen(PORT, () => {
  console.log(`Order management API listening on http://localhost:${PORT}`);
});
