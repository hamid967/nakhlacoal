/**
 * Captures the rendered LuxuryInvoiceTemplate DOM node into a crisp A4 PDF
 * preserving Arabic typography, trademark medallion, gold rules, ZATCA QR, and Code 128 barcode.
 */
export async function exportInvoiceElementToPdf(
  elementId: string,
  filename = 'palm-charcoal-invoice.pdf',
): Promise<boolean> {
  const el = document.getElementById(elementId);
  if (!el) return false;

  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const canvas = await html2canvas(el, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#FFFFFF',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 6;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;

  let renderW = maxW;
  let renderH = (canvas.height * renderW) / canvas.width;

  if (renderH > maxH) {
    renderH = maxH;
    renderW = (canvas.width * renderH) / canvas.height;
  }

  const offsetX = (pageWidth - renderW) / 2;
  pdf.addImage(imgData, 'PNG', offsetX, margin, renderW, renderH, undefined, 'FAST');
  pdf.save(filename);
  return true;
}
