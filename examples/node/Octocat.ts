import fs from "node:fs";
import { jsPDF } from "@moritzloewenstein/jspdf";
import { png } from "@moritzloewenstein/jspdf/png";

var Octocat = fs.readFileSync("../images/Octocat.png");

var doc = new jsPDF({ imageCodecs: [png] });

doc.setFontSize(40);
doc.text("Octocat loves jsPDF", 40, 30, { angle: 4 });
doc.addImage(Octocat, { x: 10, y: 40, width: 180, height: 180, compression: "SLOW" });

fs.writeFileSync("./Octocat.pdf", doc.toUint8Array());
