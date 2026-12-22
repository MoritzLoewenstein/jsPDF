import { jsPDF } from "@moritzloewenstein/jspdf";

export default function example() {
  let doc = new jsPDF("landscape");
  doc.text("Hello landscape world!", 20, 20);

  return doc;
}
