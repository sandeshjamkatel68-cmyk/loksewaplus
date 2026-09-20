/** Renders a study material's title + plain-text content into a downloadable PDF, client-side. */
export async function exportStudyMaterialPdf(title: string, content: string) {
  // Loaded on demand: jsPDF is large and only needed on this click.
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(title, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 20 + 12;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const paragraphs = content.split("\n");
  for (const paragraph of paragraphs) {
    const lines = paragraph.length ? doc.splitTextToSize(paragraph, maxWidth) : [""];
    for (const line of lines) {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 16;
    }
  }

  doc.save(`${title.slice(0, 60).replace(/[^\w\s-]/g, "").trim() || "study-material"}.pdf`);
}
