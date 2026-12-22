import type { jsPDF } from "@moritzloewenstein/jspdf";
import forms, { AcroForm } from "./modules/acroform.js";

export * from "./modules/acroform.js";
Object.freeze(AcroForm);
Object.freeze(forms.__acroform__);

export function withForms<T extends jsPDF>(doc: T) {
  return Object.assign(doc, forms);
}
