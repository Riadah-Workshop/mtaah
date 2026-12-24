import { defineConfig, devices } from "@playwright/test";

const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgres://mtaah:mtaah@localhost:5432/mtaah_e2e";
const PORT = 3100;

// يعمل على نسخة الإنتاج: npm run build ثم npm run e2e
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 2,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, locale: "ar" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /pages/ },
  ],
  webServer: {
    command: `npm run db:setup && cp -r .next/static .next/standalone/web/.next/ && cp -r public .next/standalone/web/ && node .next/standalone/web/server.js`,
    url: `http://localhost:${PORT}/healthz`,
    env: { NODE_ENV: "production", PORT: String(PORT), HOSTNAME: "localhost", DATABASE_URL, APP_URL: `http://localhost:${PORT}`, AUTH_SECRET: "e2e-only-secret-0123456789abcdef", UPLOAD_DIR: "/tmp/mtaah-e2e-uploads" },
  },
});
export { DATABASE_URL };
