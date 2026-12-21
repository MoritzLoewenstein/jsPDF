declare const demoAsset: Uint8Array;
// The editor preloads the font bytes into demoAsset.
var doc = new jsPDF();
doc.addFileToVFS("PTSans.ttf", demoAsset);
doc.addFont("PTSans.ttf", "PTSans", "normal");

doc.setFont("PTSans"); // set font
doc.setFontSize(10);
doc.text("А ну чики брики и в дамки!", 10, 10);
