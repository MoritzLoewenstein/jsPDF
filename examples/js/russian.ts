import { jsPDF } from "@moritzloewenstein/jspdf";

export default async function example() {
  const response = await fetch(
    new URL("../../test/reference/PTSans.ttf", import.meta.url),
  );
  if (!response.ok) throw Error(response.statusText);
  const demoAsset = new Uint8Array(await response.arrayBuffer());
  let doc = new jsPDF();
  doc.addFont(demoAsset, "PTSans", "normal");

  doc.setFont("PTSans"); // set font
  doc.setFontSize(10);
  doc.text("А ну чики брики и в дамки!", 10, 10);

  return doc;
}
