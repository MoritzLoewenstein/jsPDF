import { jsPDF } from "@moritzloewenstein/jspdf";
import { renderSvg } from "@moritzloewenstein/jspdf/svg";

const doc = new jsPDF();
doc.text("Webworker test", 30, 30);
const output = doc.toUint8Array();

const vector = new jsPDF();
const warnings = renderSvg(
  vector,
  '<svg viewBox="0 0 10 10"><text y="8">Worker</text></svg>',
  {
    x: 10,
    y: 10,
    width: 30,
    height: 30,
  },
);
postMessage({ output, warnings, svg: vector.toUint8Array() });
