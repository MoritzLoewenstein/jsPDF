import { jsPDF } from "@moritzloewenstein/jspdf";
import { addSvgAsImage } from "@moritzloewenstein/jspdf/svg";

export default async function svg() {
  const doc = new jsPDF();
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <path d="M50 5 L95 85 H5Z" fill="#d63826"/>
  </svg>`;
  await addSvgAsImage(doc, image, { x: 20, y: 20, width: 150, height: 150 });
  return doc;
}
