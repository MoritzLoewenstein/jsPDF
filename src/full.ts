import { jsPDF as Core } from "./index.js";
import { png } from "./modules/png_support.js";
import { gif } from "./modules/gif_support.js";
import { bmp } from "./modules/bmp_support.js";
import { webp } from "./modules/webp_support.js";
import { flate } from "./compression.js";
import type { jsPDFOptions } from "jspdf";

export * from "./index.js";

const imageCodecs = [png, gif, bmp, webp];
export const jsPDF = Object.assign(function full(
  options: jsPDFOptions | jsPDFOptions["orientation"] = {},
  unit?: jsPDFOptions["unit"],
  format?: jsPDFOptions["format"],
  compress?: boolean,
) {
  const settings =
    typeof options === "string"
      ? { orientation: options, unit, format, compress }
      : options;
  return new Core({
    imageCodecs,
    compression: flate,
    unit,
    format,
    compress,
    ...settings,
  });
}, Core);

export default jsPDF;
