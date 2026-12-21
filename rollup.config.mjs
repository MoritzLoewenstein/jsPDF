import { spawnSync } from "node:child_process";
import commonjs from "@rollup/plugin-commonjs";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import replace from "@rollup/plugin-replace";
import terser from "@rollup/plugin-terser";
import preprocess from "preprocess";
import license from "rollup-plugin-license";
import pkg from "./package.json" with { type: "json" };

const revision =
  process.env.GITHUB_SHA ??
  spawnSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).stdout?.trim() ??
  "unknown";
function banner() {
  return license({
    banner: {
      content: { file: "./src/license.js" },
      data: {
        versionID: pkg.version,
        builtOn: new Date().toISOString(),
        commitID: revision.slice(0, 10),
      },
    },
  });
}

function library(format) {
  const name = format === "cjs" ? "node" : format;
  const external = Object.keys(pkg.optionalDependencies);
  // Node's CommonJS entry must also work without require(esm).
  if (format !== "umd") external.push("fflate");
  if (format === "es") external.push("fast-png");
  return {
    input: "src/index.js",
    external,
    plugins: [
      {
        name: "platform",
        transform(code, id) {
          if (id.includes("/src/") && code.includes("@if MODULE_FORMAT")) {
            return {
              code: preprocess.preprocess(
                code,
                { MODULE_FORMAT: format },
                { type: "js" },
              ),
              map: null,
            };
          }
        },
      },
      replace({
        preventAssignment: true,
        values: { '"0.0.0"': JSON.stringify(pkg.version) },
      }),
      nodeResolve(),
      banner(),
    ],
    output: [false, true].map((min) => ({
      file: `dist/jspdf.${name}${min ? ".min" : ""}.js`,
      format,
      name: "jspdf",
      exports: "named",
      sourcemap: true,
      plugins: min ? [terser({ module: format === "es", ecma: 2023 })] : [],
    })),
  };
}

export default [
  library("umd"),
  library("es"),
  library("cjs"),
  {
    input: "src/polyfills.js",
    plugins: [
      nodeResolve(),
      commonjs(),
      license({
        banner: { content: { file: "./node_modules/core-js/LICENSE" } },
      }),
      banner(),
    ],
    output: {
      file: "dist/polyfills.umd.js",
      format: "umd",
      name: "jspdf-polyfills",
      plugins: [terser()],
    },
  },
  {
    input: "src/polyfills.js",
    external: /^core-js\//,
    plugins: [banner()],
    output: { file: "dist/polyfills.es.js", format: "es", plugins: [terser()] },
  },
];
