declare const demoAsset: Uint8Array;
// The editor preloads the font bytes into demoAsset.
var doc = new jsPDF();

doc.addFont(demoAsset, "Mouhitsu", "bold");

doc.setFont("Mouhitsu", "bold"); // set font
doc.setFontSize(20);

doc.text("なに", 20, 20);
