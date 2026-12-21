import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import configuration from "./modules.conf.ts";

// JSDoc needs the original comments, and the editor displays runnable JS snippets.
for (const dir of ["src", "examples/js"]) {
  // Removed plugins must disappear from incremental documentation builds too.
  rmSync(join("generated", dir), { recursive: true, force: true });
  for (const name of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    if (!name.endsWith(".ts")) continue;
    const path = join(dir, name);
    const output = join("generated", path.replace(/\.ts$/, ".js"));
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, stripTypeScriptTypes(readFileSync(path, "utf8")));
  }
}
writeFileSync(
  "generated/modules.conf.js",
  `var configuration = ${JSON.stringify(configuration)};`,
);
