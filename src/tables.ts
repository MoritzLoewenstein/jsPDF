import type { jsPDF } from "@moritzloewenstein/jspdf";
import type { ModuleMethods } from "./moduleMethods.js";
import install from "./modules/cell.js";

const table: ModuleMethods = { events: [] };
install(table);
const { events, ...methods } = table;

export function withTables<T extends jsPDF>(doc: T) {
  return Object.assign(doc, methods);
}
