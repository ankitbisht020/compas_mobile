/** On the web, opens the document in a new tab and shows the browser's print dialog ("Save as PDF"). */
export async function saveAsPdf(html: string, title: string) {
  const win = window.open('', '_blank');
  if (!win) throw new Error('Allow pop-ups for this site to download the voucher.');
  win.document.open();
  win.document.write(html.replace('<title></title>', `<title>${title}</title>`));
  win.document.close();
  win.focus();
  // Give images and fonts a moment to load before printing.
  setTimeout(() => win.print(), 300);
}
