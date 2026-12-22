export * from "./index.js";
export * from "./forms.js";
export * from "./canvas.js";
export * from "./tables.js";
import { jsPDF as Core } from "./index.js";
import type { Forms, AcroForm } from "./forms.js";
import type { CanvasMethods } from "./canvas.js";
import type { Tables } from "./tables.js";

export declare class jsPDF extends Core {
  static readonly AcroForm: typeof AcroForm;
}
export interface jsPDF extends Forms, CanvasMethods, Tables {}
export default jsPDF;
