import { downloadBlobAsFile } from "@/lib/pdfGenerator";

export type ShareBillPdfResult = "shared_file" | "whatsapp_opened" | "cancelled";

export async function shareBillPdfOnWhatsApp(options: {
  blob: Blob;
  fileName: string;
  customerName: string;
  customerPhone?: string;
  monthLabel: string;
  viewLink?: string | null;
  messageText: string;
}): Promise<ShareBillPdfResult> {
  const { blob, fileName, customerName, customerPhone, monthLabel, viewLink, messageText } =
    options;

  const file = new File([blob], fileName, { type: "application/pdf" });
  const shareText = messageText
    .replace("{name}", customerName)
    .replace("{month}", monthLabel);

  if (typeof navigator.share === "function") {
    try {
      const payload: ShareData = {
        files: [file],
        title: `${customerName} — ${monthLabel}`,
        text: shareText + (viewLink ? `\n${viewLink}` : ""),
      };
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share(payload);
        return "shared_file";
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  downloadBlobAsFile(blob, fileName);

  const digits = (customerPhone || "").replace(/\D/g, "");
  const waPhone = digits.length >= 10 ? `91${digits.slice(-10)}` : "";
  const fullText = shareText + (viewLink ? `\n\n${viewLink}` : "");
  const url = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(fullText)}`
    : `https://wa.me/?text=${encodeURIComponent(fullText)}`;

  window.open(url, "_blank", "noopener,noreferrer");
  return "whatsapp_opened";
}
