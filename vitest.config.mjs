import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";

export default defineConfig(({ mode }) => {
  const browser = mode !== "test";
  const include = ["test/specs/*.spec.{js,mjs}"];
  if (mode === "typescript" || mode === "webworker") include.length = 0;
  if (browser && mode !== "unit")
    include.push(`test/deployment/${mode}/*.spec.{js,ts}`);
  return {
    appType: "mpa",
    plugins: [
      {
        name: "fixtures",
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            req.url = req.url.replace(/^.*?\/base\//, "/");
            next();
          });
        },
      },
    ],
    test: {
      include,
      globals: true,
      restoreMocks: true,
      exclude: browser ? [] : ["test/specs/{html,svg}.spec.js"],
      setupFiles: [
        browser ? "test/browser.mjs" : "test/deployment/node/loadGlobals.js",
        "test/utils/compare.js",
      ],
      sequence: { setupFiles: "list" },
      browser: browser
        ? {
            enabled: true,
            headless: true,
            viewport: { width: 1280, height: 720 },
            provider: playwright({
              launchOptions: { executablePath: process.env.CHROME_BIN },
            }),
            instances: [{ browser: "chromium" }],
          }
        : undefined,
    },
  };
});
