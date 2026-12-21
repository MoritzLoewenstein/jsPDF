import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "vite";
import pkg from "./package.json" with { type: "json" };
import "./prepare-site.ts";

const revision =
  process.env.GITHUB_SHA ||
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" });
const banner = readFileSync("src/license.txt", "utf8")
  .replace("@VERSION@", pkg.version)
  .replace("@DATE@", new Date().toISOString())
  .replace("@COMMIT@", revision.slice(0, 10));
writeFileSync("generated/src/license.js", banner);

for (const target of ["es", "iife"]) {
  const script = target === "iife";
  const external = script ? [] : Object.keys(pkg.dependencies);
  for (const min of [false, true]) {
    await build({
      configFile: false,
      define: {
        "import.meta.env.JSPDF_VERSION": JSON.stringify(pkg.version),
      },
      build: {
        target: "es2022",
        // Clean once so prepack never ships bundles from previous builds.
        emptyOutDir: target === "es" && !min,
        sourcemap: true,
        minify: min ? "oxc" : false,
        lib: {
          entry: "src/index.ts",
          name: "jspdf",
          formats: [script ? "iife" : "es"],
          fileName: () => `jspdf.${target}${min ? ".min" : ""}.js`,
        },
        rolldownOptions: {
          external,
          output: {
            banner,
            comments: { legal: true },
            // Legacy text overloads rely on arguments not aliasing parameters.
            strict: true,
            exports: "named",
          },
        },
      },
    });
  }
}

await build({
  configFile: false,
  build: {
    target: "es2022",
    emptyOutDir: false,
    sourcemap: true,
    minify: false,
    lib: {
      entry: { html: "src/modules/html.ts", svg: "src/modules/svg.ts" },
      formats: ["es"],
      fileName: (_, name) => `jspdf.${name}.js`,
    },
    rolldownOptions: {
      external: Object.keys(pkg.peerDependencies),
      output: { banner, comments: { legal: true } },
    },
  },
});
