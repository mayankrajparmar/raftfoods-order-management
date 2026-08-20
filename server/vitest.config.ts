import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    // Rate limiting is disabled under NODE_ENV=test so a suite firing many
    // requests in a row doesn't trip its own limiter.
    env: { NODE_ENV: "test" },
  },
});
