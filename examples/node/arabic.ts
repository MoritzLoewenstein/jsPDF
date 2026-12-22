import fs from "node:fs";
import { jsPDF } from "@moritzloewenstein/jspdf";
import { flate } from "@moritzloewenstein/jspdf/compression";

var AmiriRegular = fs.readFileSync("../../test/reference/Amiri-Regular.ttf");

var doc = new jsPDF({ compress: true, compression: flate });
doc.addFont(AmiriRegular, "Amiri", "normal");

doc.setFont("Amiri"); // set font
doc.setFontSize(10);

doc.text("إذا لم تستح فاصنع ما شئت", 200, 10, { align: "right" });

fs.writeFileSync("arabic.pdf", doc.toUint8Array());
