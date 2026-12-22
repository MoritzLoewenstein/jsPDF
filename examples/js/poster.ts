import { jsPDF } from "@moritzloewenstein/jspdf";

export default function poster() {
  const doc = new jsPDF({ unit: "pt", format: [360, 480] });
  doc.setFillColor("#ffedcd").rect(0, 0, 360, 480, "F");
  doc.setTextColor("#112843").setFont("helvetica", "bold");
  doc.setFontSize(14).text("FIELD NOTES     /     01", 26, 38);
  doc.setFontSize(62).text("Sunrise", 23, 106);
  doc.setFillColor("#ef492f").circle(180, 265, 110, "F");
  doc.setFillColor("#112843");
  for (let i = 0; i < 12; i++) {
    doc.rect(0, 264 + 18 * i, 360, 6 + i, "F");
  }
  return doc;
}
