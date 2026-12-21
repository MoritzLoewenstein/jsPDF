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

// Keep the historical script URLs for globals and AMD without a CommonJS wrapper.
for (const target of ["es", "node", "umd"]) {
  const script = target === "umd";
  const external = Object.keys(pkg.optionalDependencies);
  if (!script) external.push(...Object.keys(pkg.dependencies));
  for (const min of [false, true]) {
    await build({
      configFile: false,
      define: {
        "import.meta.env.JSPDF_NODE": target === "node",
        "import.meta.env.JSPDF_VERSION": JSON.stringify(pkg.version),
      },
      build: {
        target: "es2022",
        emptyOutDir: false,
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
            footer: script
              ? 'if (typeof define === "function" && define.amd) define([], () => jspdf);'
              : "",
          },
        },
      },
    });
  }
}

for (const script of [true, false]) {
  await build({
    configFile: false,
    build: {
      emptyOutDir: false,
      lib: {
        entry: "src/polyfills.ts",
        name: "jspdfPolyfills",
        formats: [script ? "iife" : "es"],
        fileName: () => `polyfills.${script ? "umd" : "es"}.js`,
      },
      rolldownOptions: {
        external: script ? [] : /^core-js\//,
        output: {
          banner: script
            ? `${banner}\n/*! ${readFileSync("node_modules/core-js/LICENSE", "utf8")} */`
            : banner,
        },
      },
    },
  });
}
