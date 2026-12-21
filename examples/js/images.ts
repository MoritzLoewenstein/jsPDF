declare const demoAsset: Uint8Array;
// The editor preloads examples/images/Octonyan.jpg into demoAsset.
var doc = new jsPDF();

doc.setFontSize(40);
doc.text("Octonyan loves jsPDF", 35, 25);
doc.addImage(demoAsset, "JPEG", 15, 40, 180, 180);
