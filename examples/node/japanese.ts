//https://www.freejapanesefont.com/mouhitsu-bold-font-download/

import fs from "node:fs";
import { jsPDF } from "@moritzloewenstein/jspdf";
import { flate } from "@moritzloewenstein/jspdf/compression";

var MouhitsuBold = fs.readFileSync("../../test/reference/MouhitsuBold.ttf");

var doc = new jsPDF({ compress: true, compression: flate });

doc.addFont(MouhitsuBold, "Mouhitsu", "bold");

doc.setFont("Mouhitsu", "bold"); // set font
doc.setFontSize(20);

doc.text("なに", 20, 20);

fs.writeFileSync("japanese.pdf", doc.toUint8Array());
