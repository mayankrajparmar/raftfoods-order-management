# RaftFoods — Order Management

An order management feature for a food delivery app: browse the menu, build a cart, check out with delivery details, and watch the order move through the kitchen in real time over WebSockets.

- **Live app:** https://raftfoods.onrender.com
- **API:** https://raftfoods-api.onrender.com

> Both run on Render's free tier, which suspends a service after a period of
> inactivity. The first load after a quiet spell can take up to a minute while
> the API wakes; the UI says so rather than leaving you on a silent spinner.

---

## Table of contents

- [Architecture](#architecture)
- [Why this shape](#why-this-shape)
- [Running locally](#running-locally)
- [Testing](#testing)
- [API reference](#api-reference)
- [Real-time updates](#real-time-updates)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Trade-offs and next steps](#trade-offs-and-next-steps)

---

## Architecture

```
┌──────────────────────────┐         REST (menu, orders)        ┌──────────────────────────┐
│  client/                 │  ────────────────────────────────► │  server/                 │
│  React 19 + Vite + TS    │                                    │  Express + TS            │
│                          │  ◄──────────────────────────────── │                          │
│  CartContext (state)     │      Socket.io (status pushes)     │  OrderStore (state machine)
│  useOrderSocket (live)   │                                    │  Zod validation          │
└──────────────────────────┘                                    └──────────────────────────┘
        Render (static site)                                        Render (web service)
```

Two deployable units, one repository. The frontend is a static bundle; the backend is a long-lived Node process, because a real WebSocket connection needs one.

**Request flow for placing an order:**

1. `MenuPage` fetches `GET /api/menu` and renders the board.
2. `CartContext` holds cart lines in memory; quantity and subtotal are derived, never stored twice.
3. `CheckoutPage` validates delivery details client-side, then `POST /api/orders`.
4. The server validates again with Zod, prices the order from **server-side** menu data, and creates it.
5. The client redirects to `/track/:orderId`, which fetches the order once and then subscribes over Socket.io.
6. The server's `OrderStore` advances the status on a timer and emits an event; the socket layer pushes it to everyone in that order's room.

## Why this shape

**The store owns the state machine, not the routes.** `OrderStore` is a plain class extending `EventEmitter`. It knows nothing about HTTP or sockets. Routes call into it, and the socket layer listens to it. That means the status logic is unit-testable without spinning up a server, and adding a second transport (SSE, a webhook, a queue) means adding a listener, not touching business logic.

**Prices come from the server, never the client.** The `POST /api/orders` payload only contains `menuItemId` and `quantity`. The server looks up the price itself and computes the total. A client that posts `{"price": 0.01}` gets ignored — this is the single most important validation decision in an ordering flow.

**Validation happens twice, deliberately.** Zod schemas guard the API boundary (correctness), and the checkout form validates on submit (fast feedback). The client-side check is a UX affordance; the server-side check is the actual rule.

**Status can only move forward.** `setStatus` rejects backwards transitions with a 400. The sequence lives in one array (`ORDER_STATUS_SEQUENCE`), so adding a "Ready for pickup" stage is a one-line change that both the API and the UI progress rail pick up automatically.

**Security is layered, not bolted on.** Helmet sets hardening headers, CORS runs off an environment-driven allowlist (applied to both REST *and* sockets — locking one transport but not the other defeats the point), request bodies are capped at 10kb, and order creation has its own tighter rate limit than the rest of the API. Errors are logged server-side but never returned to the client, since a stack trace in a response body is information disclosure.

**The store is swappable.** Everything goes through `OrderStore`'s public methods, and `createApp(store)` takes it as an argument. Replacing the `Map` with Postgres or Redis means rewriting one class and changing nothing else — the interface is already the seam.

## Running locally

You need Node 20+ and two terminals.

**Terminal 1 — API:**

```bash
cd server
npm install
cp .env.example .env
npm run dev
# → http://localhost:4000
```

**Terminal 2 — web app:**

```bash
cd client
npm install
cp .env.example .env
npm run dev
# → http://localhost:5173
```

Open http://localhost:5173, add something to the cart, and check out. The order status advances automatically every 6 seconds so you can watch the live updates without any manual triggering.

## Testing

```bash
cd server && npm test    # 29 tests — API, CRUD, security, state machine
cd client && npm test    # 44 tests — cart, form, menu, quantity stepper, status rail, cancel
```

**Server coverage:**

| Area | What's tested |
| --- | --- |
| `GET /api/menu` | Returns items with all required fields |
| `POST /api/orders` | Creates orders, computes totals, returns 201 |
| Input validation | Empty carts, zero/negative quantities, unknown menu items, missing delivery fields, malformed phone numbers |
| `GET /api/orders/:id` | Fetches an order; 404s on unknown IDs |
| `GET /api/orders` | Lists orders, newest first |
| `PATCH /api/orders/:id/status` | Advances status, rejects backwards moves, rejects invalid values, 404s on unknown orders |
| `DELETE /api/orders/:id` | Cancels while in the kitchen, 409s once out for delivery or delivered, 404s on unknown orders |
| Security | Hardening headers present, Express fingerprint hidden, malformed JSON → 400, oversized body → 413, CORS allowlist enforced |
| `OrderStore` | Emits change events, auto-advances on a timer, stops at `delivered` |

**Client coverage:**

| Area | What's tested |
| --- | --- |
| `CartContext` | Add, increment existing lines instead of duplicating, update quantity, remove at zero, explicit remove, clear, subtotal maths across items |
| `CheckoutForm` | Blocks empty submits, rejects bad phone numbers, submits valid details, disables while submitting, surfaces server errors |
| `MenuGrid` | Renders name/description/price, fires `onAdd` with the right item, filters by category, restores the full board |
| `StatusRail` | Renders all four stages, marks complete/current/pending correctly at each point in the lifecycle, shows timestamps |
| `CancelOrderButton` | Shows only while cancellable, hides once out for delivery, requires confirmation, calls DELETE, surfaces 409 rejections |

Tests are colocated with the code they cover (`CartContext.test.tsx` next to `CartContext.tsx`) so a file and its contract move together.

## API reference

Base URL: `http://localhost:4000`

### `GET /api/health`

```json
{ "status": "ok" }
```

### `GET /api/menu`

```json
{
  "items": [
    {
      "id": "itm_margherita",
      "name": "Margherita Pizza",
      "description": "San Marzano tomato, fior di latte, basil, olive oil.",
      "price": 13.5,
      "image": "https://…",
      "category": "pizza"
    }
  ]
}
```

### `POST /api/orders`

```json
{
  "items": [{ "menuItemId": "itm_margherita", "quantity": 2 }],
  "delivery": {
    "name": "Riya Sharma",
    "address": "221B Baker Street, Patna",
    "phone": "+91 98765 43210"
  }
}
```

`201` with the created order. `400` with `{ "error": "Validation failed", "details": … }` when the payload is invalid or references an unknown item.

### `GET /api/orders/:id`

`200` with the order, `404` if it doesn't exist.

### `GET /api/orders`

All orders, newest first. (Useful for a future kitchen-side dashboard.)

### `DELETE /api/orders/:id`

Cancels and removes an order. `204` on success, `404` if unknown, `409` if the order is already `out_for_delivery` or `delivered` — cancelling a live delivery is a support problem, not an API call.

### `PATCH /api/orders/:id/status`

```json
{ "status": "preparing" }
```

Valid values: `order_received`, `preparing`, `out_for_delivery`, `delivered`. Returns `400` on backwards transitions or unknown values, `404` on unknown orders.

## Real-time updates

Socket.io, with **one room per order** rather than a global broadcast — a customer tracking order A never receives events for order B.

**Client → server**

| Event | Payload | Effect |
| --- | --- | --- |
| `order:subscribe` | `orderId` | Joins that order's room |
| `order:unsubscribe` | `orderId` | Leaves it |

**Server → client**

| Event | Payload | When |
| --- | --- | --- |
| `order:update` | full `Order` | Any status change |

The tracking page fetches once over REST for the initial paint, then relies entirely on pushes. The "Live updates on" indicator reflects actual socket connection state, so a dropped connection is visible rather than silent. The full order object is sent on every update, which keeps the client a pure render of server state with no local patching or reconciliation logic.

## Deployment

Both services are defined in [`render.yaml`](render.yaml) at the repository
root, so the whole stack comes up from a single Render Blueprint.

### One-click (Blueprint)

1. Push the repo to GitHub.
2. Render: **New + → Blueprint**, select the repo.
3. Render reads `render.yaml` and creates both services: `raftfoods-api`
   (Node web service, `rootDir: server`) and `raftfoods` (static site,
   `rootDir: client`).
4. It prompts for the two `sync: false` variables. Neither URL exists yet, so
   deploy first and set them in step 5.
5. Once both services are live, set:
   - on `raftfoods-api` → `ALLOWED_ORIGINS` = the client URL
   - on `raftfoods` → `VITE_API_URL` = the API URL

   then redeploy the client with **Clear build cache & deploy**.

### Manual, if you prefer the dashboard

| | API | Client |
| --- | --- | --- |
| Type | Web Service | Static Site |
| Root Directory | `server` | `client` |
| Build | `npm install && npm run build` | `npm install && npm run build` |
| Start / Publish | `npm start` | `dist` |
| Health check | `/api/health` | — |

The static site also needs a rewrite rule — source `/*`, destination
`/index.html`, action **Rewrite** — so a hard refresh on `/track/ord_abc123`
serves the app instead of a 404. Render does not read the Netlify-style
`public/_redirects` file; `render.yaml` declares this rule for you.

### Two things that will catch you out

**`ALLOWED_ORIGINS` is an exact string match.** No trailing slash, and the
scheme has to match. `https://raftfoods.onrender.com/` fails where
`https://raftfoods.onrender.com` succeeds. Get it wrong and every browser
request dies at the CORS preflight with a 403 while `curl` still works
perfectly, because `curl` sends no `Origin` header. Multiple origins are
comma-separated. One variable covers both REST and Socket.io, so the two
transports can never drift apart.

**`VITE_API_URL` is baked in at build time,** not read at runtime. Changing it
requires a rebuild — a restart alone leaves the old value compiled into the
bundle.

Verify a deployment with:

```bash
curl -i -X OPTIONS   -H "Origin: https://raftfoods.onrender.com"   -H "Access-Control-Request-Method: GET"   https://raftfoods-api.onrender.com/api/menu
```

A `204` with `Access-Control-Allow-Origin` echoing your origin means CORS is
correct. A `403` means `ALLOWED_ORIGINS` does not match.

> **Why not Vercel or Netlify for the API?** Their functions are serverless and
> stateless — they cannot hold an open WebSocket or keep an in-memory store
> alive between invocations. The real-time requirement needs a persistent
> process. The client is a static bundle and would deploy happily to either;
> `vercel.json` and `public/_redirects` are kept so it can.

## Project structure

```
order-management/
├── client/
│   ├── src/
│   │   ├── api/client.ts              # Typed fetch wrapper + ApiError
│   │   ├── components/
│   │   │   ├── CartDrawer.tsx         # Receipt-style slide-out cart
│   │   │   ├── CheckoutForm.tsx       # Delivery details + validation
│   │   │   ├── CancelOrderButton.tsx  # Guarded cancel + confirmation
│   │   │   ├── Header.tsx
│   │   │   ├── MenuGrid.tsx           # Category filtering
│   │   │   ├── MenuItemCard.tsx
│   │   │   └── StatusRail.tsx         # Live progress rail
│   │   ├── context/CartContext.tsx    # Cart state + derived totals
│   │   ├── hooks/
│   │   │   ├── useOrderSocket.ts      # REST hydrate → socket subscribe
│   │   │   └── useSlowLoad.ts         # Cold-start messaging
│   │   ├── pages/
│   │   │   ├── MenuPage.tsx
│   │   │   ├── CheckoutPage.tsx
│   │   │   └── OrderTrackingPage.tsx
│   │   ├── styles/                    # tokens.css → global.css → app.css
│   │   └── types/index.ts
│   └── vercel.json                    # SPA rewrite, if deploying to Vercel
├── server/
│   ├── src/
│   │   ├── app.ts                     # App factory (takes a store — testable)
│   │   ├── index.ts                   # HTTP server + socket wiring
│   │   ├── data/menu.ts               # Seed menu
│   │   ├── middleware/security.ts     # CORS allowlist, rate limits
│   │   ├── routes/{menu,orders}.ts
│   │   ├── sockets/orderSocket.ts     # Store events → socket rooms
│   │   ├── store/orderStore.ts        # State machine + EventEmitter
│   │   ├── types.ts
│   │   └── validation/schemas.ts      # Zod schemas
│   └── tests/
└── render.yaml                        # Blueprint: both services, read from root
```

## Design notes

The UI is styled as a **kitchen ticket** rather than a generic e-commerce grid. The cart drawer and tracking view use perforated edges and monospace figures the way a printed order ticket does, and the tracking page's progress rail reads as stations along a kitchen line — stamped when complete, highlighted when active. Fraunces (display) against Inter (body) and IBM Plex Mono (figures and IDs) keeps prices and order IDs visually distinct from prose.

Accessibility basics are in place: keyboard focus is visible, quantity controls have descriptive labels, form errors are wired via `aria-describedby`, status changes are announced through an `aria-live` region, and `prefers-reduced-motion` is respected.

## Trade-offs and next steps

**Deliberate scope decisions:**

- **In-memory storage** — the brief allows it, and the store interface is a clean seam for a real database later. Orders reset on restart, which on Render's free tier includes waking from sleep, so a tracking link shared hours earlier may no longer resolve.
- **Simulated kitchen** — a timer advances status every 6 seconds. In production this would be driven by staff actions hitting `PATCH /api/orders/:id/status`, which already exists and is tested.
- **No auth** — out of scope for the brief. Order IDs are random, but anyone with an ID can view that order.
- **Cancellation is a delete, not a status** — `DELETE /api/orders/:id` removes the order rather than adding a `cancelled` state. This keeps `ORDER_STATUS_SEQUENCE` a clean linear progression that drives both the API and the UI rail. A production system would soft-delete for audit and refund reasons.
- **No refunds or payments** — out of scope for the brief.

**Given more time:** persist to Postgres via the existing store interface, add a kitchen-side dashboard consuming `GET /api/orders`, add socket reconnection with exponential backoff, add rate limiting on order creation, and add Playwright end-to-end coverage for the full browse → checkout → track journey.

## AI tooling

Claude was used throughout: scaffolding the state machine and socket layer, generating the test matrix (particularly the validation edge cases — empty carts, zero quantities, backwards status transitions), and debugging the TypeScript configuration when Vite's template defaults (`verbatimModuleSyntax`, `erasableSyntaxOnly`) rejected the initial imports. Every generated block was reviewed and adjusted — the server-side pricing decision, the store/transport separation, and the one-room-per-order socket design were architectural calls made first and implemented second.
