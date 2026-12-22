import { jsPDF } from "@moritzloewenstein/jspdf";
import { withCanvas } from "@moritzloewenstein/jspdf/canvas";

export default function canvas() {
  const doc = withCanvas(new jsPDF());
  const ctx = doc.canvas.getContext("2d");
  ctx.fillStyle = "#ffb700";
  ctx.beginPath();
  ctx.arc(90, 90, 55, 0, 2 * Math.PI, false);
  ctx.fill();
  return doc;
}
