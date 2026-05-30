const GUJARATI_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600&display=swap";

let gujaratiFontReady = false;

const ensureGujaratiFont = async (): Promise<void> => {
  if (gujaratiFontReady) return;

  if (!document.querySelector('link[data-bill-pdf-gujarati-font]')) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = GUJARATI_FONT_URL;
    link.setAttribute("data-bill-pdf-gujarati-font", "true");
    document.head.appendChild(link);
  }

  await document.fonts.load('12px "Noto Sans Gujarati"');
  await document.fonts.ready;
  gujaratiFontReady = true;
};

export type GujaratiTextLine = {
  text: string;
  fontSizePt?: number;
  bold?: boolean;
};

export type GujaratiRenderOptions = {
  widthMm?: number;
  /** Tighter line spacing for summary blocks (matches English bill density) */
  compact?: boolean;
};

/** Render Gujarati lines as a PNG for embedding in jsPDF (Helvetica cannot render Gujarati). */
export const renderGujaratiTextLines = async (
  lines: GujaratiTextLine[],
  widthMm = 170,
  options: GujaratiRenderOptions = {}
): Promise<{ dataUrl: string; widthPx: number; heightPx: number } | null> => {
  if (typeof document === "undefined" || lines.length === 0) return null;

  const compact = options.compact ?? false;
  const w = options.widthMm ?? widthMm;

  try {
    await ensureGujaratiFont();
    const html2canvas = (await import("html2canvas")).default;

    const container = document.createElement("div");
    container.style.cssText = [
      "position:fixed",
      "left:-10000px",
      "top:0",
      `width:${w}mm`,
      compact ? "padding:1mm 0" : "padding:3mm 2mm",
      'font-family:"Noto Sans Gujarati",sans-serif',
      "font-size:11pt",
      compact ? "line-height:1.2" : "line-height:1.5",
      "color:#000",
      "background:#fff",
      "box-sizing:border-box",
    ].join(";");

    lines.forEach((line) => {
      const p = document.createElement("p");
      p.style.cssText = `margin:0;font-size:${line.fontSizePt ?? 10}pt;${
        compact ? "padding:0 0 1px 0;" : "margin:0 0 2px 0;"
      }${line.bold ? "font-weight:600;" : "font-weight:400;"}`;
      p.textContent = line.text;
      container.appendChild(p);
    });

    document.body.appendChild(container);
    const canvas = await html2canvas(container, { scale: 2.5, backgroundColor: "#ffffff" });
    document.body.removeChild(container);

    return {
      dataUrl: canvas.toDataURL("image/png"),
      widthPx: canvas.width,
      heightPx: canvas.height,
    };
  } catch (error) {
    console.warn("Could not render Gujarati text block:", error);
    return null;
  }
};

/** One horizontal row of Gujarati column headers (matches English table header layout). */
export const renderGujaratiTableHeaderRow = async (
  cells: string[],
  colWidthsMm: number[],
  totalWidthMm: number,
  fontSizePt = 10
): Promise<{ dataUrl: string; widthPx: number; heightPx: number } | null> => {
  if (typeof document === "undefined" || cells.length === 0) return null;

  try {
    await ensureGujaratiFont();
    const html2canvas = (await import("html2canvas")).default;

    const container = document.createElement("div");
    container.style.cssText = [
      "position:fixed",
      "left:-10000px",
      "top:0",
      `width:${totalWidthMm}mm`,
      "padding:0",
      'font-family:"Noto Sans Gujarati",sans-serif',
      "color:#000",
      "background:#fff",
      "box-sizing:border-box",
    ].join(";");

    const row = document.createElement("div");
    row.style.cssText = "display:flex;flex-direction:row;align-items:flex-end;width:100%;";

    cells.forEach((text, index) => {
      const cell = document.createElement("div");
      const w = colWidthsMm[index] ?? 20;
      cell.style.cssText = [
        `flex:0 0 ${w}mm`,
        `width:${w}mm`,
        `max-width:${w}mm`,
        `font-size:${fontSizePt}pt`,
        "font-weight:600",
        "line-height:1.15",
        "overflow:hidden",
        "word-break:break-word",
      ].join(";");
      cell.textContent = text;
      row.appendChild(cell);
    });

    container.appendChild(row);
    document.body.appendChild(container);
    const canvas = await html2canvas(container, { scale: 2.5, backgroundColor: "#ffffff" });
    document.body.removeChild(container);

    return {
      dataUrl: canvas.toDataURL("image/png"),
      widthPx: canvas.width,
      heightPx: canvas.height,
    };
  } catch (error) {
    console.warn("Could not render Gujarati table header row:", error);
    return null;
  }
};

export const renderGujaratiInstructionsImage = async (
  title: string,
  lines: string[]
): Promise<{ dataUrl: string; widthPx: number; heightPx: number } | null> => {
  if (typeof document === "undefined") return null;

  try {
    await ensureGujaratiFont();
    const html2canvas = (await import("html2canvas")).default;

    const container = document.createElement("div");
    container.style.cssText = [
      "position:fixed",
      "left:-10000px",
      "top:0",
      "width:170mm",
      "padding:4mm 2mm",
      'font-family:"Noto Sans Gujarati",sans-serif',
      "font-size:11pt",
      "line-height:1.55",
      "color:#000",
      "background:#fff",
      "box-sizing:border-box",
    ].join(";");

    const titleEl = document.createElement("p");
    titleEl.style.cssText = "font-weight:600;margin:0 0 6px 0;font-size:12pt;";
    titleEl.textContent = title;
    container.appendChild(titleEl);

    const list = document.createElement("ol");
    list.style.cssText = "margin:0;padding-left:1.4em;";
    lines.forEach((line) => {
      const item = document.createElement("li");
      item.style.marginBottom = "3px";
      item.textContent = line;
      list.appendChild(item);
    });
    container.appendChild(list);

    document.body.appendChild(container);
    const canvas = await html2canvas(container, {
      scale: 2,
      backgroundColor: "#ffffff",
    });
    document.body.removeChild(container);

    return {
      dataUrl: canvas.toDataURL("image/png"),
      widthPx: canvas.width,
      heightPx: canvas.height,
    };
  } catch (error) {
    console.warn("Could not render Gujarati bill instructions:", error);
    return null;
  }
};
