import forms from "./modules/acroform.js";
import images from "./modules/addimage.js";
import annotations from "./modules/annotations.js";
import arabic from "./modules/arabic.js";
import autoPrint from "./modules/autoprint.js";
import canvas from "./modules/canvas.js";
import cell from "./modules/cell.js";
import context2d from "./modules/context2d.js";
import filters from "./modules/filters.js";
import javascript from "./modules/javascript.js";
import outline from "./modules/outline.js";
import jpeg from "./modules/jpeg_support.js";
import { processPNG } from "./modules/png_support.js";
import gif from "./modules/gif_support.js";
import bmp from "./modules/bmp_support.js";
import webp from "./modules/webp_support.js";
import rgba from "./modules/rgba_support.js";
import language from "./modules/setlanguage.js";
import splitText from "./modules/split_text_to_size.js";
import metrics from "./modules/standard_fonts_metrics.js";
import totalPages from "./modules/total_pages.js";
import preferences from "./modules/viewerpreferences.js";
import { addMetadata } from "./modules/xmp_metadata.js";
import utf8 from "./modules/utf8.js";
import { bidiEngineFunction } from "./libs/bidiEngine.js";

export type ModuleMethods = {
  events: [string, Function][];
  [method: string]: any;
};

// Build the method table once, including the standard font metrics.
const builtins: ModuleMethods = { ...forms, processPNG, addMetadata, events: [] };
for (const install of [
  images, annotations, arabic, autoPrint, canvas, cell, context2d, filters,
  javascript, outline, jpeg, gif, bmp, webp, rgba, language, splitText,
  metrics, totalPages, preferences, utf8
]) install(builtins);

const { events, ...extensions } = builtins;
// Text must pass through bidi reordering before UTF-8 font encoding.
events.push(["postProcessText", bidiEngineFunction]);
export const hooks = Object.freeze(events.reverse());
for (const value of Object.values(extensions)) {
  if (typeof value === "object") Object.freeze(value);
}
export const methods = Object.freeze(extensions);
