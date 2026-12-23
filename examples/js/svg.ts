import { jsPDF } from "@moritzloewenstein/jspdf";
import { renderSvg } from "@moritzloewenstein/jspdf/svg";

export default function svg() {
  const doc = new jsPDF();
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <path d="M50 5 L95 85 H5Z" fill="#d63826"/>
  </svg>`;
  renderSvg(doc, image, { x: 20, y: 20, width: 150, height: 150 });
  return doc;
}
