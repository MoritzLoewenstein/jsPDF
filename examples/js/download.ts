// Shared by the classic-script demos. The application owns the object URL.
function downloadPDF(doc: import("jspdf").jsPDF, filename: string) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = URL.createObjectURL(new Blob([doc.toUint8Array()], { type: "application/pdf" }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
