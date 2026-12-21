declare const demoAsset: Uint8Array;
// The editor preloads the font bytes into demoAsset.
var doc = new jsPDF();
doc.addFont(demoAsset, "Amiri", "normal");

doc.setFont("Amiri"); // set font
doc.setFontSize(50);

var arabicText = "إذا لم تستح فاصنع ما شئت";

doc.text(arabicText, 10, 60);
