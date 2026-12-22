import { jsPDF } from "@moritzloewenstein/jspdf";

export default function example() {
  let name = prompt("What is your name?");
  const multiplier = Number.parseInt(prompt("Enter a number:") ?? "", 10) || 1;

  let doc = new jsPDF();
  doc.setFontSize(22);
  doc.text("Questions", 20, 20);
  doc.setFontSize(16);
  doc.text("This belongs to: " + name, 20, 30);

  for (let i = 1; i <= 12; i++) {
    doc.text(i + " x " + multiplier + " = ___", 20, 30 + i * 10);
  }

  doc.addPage();
  doc.setFontSize(22);
  doc.text("Answers", 20, 20);
  doc.setFontSize(16);

  for (let i = 1; i <= 12; i++) {
    doc.text(i + " x " + multiplier + " = " + i * multiplier, 20, 30 + i * 10);
  }

  return doc;
}
