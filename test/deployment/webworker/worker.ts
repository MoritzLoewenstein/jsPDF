importScripts("/base/dist/jspdf.iife.js");

var doc = new jspdf.jsPDF();
doc.text("Webworker test", 30, 30);
const output = doc.toUint8Array();

postMessage(output);
