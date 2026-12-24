import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@shared": path.join(import.meta.dirname, "../shared"), "@": path.join(import.meta.dirname, "src") } },
  test: { include: ["tests/**/*.test.ts"], testTimeout: 30_000, hookTimeout: 60_000, env: { UPLOAD_DIR: "/tmp/mtaah-test-uploads", APP_URL: "http://localhost:3000" } },
});
