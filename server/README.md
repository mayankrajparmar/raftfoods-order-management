# Server — RaftFoods API

Express + TypeScript REST API with Socket.io real-time order status. See the [root README](../README.md) for full API docs and deployment.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload on :4000 |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server |
| `npm test` | Run the test suite |
| `npm run test:watch` | Watch mode |

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Port the HTTP + socket server binds to |
