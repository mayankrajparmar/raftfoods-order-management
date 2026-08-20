# Client — RaftFoods

React 19 + Vite + TypeScript frontend. See the [root README](../README.md) for architecture and deployment.

## Setup

```bash
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:4000
npm run dev
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on :5173 |
| `npm run build` | Type-check + production bundle to `dist/` |
| `npm run preview` | Serve the built bundle |
| `npm test` | Run the test suite |
| `npm run test:watch` | Watch mode |

## Environment

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Base URL of the API. Used for both REST calls and the Socket.io connection. |
