import { globSync, readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";

export default defineConfig(({ mode }) => {
  const browser = mode !== "test";
  const include = ["test/specs/*.spec.ts"];
  if (mode === "typescript" || mode === "webworker") include.length = 0;
  if (browser && mode !== "unit")
    include.push(`test/deployment/${mode}/*.spec.ts`);
  return {
    appType: "mpa",
    plugins: [
      {
        name: "fixtures",
        configureServer(server) {
          const fixtures = Object.fromEntries(
            globSync("reference/**/*", {
              cwd: "test",
              withFileTypes: true,
            })
              .filter((file) => file.isFile())
              .map((file) => {
                const path = `${file.parentPath}/${file.name}`;
                return [
                  path.slice(path.indexOf("reference/")),
                  readFileSync(path, "base64"),
                ];
              }),
          );
          const body = JSON.stringify(fixtures);
          server.middlewares.use("/fixtures.json", (_req, res) => {
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "private, max-age=60");
            res.end(body);
          });
        },
      },
    ],
    test: {
      include,
      globals: true,
      restoreMocks: true,
      exclude: browser ? [] : ["test/specs/svg.spec.ts"],
      setupFiles: [
        browser ? "test/browser.ts" : "test/deployment/node/loadGlobals.ts",
        "test/utils/compare.ts",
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
