import { jsPDF } from "@moritzloewenstein/jspdf";

export default async function example() {
  const response = await fetch(
    new URL("../images/Octonyan.jpg", import.meta.url),
  );
  if (!response.ok) throw Error(response.statusText);
  const demoAsset = new Uint8Array(await response.arrayBuffer());
  let doc = new jsPDF();

  doc.setFontSize(40);
  doc.text("Octonyan loves jsPDF", 35, 25);
  doc.addImage(demoAsset, "JPEG", 15, 40, 180, 180);

  return doc;
}
