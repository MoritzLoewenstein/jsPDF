import { jsPDF } from "jspdf";

const doc = new jsPDF();
doc.text("Webworker test", 30, 30);
const output = doc.toUint8Array();

postMessage(output);
