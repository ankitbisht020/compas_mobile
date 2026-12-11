import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/** Turns HTML into a PDF and opens the share sheet, so it can be saved to Files or sent on WhatsApp. */
export async function saveAsPdf(html: string, title: string) {
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
  } else {
    await Print.printAsync({ uri });
  }
}
