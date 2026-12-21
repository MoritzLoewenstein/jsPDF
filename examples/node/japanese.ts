//https://www.freejapanesefont.com/mouhitsu-bold-font-download/

import fs from "node:fs";
import { jsPDF } from "jspdf";

var MouhitsuBold = fs.readFileSync("../../test/reference/MouhitsuBold.ttf", {
  encoding: "latin1"
});

var doc = new jsPDF({ compress: true });

doc.addFileToVFS("MouhitsuBold.ttf", MouhitsuBold);
doc.addFont("MouhitsuBold.ttf", "Mouhitsu", "bold");

doc.setFont("Mouhitsu", "bold"); // set font
doc.setFontSize(20);

doc.text("なに", 20, 20);

fs.writeFileSync("japanese.pdf", doc.output(), "ascii");
