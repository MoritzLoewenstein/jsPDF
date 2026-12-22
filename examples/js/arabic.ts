import { jsPDF } from "@moritzloewenstein/jspdf";

export default async function example() {
  const response = await fetch(
    new URL("../../test/reference/Amiri-Regular.ttf", import.meta.url),
  );
  if (!response.ok) throw Error(response.statusText);
  const demoAsset = new Uint8Array(await response.arrayBuffer());
  let doc = new jsPDF();
  doc.addFont(demoAsset, "Amiri", "normal");

  doc.setFont("Amiri"); // set font
  doc.setFontSize(50);

  let arabicText = "إذا لم تستح فاصنع ما شئت";

  doc.text(arabicText, 10, 60);

  return doc;
}
