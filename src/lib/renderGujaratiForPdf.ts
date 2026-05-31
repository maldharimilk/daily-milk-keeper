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

/** Gujarati lines centered (for UPI header/footer above/below QR). */
export const renderGujaratiCenteredLines = async (
  lines: GujaratiTextLine[],
  widthMm = 170
): Promise<{ dataUrl: string; widthPx: number; heightPx: number } | null> => {
  if (typeof document === "undefined" || lines.length === 0) return null;

  try {
    await ensureGujaratiFont();
    const html2canvas = (await import("html2canvas")).default;

    const container = document.createElement("div");
    container.style.cssText = [
      "position:fixed",
      "left:-10000px",
      "top:0",
      `width:${widthMm}mm`,
      "padding:2mm 0",
      "text-align:center",
      'font-family:"Noto Sans Gujarati",sans-serif',
      "font-size:11pt",
      "line-height:1.45",
      "color:#000",
      "background:#fff",
      "box-sizing:border-box",
    ].join(";");

    lines.forEach((line) => {
      const p = document.createElement("p");
      p.style.cssText = `margin:0 0 3px 0;text-align:center;font-size:${line.fontSizePt ?? 10}pt;${
        line.bold ? "font-weight:600;" : "font-weight:400;"
      }`;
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
    console.warn("Could not render centered Gujarati text:", error);
    return null;
  }
};

/** Height (mm) reserved for Gujarati table header row in the PDF grid. */
export const GUJARATI_TABLE_HEADER_MM = 9;

/** One horizontal row of Gujarati column headers (matches English table header layout). */
export const renderGujaratiTableHeaderRow = async (
  cells: string[],
  colWidthsMm: number[],
  totalWidthMm: number,
  fontSizePt = 9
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

    const table = document.createElement("table");
    table.style.cssText = [
      "width:100%",
      "border-collapse:collapse",
      "table-layout:fixed",
      `height:${GUJARATI_TABLE_HEADER_MM}mm`,
    ].join(";");

    const tr = document.createElement("tr");
    cells.forEach((text, index) => {
      const td = document.createElement("td");
      const w = colWidthsMm[index] ?? 20;
      td.style.cssText = [
        `width:${w}mm`,
        "border:1px solid #000",
        "text-align:center",
        "vertical-align:middle",
        `font-size:${fontSizePt}pt`,
        "font-weight:600",
        "line-height:1.35",
        "padding:4px 2px",
        "overflow:visible",
        "white-space:nowrap",
      ].join(";");
      td.textContent = text;
      tr.appendChild(td);
    });
    table.appendChild(tr);
    container.appendChild(table);

    document.body.appendChild(container);
    const canvas = await html2canvas(container, {
      scale: 2.5,
      backgroundColor: "#ffffff",
      logging: false,
    });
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

export type GujaratiSummaryRow = {
  left: string;
  right: string;
  bold?: boolean;
  section?: boolean;
};

/** Bordered two-column summary block (payment history, totals) in Gujarati. */
export const renderGujaratiSummaryTable = async (
  rows: GujaratiSummaryRow[],
  widthMm = 180
): Promise<{ dataUrl: string; widthPx: number; heightPx: number } | null> => {
  if (typeof document === "undefined" || rows.length === 0) return null;

  try {
    await ensureGujaratiFont();
    const html2canvas = (await import("html2canvas")).default;

    const container = document.createElement("div");
    container.style.cssText = [
      "position:fixed",
      "left:-10000px",
      "top:0",
      `width:${widthMm}mm`,
      "padding:0",
      'font-family:"Noto Sans Gujarati",sans-serif',
      "font-size:9pt",
      "color:#000",
      "background:#fff",
      "box-sizing:border-box",
    ].join(";");

    const table = document.createElement("table");
    table.style.cssText = "width:100%;border-collapse:collapse;table-layout:fixed;";

    rows.forEach((row) => {
      const tr = document.createElement("tr");
      const left = document.createElement("td");
      const right = document.createElement("td");
      const border = "1px solid #000";
      const bg = row.section ? "#f0f0f0" : "#fff";
      const weight = row.bold || row.section ? "600" : "400";
      left.style.cssText = `border:${border};padding:3px 4px;width:58%;font-weight:${weight};background:${bg};`;
      right.style.cssText = `border:${border};padding:3px 4px;width:42%;text-align:right;font-weight:${weight};background:${bg};`;
      left.textContent = row.left;
      right.textContent = row.right;
      tr.appendChild(left);
      tr.appendChild(right);
      table.appendChild(tr);
    });

    container.appendChild(table);
    document.body.appendChild(container);
    const canvas = await html2canvas(container, { scale: 2.5, backgroundColor: "#ffffff" });
    document.body.removeChild(container);

    return {
      dataUrl: canvas.toDataURL("image/png"),
      widthPx: canvas.width,
      heightPx: canvas.height,
    };
  } catch (error) {
    console.warn("Could not render Gujarati summary table:", error);
    return null;
  }
};

/** Centered single line for header bar (white on gray). */
export const renderGujaratiBarLine = async (
  text: string,
  widthMm = 180,
  fontSizePt = 9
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
      `width:${widthMm}mm`,
      "padding:2px 4px",
      "background:#464646",
      'font-family:"Noto Sans Gujarati",sans-serif',
      `font-size:${fontSizePt}pt`,
      "font-weight:600",
      "color:#fff",
      "text-align:center",
      "box-sizing:border-box",
    ].join(";");
    container.textContent = text;
    document.body.appendChild(container);
    const canvas = await html2canvas(container, { scale: 2.5, backgroundColor: "#464646" });
    document.body.removeChild(container);
    return {
      dataUrl: canvas.toDataURL("image/png"),
      widthPx: canvas.width,
      heightPx: canvas.height,
    };
  } catch {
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
