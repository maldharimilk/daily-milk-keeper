const MAX_EDGE_PX = 400;
const MAX_BYTES = 180_000;
const JPEG_QUALITY = 0.82;

/** Compress an uploaded QR image for storage in users.upi_qr_image. */
export async function readAndCompressQrImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a JPG or PNG image.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image is too large. Please use a photo under 5 MB.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the image file."));
    reader.readAsDataURL(file);
  });

  const img = await loadImage(dataUrl);
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process the image.");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  let quality = JPEG_QUALITY;
  let compressed = canvas.toDataURL("image/jpeg", quality);
  while (compressed.length > MAX_BYTES && quality > 0.45) {
    quality -= 0.08;
    compressed = canvas.toDataURL("image/jpeg", quality);
  }

  if (compressed.length > MAX_BYTES) {
    throw new Error("QR image is still too large. Try a smaller screenshot.");
  }

  return compressed;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Invalid image file."));
    img.src = src;
  });
}

/** jsPDF image format from a data URL. */
export function dataUrlImageFormat(dataUrl: string): "PNG" | "JPEG" {
  if (/^data:image\/jpe?g/i.test(dataUrl)) return "JPEG";
  return "PNG";
}
