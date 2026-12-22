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
  const external = script ? [] : Object.keys(pkg.peerDependencies);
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
          entry: script ? "src/full.ts" : "src/index.ts",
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
  plugins: [
    {
      name: "reuse-core",
      enforce: "pre",
      resolveId(id) {
        if (id === "./index.js") return { id: "jspdf", external: true };
      },
    },
  ],
  configFile: false,
  build: {
    target: "es2022",
    emptyOutDir: false,
    sourcemap: true,
    minify: false,
    lib: {
      entry: {
        svg: "src/modules/svg.ts",
        png: "src/modules/png_support.ts",
        bmp: "src/modules/bmp_support.ts",
        webp: "src/modules/webp_support.ts",
        gif: "src/modules/gif_support.ts",
        compression: "src/compression.ts",
        full: "src/full.ts",
      },
      formats: ["es"],
      fileName: (_, name) => `jspdf.${name}.js`,
    },
    rolldownOptions: {
      external: Object.keys(pkg.peerDependencies),
      output: { banner, comments: { legal: true } },
    },
  },
});
