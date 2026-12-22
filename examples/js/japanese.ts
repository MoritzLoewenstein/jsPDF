import { jsPDF } from "@moritzloewenstein/jspdf";

export default async function example() {
  const response = await fetch(
    new URL("../../test/reference/MouhitsuBold.ttf", import.meta.url),
  );
  if (!response.ok) throw Error(response.statusText);
  const demoAsset = new Uint8Array(await response.arrayBuffer());
  let doc = new jsPDF();

  doc.addFont(demoAsset, "Mouhitsu", "bold");

  doc.setFont("Mouhitsu", "bold"); // set font
  doc.setFontSize(20);

  doc.text("なに", 20, 20);

  return doc;
}
