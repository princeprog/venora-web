import { defineConfig, devices } from "@playwright/test"

const WEB_PORT = 3100
const API_PORT = 8081
const isWindows = process.platform === "win32"

/**
 * Browser tests against the real API. The API starts with its e2e profile, which empties and
 * migrates the venora-db-e2e database, so every run begins from a clean Venora.
 * One worker: the tests share that database and its clock.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: "retain-on-failure",
    timezoneId: "Asia/Manila",
    locale: "en-PH",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /\.phone\.spec\.ts$/ },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /\.phone\.spec\.ts$/ },
  ],
  webServer: [
    {
      command: `${isWindows ? ".\\mvnw.cmd" : "./mvnw"} -q spring-boot:run -Dspring-boot.run.profiles=e2e`,
      cwd: "../venora-api",
      url: `http://localhost:${API_PORT}/actuator/health`,
      timeout: 240_000,
      reuseExistingServer: false,
    },
    {
      command: `pnpm build && pnpm start -p ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}`,
      env: { VENORA_API_URL: `http://localhost:${API_PORT}`, NEXT_DIST_DIR: ".next-e2e" },
      timeout: 300_000,
      reuseExistingServer: false,
    },
  ],
})
