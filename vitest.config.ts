import { globSync, readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";
import pkg from "./package.json" with { type: "json" };

export default defineConfig(({ mode }) => {
  const browser = mode !== "test";
  const smoke = mode === "smoke";
  const include = ["test/specs/*.spec.ts"];
  if (smoke || mode === "typescript" || mode === "webworker")
    include.length = 0;
  if (browser && mode !== "unit")
    include.push(`test/deployment/${mode}/*.spec.ts`);
  return {
    appType: "mpa",
    // The canvas compatibility tests also import canvg, independently of the SVG adapter.
    optimizeDeps: {
      include: smoke
        ? ["pdfjs-dist"]
        : [...Object.keys(pkg.peerDependencies), "canvg"],
    },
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
      setupFiles: smoke
        ? []
        : [
            browser ? "test/browser.ts" : "test/deployment/node/loadGlobals.ts",
            "test/utils/compare.ts",
          ],
      sequence: { setupFiles: "list" },
      browser: browser
        ? {
            enabled: true,
            headless: true,
            viewport: { width: 1280, height: 720 },
            provider: smoke
              ? playwright()
              : playwright({
                  launchOptions: { executablePath: process.env.CHROME_BIN },
                }),
            instances: smoke
              ? [{ browser: "firefox" }, { browser: "webkit" }]
              : [{ browser: "chromium" }],
          }
        : undefined,
    },
  };
});
