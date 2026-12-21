import fs from "node:fs";
import { jsPDF } from "jspdf";

var Octocat = fs.readFileSync("../images/Octocat.png");

var doc = new jsPDF();

doc.setFontSize(40);
doc.text("Octocat loves jsPDF", 40, 30, { angle: 4 });
doc.addImage(Octocat, "PNG", 10, 40, 180, 180, undefined, "SLOW");

fs.writeFileSync("./Octocat.pdf", doc.toUint8Array());
