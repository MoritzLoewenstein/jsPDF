import { jsPDF } from "@moritzloewenstein/jspdf";

export default function outline() {
  const doc = new jsPDF();
  doc.text("Introduction", 20, 30);
  doc.addPage().text("Appendix", 20, 30);
  doc.outline.add(null, "Introduction", { pageNumber: 1 });
  doc.outline.add(null, "Appendix", { pageNumber: 2 });
  return doc;
}
