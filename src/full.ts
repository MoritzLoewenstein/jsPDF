import { jsPDF as Core } from "./index.js";
import { png } from "./modules/png_support.js";
import { gif } from "./modules/gif_support.js";
import { bmp } from "./modules/bmp_support.js";
import { webp } from "./modules/webp_support.js";
import { flate } from "./compression.js";
import { withForms, AcroForm } from "./forms.js";
import { withTables } from "./tables.js";
import { withCanvas } from "./canvas.js";
import type { jsPDFOptions } from "@moritzloewenstein/jspdf";

export * from "./index.js";
export * from "./forms.js";
export { withCanvas, withTables };

const imageCodecs = [png, gif, bmp, webp];
export const jsPDF = Object.assign(
  function full(
    options: jsPDFOptions | jsPDFOptions["orientation"] = {},
    unit?: jsPDFOptions["unit"],
    format?: jsPDFOptions["format"],
    compress?: boolean,
  ) {
    const settings =
      typeof options === "string" ? { orientation: options } : options;
    const doc = new Core({
      imageCodecs,
      compression: flate,
      unit,
      format,
      compress,
      ...settings,
    });
    return withCanvas(withTables(withForms(doc)));
  },
  Core,
  { AcroForm },
);

jsPDF.prototype = Core.prototype;
export default jsPDF;
