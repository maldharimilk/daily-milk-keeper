import type { jsPDF } from "jspdf";
import { addDays, format } from "date-fns";
import { DailyEntry } from "@/types/milk";
import { renderGujaratiTextLines } from "./renderGujaratiForPdf";
export type BillPdfLabels = {
  date: string;
  morning: string;
  evening: string;
  totalLiterAndAmount: string;
  paymentHistory: string;
  prevMonth: string;
  currMonth: string;
  paidAmount: string;
  total: string;
  baki: string;
  jama: string;
  monthYear: string;
};

type CellAlign = "left" | "center" | "right";

export type SplitTableLayoutParams = {
  doc: jsPDF;
  margin: number;
  pageWidth: number;
  yPos: number;
  daysInMonth: number;
  monthStart: Date;
  entryByDate: Map<string, DailyEntry>;
  labels: BillPdfLabels;
  fontSize?: number;
  splitAtDay?: number;
  /** When true, table body only (Gujarati header row drawn as image above). */
  skipHeaderRow?: boolean;
  /** Top of full table box when header is a separate image above startY. */
  tableTopY?: number;
  /** Gujarati header image height when skipHeaderRow (default 8mm). */
  headerRowMm?: number;
  /** Match header column widths (Gujarati uses wider morning/evening). */
  colDate?: number;
  colMorn?: number;
  colEve?: number;
};

export type SummaryTableParams = {
  doc: jsPDF;
  margin: number;
  pageWidth: number;
  yPos: number;
  labels: BillPdfLabels;
  customerName: string;
  totalLiters: number;
  totalAmount: number;
  milkAmount: number;
  rateLine: string;
  previousBalance: number;
  previousJama: number;
  totalPaid: number;
  remainingAmount: number;
  jamaAmount: number;
  monthPayments: Array<{ date: Date; amount: number; note?: string }>;
  fontSize?: number;
  /** Render Gujarati labels in cells (same row layout as English). */
  useGuLabels?: boolean;
};

const fmtCell = (ltr: number) => {
  if (ltr === 0) return "-";
  return Number.isInteger(ltr) ? String(ltr) : ltr.toFixed(1);
};

const drawCell = (
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  fontSize: number,
  opts: { bold?: boolean; align?: CellAlign; fill?: [number, number, number]; textColor?: [number, number, number] } = {}
) => {
  if (opts.fill) {
    doc.setFillColor(opts.fill[0], opts.fill[1], opts.fill[2]);
    doc.rect(x, y, w, h, "FD");
  } else {
    doc.rect(x, y, w, h);
  }
  doc.setFontSize(fontSize);
  doc.setFont("helvetica", opts.bold ? "bold" : "normal");
  if (opts.textColor) {
    doc.setTextColor(opts.textColor[0], opts.textColor[1], opts.textColor[2]);
  } else {
    doc.setTextColor(0, 0, 0);
  }
  const pad = 1.2;
  const ty = y + h / 2 + fontSize * 0.15;
  const align = opts.align ?? "center";
  const tx =
    align === "left" ? x + pad : align === "right" ? x + w - pad : x + w / 2;
  doc.text(text, tx, ty, { align } as never);
  doc.setTextColor(0, 0, 0);
};

/** Split month grid: days 1–16 left, 17–31 right (reference bill style). */
export const drawSplitMonthTable = (params: SplitTableLayoutParams): number => {
  const {
    doc,
    margin,
    pageWidth,
    yPos: startY,
    daysInMonth,
    monthStart,
    entryByDate,
    labels,
    fontSize = 8,
  } = params;
  const splitAt = params.splitAtDay ?? 16;
  const tableW = pageWidth - margin * 2;
  const halfW = tableW / 2;
  const colDate = params.colDate ?? 14;
  const colMorn = params.colMorn ?? (halfW - colDate) / 2;
  const colEve = params.colEve ?? colMorn;
  const rowH = 5.2;
  const headerH = 6;
  const rows = splitAt;
  const skipHeader = params.skipHeaderRow ?? false;
  const bodyH = rows * rowH;
  const tableH = (skipHeader ? 0 : headerH) + bodyH;
  const headerRowMm = params.headerRowMm ?? 0;
  const boxTopY = skipHeader && params.tableTopY != null ? params.tableTopY : startY;
  const headerBand =
    skipHeader && params.tableTopY != null
      ? Math.max(startY - boxTopY, headerRowMm)
      : 0;
  const boxH =
    skipHeader && params.tableTopY != null ? headerBand + bodyH : tableH;

  let y = startY;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.2);
  doc.rect(margin, boxTopY, tableW, boxH);
  doc.line(margin + halfW, boxTopY, margin + halfW, boxTopY + boxH);
  if (skipHeader && headerBand > 0) {
    doc.line(margin, boxTopY + headerBand, margin + tableW, boxTopY + headerBand);
  }

  if (!skipHeader) {
    const drawHalfHeader = (x0: number) => {
      drawCell(doc, x0, y, colDate, headerH, labels.date, fontSize, { bold: true });
      drawCell(doc, x0 + colDate, y, colMorn, headerH, labels.morning, fontSize, { bold: true });
      drawCell(doc, x0 + colDate + colMorn, y, colEve, headerH, labels.evening, fontSize, {
        bold: true,
      });
    };
    drawHalfHeader(margin);
    drawHalfHeader(margin + halfW);
    y += headerH;
  }

  const tableBottom = boxTopY + boxH;
  const colLineStart = skipHeader ? boxTopY + headerBand : boxTopY;
  [margin, margin + halfW].forEach((x0) => {
    doc.line(x0 + colDate, colLineStart, x0 + colDate, tableBottom);
    doc.line(x0 + colDate + colMorn, colLineStart, x0 + colDate + colMorn, tableBottom);
    doc.line(x0 + colDate + colMorn + colEve, colLineStart, x0 + colDate + colMorn + colEve, tableBottom);
  });

  for (let row = 0; row < rows; row++) {
    const leftDay = row + 1;
    const rightDay = row + splitAt + 1;

    const drawDayCells = (x0: number, dayNum: number) => {
      const date = addDays(monthStart, dayNum - 1);
      const dateStr = format(date, "yyyy-MM-dd");
      const raw = dayNum <= daysInMonth ? entryByDate.get(dateStr) : undefined;
      const morning = raw?.morningLtr ?? 0;
      const evening = raw?.eveningLtr ?? 0;
      const dayLabel =
        dayNum <= daysInMonth ? String(dayNum).padStart(2, "0") : "";

      drawCell(doc, x0, y, colDate, rowH, dayLabel || "-", fontSize);
      drawCell(doc, x0 + colDate, y, colMorn, rowH, dayNum <= daysInMonth ? fmtCell(morning) : "-", fontSize);
      drawCell(
        doc,
        x0 + colDate + colMorn,
        y,
        colEve,
        rowH,
        dayNum <= daysInMonth ? fmtCell(evening) : "-",
        fontSize
      );
    };

    drawDayCells(margin, leftDay);
    drawDayCells(margin + halfW, rightDay);

    if (row < rows - 1) {
      doc.line(margin, y + rowH, margin + tableW, y + rowH);
    }
    y += rowH;
  }

  return boxTopY + boxH + 2;
};

const drawFullWidthRow = (
  doc: jsPDF,
  margin: number,
  pageWidth: number,
  y: number,
  h: number,
  left: string,
  right: string,
  fontSize: number,
  bold = false
) => {
  const w = pageWidth - margin * 2;
  doc.rect(margin, y, w, h);
  drawCell(doc, margin, y, w * 0.55, h, left, fontSize, { bold, align: "left" });
  drawCell(doc, margin + w * 0.55, y, w * 0.45, h, right, fontSize, { bold, align: "right" });
  return y + h;
};

const drawSectionBar = (
  doc: jsPDF,
  margin: number,
  pageWidth: number,
  y: number,
  h: number,
  title: string,
  fontSize: number
) => {
  const w = pageWidth - margin * 2;
  drawCell(doc, margin, y, w, h, title, fontSize, {
    bold: true,
    align: "center",
    fill: [240, 240, 240],
  });
  return y + h;
};

const drawTwoColSummary = (
  doc: jsPDF,
  margin: number,
  pageWidth: number,
  y: number,
  h: number,
  l1: string,
  v1: string,
  l2: string,
  v2: string,
  fontSize: number
) => {
  const w = pageWidth - margin * 2;
  const half = w / 2;
  doc.rect(margin, y, w, h);
  doc.line(margin + half, y, margin + half, y + h);
  drawCell(doc, margin, y, half * 0.6, h, l1, fontSize, { align: "left" });
  drawCell(doc, margin + half * 0.6, y, half * 0.4, h, v1, fontSize, { align: "right" });
  drawCell(doc, margin + half, y, half * 0.6, h, l2, fontSize, { align: "left" });
  drawCell(doc, margin + half + half * 0.6, y, half * 0.4, h, v2, fontSize, { align: "right" });
  return y + h;
};

const drawFullWidthRowBilingual = async (
  doc: jsPDF,
  margin: number,
  pageWidth: number,
  y: number,
  h: number,
  left: string,
  right: string,
  fontSize: number,
  useGu: boolean,
  bold = false
) => {
  const w = pageWidth - margin * 2;
  doc.rect(margin, y, w, h);
  await drawLeftCell(doc, margin, y, w * 0.55, h, left, fontSize, useGu, bold);
  drawCell(doc, margin + w * 0.55, y, w * 0.45, h, right, fontSize, { bold, align: "right" });
  return y + h;
};

const drawSectionBarBilingual = async (
  doc: jsPDF,
  margin: number,
  pageWidth: number,
  y: number,
  h: number,
  title: string,
  fontSize: number,
  useGu: boolean
) => {
  const w = pageWidth - margin * 2;
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, y, w, h, "F");
  doc.setDrawColor(0, 0, 0);
  doc.rect(margin, y, w, h);
  if (useGu && !isLatinOnly(title)) {
    await placeGuInCell(doc, margin, y, w, h, title, fontSize, true);
  } else {
    drawCell(doc, margin, y, w, h, title, fontSize, { bold: true, align: "center" });
  }
  return y + h;
};

const drawTwoColSummaryBilingual = async (
  doc: jsPDF,
  margin: number,
  pageWidth: number,
  y: number,
  h: number,
  l1: string,
  v1: string,
  l2: string,
  v2: string,
  fontSize: number,
  useGu: boolean
) => {
  const w = pageWidth - margin * 2;
  const half = w / 2;
  doc.rect(margin, y, w, h);
  doc.line(margin + half, y, margin + half, y + h);
  await drawLeftCell(doc, margin, y, half * 0.58, h, l1, fontSize, useGu);
  drawCell(doc, margin + half * 0.58, y, half * 0.42, h, v1, fontSize, { align: "right" });
  await drawLeftCell(doc, margin + half, y, half * 0.58, h, l2, fontSize, useGu);
  drawCell(doc, margin + half + half * 0.58, y, half * 0.42, h, v2, fontSize, { align: "right" });
  return y + h;
};

/** Bordered summary + payment rows below the split table. */
export const drawBillSummaryTable = async (params: SummaryTableParams): Promise<number> => {
  const {
    doc,
    margin,
    pageWidth,
    yPos: startY,
    labels,
    totalLiters,
    totalAmount,
    rateLine,
    previousBalance,
    totalPaid,
    remainingAmount,
    jamaAmount,
    monthPayments,
    fontSize = 9,
    useGuLabels = false,
  } = params;
  const rowH = 6;
  let y = startY;

  y = await drawFullWidthRowBilingual(
    doc,
    margin,
    pageWidth,
    y,
    rowH,
    params.customerName,
    rateLine,
    fontSize,
    useGuLabels
  );
  y = await drawFullWidthRowBilingual(
    doc,
    margin,
    pageWidth,
    y,
    rowH,
    labels.totalLiterAndAmount,
    `${totalLiters.toFixed(1)}L / ${formatAmountInline(totalAmount)}`,
    fontSize,
    useGuLabels,
    true
  );

  y = await drawSectionBarBilingual(
    doc,
    margin,
    pageWidth,
    y,
    rowH,
    labels.paymentHistory,
    fontSize,
    useGuLabels
  );

  if (monthPayments.length === 0) {
    y = await drawFullWidthRowBilingual(
      doc,
      margin,
      pageWidth,
      y,
      rowH,
      "-",
      formatAmountInline(0),
      fontSize,
      false
    );
  } else {
    for (const p of monthPayments) {
      const dateStr = format(p.date, "dd MMM yyyy, h:mm a");
      y = await drawFullWidthRowBilingual(
        doc,
        margin,
        pageWidth,
        y,
        rowH,
        dateStr,
        formatAmountInline(p.amount),
        fontSize - 0.5,
        false
      );
    }
  }

  const balanceLabel = jamaAmount > 0 ? labels.jama : labels.baki;
  const balanceVal =
    jamaAmount > 0 ? formatAmountInline(jamaAmount) : formatAmountInline(remainingAmount);

  y = await drawTwoColSummaryBilingual(
    doc,
    margin,
    pageWidth,
    y,
    rowH,
    labels.prevMonth,
    formatAmountInline(previousBalance),
    labels.currMonth,
    formatAmountInline(params.totalAmount),
    fontSize,
    useGuLabels
  );
  y = await drawTwoColSummaryBilingual(
    doc,
    margin,
    pageWidth,
    y,
    rowH,
    labels.paidAmount,
    formatAmountInline(totalPaid),
    balanceLabel,
    balanceVal,
    fontSize,
    useGuLabels
  );

  return y + 2;
};

const formatAmountInline = (amount: number) =>
  "Rs. " + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

const isLatinOnly = (text: string) => /^[\x00-\x7F\s.,:;()\-/Rs₹0-9]+$/.test(text);

/** Place Gujarati text inside a table cell (Helvetica cannot draw Gujarati). */
const placeGuInCell = async (
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  fontPt = 9,
  bold = false
): Promise<boolean> => {
  if (!text.trim()) return false;
  const img = await renderGujaratiTextLines([{ text, fontSizePt: fontPt, bold }], w - 1, {
    compact: true,
  });
  if (!img) return false;
  const ih = Math.min(h - 0.6, (img.heightPx / img.widthPx) * (w - 1));
  doc.addImage(img.dataUrl, "PNG", x + 0.5, y + (h - ih) / 2, w - 1, ih);
  return true;
};

const drawLeftCell = async (
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  fontSize: number,
  useGu: boolean,
  bold = false
) => {
  if (useGu && !isLatinOnly(text)) {
    const ok = await placeGuInCell(doc, x, y, w, h, text, fontSize, bold);
    if (ok) return;
  }
  drawCell(doc, x, y, w, h, text, fontSize, { bold, align: "left" });
};

export type BillHeaderLayout = {
  yPos: number;
  contentWidth: number;
  monthBoxY: number;
  monthBoxH: number;
  barBoxY: number;
  barBoxH: number;
};

/** Boxed header + customer status bar (reference style). */
export const drawBillHeaderBoxes = (
  doc: jsPDF,
  margin: number,
  pageWidth: number,
  yPos: number,
  businessName: string,
  monthYearLine: string,
  customerBar: string,
  options?: { skipMonthText?: boolean; skipBarText?: boolean }
): BillHeaderLayout => {
  const w = pageWidth - margin * 2;
  let y = yPos;
  const boxH = 8;
  const monthBoxH = boxH - 1;
  const barBoxH = 7;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.25);
  doc.rect(margin, y, w, boxH);
  drawCell(doc, margin, y, w, boxH, businessName, 14, { bold: true, align: "center" });
  y += boxH;

  const monthBoxY = y;
  doc.rect(margin, y, w, monthBoxH);
  if (!options?.skipMonthText && monthYearLine) {
    drawCell(doc, margin, y, w, monthBoxH, monthYearLine, 10, { align: "center" });
  }
  y += monthBoxH;

  const barBoxY = y;
  if (!options?.skipBarText && customerBar) {
    drawCell(doc, margin, y, w, barBoxH, customerBar, 9, {
      bold: true,
      align: "center",
      fill: [70, 70, 70],
      textColor: [255, 255, 255],
    });
  } else {
    doc.setFillColor(70, 70, 70);
    doc.rect(margin, y, w, barBoxH, "F");
    doc.setDrawColor(0, 0, 0);
    doc.rect(margin, y, w, barBoxH);
  }
  y += barBoxH;

  return {
    yPos: y + 3,
    contentWidth: w,
    monthBoxY,
    monthBoxH,
    barBoxY,
    barBoxH,
  };
};

export const getSplitTableColumnWidths = (pageWidth: number, margin: number, gu = false) => {
  const tableW = pageWidth - margin * 2;
  const halfW = tableW / 2;
  const colDate = gu ? 11 : 14;
  const colMorn = (halfW - colDate) / 2;
  const colEve = colMorn;
  return { tableW, halfW, colDate, colMorn, colEve, headerCols: [colDate, colMorn, colEve, colDate, colMorn, colEve] };
};
