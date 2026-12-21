import * as canvg from "canvg";
import DOMPurify from "dompurify";
import html2canvas from "html2canvas";

function script(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.onload = resolve;
    tag.onerror = reject;
    tag.src = src;
    document.head.appendChild(tag);
  });
}

Object.assign(window, { canvg, DOMPurify, html2canvas });
const mode = import.meta.env.MODE;
if (mode === "amd") {
  await script("/node_modules/requirejs/require.js");
  window.define("canvg", [], () => canvg);
  await import("./deployment/amd/loadGlobals.js");
} else if (mode !== "webworker" && mode !== "typescript") {
  if (mode === "globals") await script("/dist/jspdf.umd.js");
  else
    window.jspdf =
      mode === "esm"
        ? await import("../dist/jspdf.es.js")
        : await import("../src/index.js");
  await import("./deployment/globals/loadGlobals.js");
}
