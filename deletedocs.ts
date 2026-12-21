import { rmSync } from "node:fs";
rmSync("docs", { recursive: true, force: true });
