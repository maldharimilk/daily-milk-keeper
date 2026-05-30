import { Customer, DailyEntry, Payment, BillItem } from "@/types/milk";
import { format, getDaysInMonth, startOfMonth, addDays } from "date-fns";
import { getCustomerPriceForDate, getCustomerPriceForMonth } from "@/lib/priceUtils";
import {
  computeEntryDayAmount,
  computeMonthMilkAmount,
  getBuffaloPrice,
  getCowPrice,
  isDualMilkCustomer,
  normalizeEntry,
} from "@/lib/dualMilkUtils";
import { Language } from "./translations";
import { getTranslation } from "./translations";
import { supabase } from "./supabase";
import {
  BILL_PDF_INSTRUCTIONS_LINES,
  BILL_PDF_INSTRUCTIONS_TITLE,
} from "./billPdfInstructions";
import {
  renderGujaratiInstructionsImage,
  renderGujaratiTextLines,
  renderGujaratiTableHeaderRow,
  GUJARATI_TABLE_HEADER_MM,
  renderGujaratiSummaryTable,
  renderGujaratiBarLine,
  renderGujaratiCenteredLines,
  type GujaratiTextLine,
  type GujaratiSummaryRow,
} from "./renderGujaratiForPdf";
import { translateMonthName } from "./dayUtils";
import { normalizeEntryDateStr } from "./storage";
import {
  drawBillHeaderBoxes,
  drawBillSummaryTable,
  drawSplitMonthTable,
  getSplitTableColumnWidths,
  type BillPdfLabels,
} from "./billPdfTableLayout";

// Dynamic import for QR code generation
const generateQRCode = async (text: string): Promise<string> => {
  try {
    const QRCode = await import("qrcode");
    // Generate QR code as data URL (base64 image)
    const dataUrl = await QRCode.default.toDataURL(text, {
      width: 200,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    });
    return dataUrl;
  } catch (error: any) {
    console.error("Error generating QR code:", error);
    // Return empty string if QR code generation fails
    return "";
  }
};

// Dynamic import for jsPDF
const loadJsPDF = async () => {
  try {
    const jsPDFModule = await import("jspdf");
    return jsPDFModule.jsPDF || jsPDFModule.default || jsPDFModule;
  } catch (error: any) {
    const errorMsg = error?.message || String(error);
    if (errorMsg.includes("Failed to resolve") || 
        errorMsg.includes("Cannot find module") || 
        errorMsg.includes("does not exist") ||
        errorMsg.includes("Failed to resolve import")) {
      throw new Error("PDF library not installed. Please run: npm install jspdf");
    }
    throw new Error(`PDF generation failed: ${errorMsg}`);
  }
};

interface BillData {
  customer: Customer;
  entries: DailyEntry[];
  payments: Payment[];
  billItems?: BillItem[];
  year: number;
  month: number;
  totalLiters: number;
  totalAmount: number;
  totalPaid: number;
  remainingAmount: number;
  jamaAmount?: number; // Advance credit when customer overpaid this month
  previousBalance?: number; // Baki carried forward from previous month
  previousJama?: number; // Jama (advance) carried forward from previous month
  language: Language;
  t: (key: string) => string;
}

export const generateCustomerBillPDF = async (
  billData: BillData
): Promise<{ blob: Blob; fileName: string }> => {
  const PDF = await loadJsPDF();
  const {
    customer,
    entries,
    payments,
    billItems = [],
    year,
    month,
    totalLiters,
    totalAmount,
    totalPaid,
    remainingAmount,
    jamaAmount = 0,
    previousBalance = 0,
    previousJama = 0,
    language,
    t,
  } = billData;
  
  // Get user's business name and UPI ID (or use defaults)
  // Fetch DIRECTLY from Supabase for latest data, bypassing cache
  let businessName = "Maldhari Milk Management";
  let upiId = "";
  
  try {
    // Get current user's mobile from localStorage to query Supabase
    const { getUser } = await import("./storage");
    const currentUser = getUser();
    
    if (currentUser?.mobile) {
      // Query Supabase DIRECTLY to get latest business_name AND upi_id in one query
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('business_name, upi_id')
        .eq('mobile', currentUser.mobile)
        .single();
      
      if (userError) {
        console.warn("Error fetching user settings from Supabase:", userError);
      }
      
      if (!userError && userData) {
        // Set business name
        if (userData.business_name && userData.business_name.trim()) {
          businessName = userData.business_name.trim();
        }
        
        // Set UPI ID
        if (userData.upi_id && userData.upi_id.trim()) {
          upiId = userData.upi_id.trim();
        }
      }
    }
    
    // Fallback to storage if Supabase query fails
    if (businessName === "Maldhari Milk Management" && currentUser?.businessName && currentUser.businessName.trim()) {
      businessName = currentUser.businessName.trim();
    }
    
    if (!upiId && currentUser?.upiId && currentUser.upiId.trim()) {
      upiId = currentUser.upiId.trim();
    }
  } catch (error) {
    // Keep default if all fails
    console.warn("Could not fetch business name from Supabase, using default:", error);
    try {
      const { getUser } = await import("./storage");
      const user = getUser();
      if (user?.businessName && user.businessName.trim()) {
        businessName = user.businessName.trim();
      }
      if (user?.upiId && user.upiId.trim()) {
        upiId = user.upiId.trim();
      }
    } catch (e) {
      // Keep default
    }
  }

  const useGu = language === "gu";
  const tPdf = (key: string) => getTranslation(key, useGu ? "gu" : "en");
  /** jsPDF Helvetica cannot render Gujarati — use English for addText() only */
  const tHelv = (key: string) => getTranslation(key, "en");
  const pdfDayName = (date: Date) => format(date, "EEE");
  const formatAmount = (amount: number) => {
    const prefix = useGu ? "Rs. " : "Rs. ";
    return prefix + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };
  const doc = new PDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const TABLE_ROW_H = 6;
  const TABLE_FONT = 9;
  const HEADER_FONT = 10;
  const contentWidthMm = () => pageWidth - margin * 2;
  let yPos = margin;

  const addText = (text: string, x: number, y: number, size: number = 12, style: string = "normal", align: string = "left") => {
    doc.setFontSize(size);
    doc.setFont("helvetica", style);
    
    const options: any = {};
    if (align === "center") {
      options.align = "center";
    } else if (align === "right") {
      options.align = "right";
    }
    
    try {
      doc.text(text, x, y, options);
    } catch (e) {
      // If text is too long or has issues, truncate it
      const maxLength = 100;
      if (text.length > maxLength) {
        doc.text(text.substring(0, maxLength) + "...", x, y, options);
      } else {
        console.warn("Could not render text:", text);
      }
    }
  };

  // Helper function to add line
  const addLine = (x1: number, y1: number, x2: number, y2: number) => {
    doc.line(x1, y1, x2, y2);
  };

  const ensurePageSpace = (minY = 270) => {
    if (yPos > minY) {
      doc.addPage();
      yPos = margin;
    }
  };

  const addGuImageBlock = async (lines: GujaratiTextLine[], compact = false) => {
    const img = await renderGujaratiTextLines(lines, contentWidthMm(), { compact });
    if (!img) return false;
    const w = contentWidthMm();
    const h = (img.heightPx / img.widthPx) * w;
    if (yPos + h > pageHeight - margin - 12) {
      doc.addPage();
      yPos = margin;
    }
    doc.addImage(img.dataUrl, "PNG", margin, yPos, w, h);
    yPos += h + (compact ? 1 : 3);
    return true;
  };

  const addGuCenteredBlock = async (lines: GujaratiTextLine[]) => {
    const w = contentWidthMm();
    const img = await renderGujaratiCenteredLines(lines, w);
    if (!img) return false;
    const h = (img.heightPx / img.widthPx) * w;
    if (yPos + h > pageHeight - margin - 12) {
      doc.addPage();
      yPos = margin;
    }
    doc.addImage(img.dataUrl, "PNG", margin, yPos, w, h);
    yPos += h + 4;
    return true;
  };

  const addGuTableHeaderRow = async (headers: string[], colWidths: number[]) => {
    const img = await renderGujaratiTableHeaderRow(
      headers,
      colWidths,
      contentWidthMm(),
      HEADER_FONT
    );
    if (!img) return false;
    const w = contentWidthMm();
    const h = (img.heightPx / img.widthPx) * w;
    if (yPos + h > pageHeight - margin - 12) {
      doc.addPage();
      yPos = margin;
    }
    doc.addImage(img.dataUrl, "PNG", margin, yPos, w, h);
    yPos += h + 2;
    return true;
  };

  const drawTableHeadersHelv = (headers: string[], colWidths: number[]) => {
    let xPos = margin;
    headers.forEach((header, index) => {
      addText(header, xPos, yPos, HEADER_FONT, "bold");
      xPos += colWidths[index];
    });
    yPos += 6;
    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 5;
  };

  const addLabelLine = async (text: string, size: number, bold = false) => {
    if (useGu) {
      await addGuImageBlock([{ text, fontSizePt: size, bold }]);
    } else {
      addText(text, margin, yPos, size, bold ? "bold" : "normal");
      yPos += bold ? 7 : 6;
    }
  };

  const fmtLtrCell = (value: number | null | undefined) => {
    if (value == null) return "-";
    return value.toFixed(1);
  };


  const monthStart = startOfMonth(new Date(year, month));
  const monthNameEn = format(monthStart, "MMMM");
  const monthLabel = useGu
    ? `${translateMonthName(monthNameEn, "gu")} ${year}`
    : `${monthNameEn} ${year}`;

  const milkAmount = computeMonthMilkAmount(entries, customer, year, month);
  const billItemsTotal = billItems.reduce((sum, item) => sum + item.totalAmount, 0);
  const openingBalance = customer.openingBalance || 0;
  const isFirstMonth = previousBalance === 0 && entries.length > 0;
  const currentMonthOpeningBalance = isFirstMonth ? openingBalance : 0;
  const dualMilk = isDualMilkCustomer(customer);
  const daysInMonth = getDaysInMonth(new Date(year, month));
  const entryByDate = new Map(
    entries.map((e) => [normalizeEntryDateStr(e.date), e])
  );
  const monthPayments = payments
    .filter((p) => {
      const d = new Date(normalizeEntryDateStr(p.date) + "T12:00:00");
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .map((p) => ({
      date: new Date(normalizeEntryDateStr(p.date) + "T12:00:00"),
      amount: p.amount,
      note: p.note,
    }));

  const lbl = (key: string) => (useGu ? tPdf(key) : tHelv(key));
  const useSplitTableLayout = !dualMilk;

  const billTableLabels: BillPdfLabels = {
    date: lbl("detail.day"),
    morning: lbl("entry.morning"),
    evening: lbl("entry.evening"),
    totalLiterAndAmount: lbl("billing.totalLiterAndAmount"),
    paymentHistory: lbl("billing.paymentHistory"),
    prevMonth: lbl("billing.prevMonth"),
    currMonth: lbl("billing.currMonth"),
    paidAmount: lbl("billing.paidAmount"),
    total: lbl("billing.grandTotal"),
    baki: lbl("billing.totalBaki"),
    jama: lbl("detail.jama"),
    monthYear: "",
  };

  if (useSplitTableLayout) {
    const monthNameDisplay = useGu ? translateMonthName(monthNameEn, "gu") : monthNameEn;
    const monthYearLine = lbl("billing.monthYearLine")
      .replace("{month}", monthNameDisplay)
      .replace("{monthNum}", String(month + 1))
      .replace("{year}", String(year));

    let customerBar = `${customer.name}`;
    if (jamaAmount > 0) {
      customerBar += ` - ${lbl("detail.jama")} ${formatAmount(jamaAmount)}`;
    } else if (remainingAmount > 0) {
      customerBar += ` - ${lbl("detail.remaining")} ${formatAmount(remainingAmount)}`;
    } else {
      customerBar += useGu ? ` - ${lbl("detail.totalPaid")} ✓` : " - Paid";
    }

    const headerLayout = drawBillHeaderBoxes(
      doc,
      margin,
      pageWidth,
      yPos,
      businessName,
      useGu ? "" : monthYearLine,
      useGu ? "" : customerBar,
      { skipMonthText: useGu, skipBarText: useGu }
    );
    yPos = headerLayout.yPos;

    const cols = getSplitTableColumnWidths(pageWidth, margin);
    const tableTopY = yPos;
    let guTableHeaderPlaced = false;

    if (useGu) {
      const w = headerLayout.contentWidth;
      const monthImg = await renderGujaratiTextLines(
        [{ text: monthYearLine, fontSizePt: 10 }],
        w,
        { compact: true }
      );
      if (monthImg) {
        doc.addImage(
          monthImg.dataUrl,
          "PNG",
          margin,
          headerLayout.monthBoxY,
          w,
          headerLayout.monthBoxH
        );
      }
      const barImg = await renderGujaratiBarLine(customerBar, w, 9);
      if (barImg) {
        doc.addImage(barImg.dataUrl, "PNG", margin, headerLayout.barBoxY, w, headerLayout.barBoxH);
      }

      const headerCells = [
        billTableLabels.date,
        billTableLabels.morning,
        billTableLabels.evening,
        billTableLabels.date,
        billTableLabels.morning,
        billTableLabels.evening,
      ];
      const headerImg = await renderGujaratiTableHeaderRow(
        headerCells,
        cols.headerCols,
        cols.tableW,
        9
      );
      if (headerImg) {
        doc.addImage(
          headerImg.dataUrl,
          "PNG",
          margin,
          tableTopY,
          cols.tableW,
          GUJARATI_TABLE_HEADER_MM
        );
        yPos = tableTopY + GUJARATI_TABLE_HEADER_MM;
        guTableHeaderPlaced = true;
      }
    }

    yPos = drawSplitMonthTable({
      doc,
      margin,
      pageWidth,
      yPos,
      daysInMonth,
      monthStart,
      entryByDate,
      labels: billTableLabels,
      fontSize: 8,
      skipHeaderRow: useGu && guTableHeaderPlaced,
      tableTopY: useGu && guTableHeaderPlaced ? tableTopY : undefined,
      headerRowMm: useGu && guTableHeaderPlaced ? GUJARATI_TABLE_HEADER_MM : undefined,
    });

    const price = getCustomerPriceForMonth(customer, year, month);
    const rateLine = `${totalLiters.toFixed(1)}L * Rs.${price.toFixed(0)}/L = ${formatAmount(milkAmount)}`;

    if (useGu) {
      const summaryRows: GujaratiSummaryRow[] = [
        { left: customer.name, right: rateLine },
        {
          left: billTableLabels.totalLiterAndAmount,
          right: `${totalLiters.toFixed(1)}L / ${formatAmount(totalAmount)}`,
          bold: true,
        },
        { left: billTableLabels.paymentHistory, right: "", section: true },
      ];
      if (monthPayments.length === 0) {
        summaryRows.push({ left: "-", right: formatAmount(0) });
      } else {
        for (const p of monthPayments) {
          summaryRows.push({
            left: format(p.date, "dd MMM yyyy, h:mm a"),
            right: formatAmount(p.amount),
          });
        }
      }
      summaryRows.push({
        left: `${billTableLabels.prevMonth} ${formatAmount(previousBalance)}`,
        right: `${billTableLabels.currMonth} ${formatAmount(totalAmount)}`,
      });
      const balanceLabel = jamaAmount > 0 ? billTableLabels.jama : billTableLabels.baki;
      const balanceVal = jamaAmount > 0 ? formatAmount(jamaAmount) : formatAmount(remainingAmount);
      summaryRows.push({
        left: `${billTableLabels.paidAmount} ${formatAmount(totalPaid)}`,
        right: `${balanceLabel} ${balanceVal}`,
      });

      const summaryImg = await renderGujaratiSummaryTable(summaryRows, cols.tableW);
      if (summaryImg) {
        const sh = (summaryImg.heightPx / summaryImg.widthPx) * cols.tableW;
        doc.addImage(summaryImg.dataUrl, "PNG", margin, yPos, cols.tableW, sh);
        yPos += sh + 2;
      } else {
        yPos = drawBillSummaryTable({
          doc,
          margin,
          pageWidth,
          yPos,
          labels: billTableLabels,
          customerName: customer.name,
          totalLiters,
          totalAmount,
          milkAmount,
          rateLine,
          previousBalance,
          previousJama,
          totalPaid,
          remainingAmount,
          jamaAmount,
          monthPayments,
          fontSize: 9,
        });
      }
    } else {
      yPos = drawBillSummaryTable({
        doc,
        margin,
        pageWidth,
        yPos,
        labels: billTableLabels,
        customerName: customer.name,
        totalLiters,
        totalAmount,
        milkAmount,
        rateLine,
        previousBalance,
        previousJama,
        totalPaid,
        remainingAmount,
        jamaAmount,
        monthPayments,
        fontSize: 9,
      });
    }
  } else {
    addText(businessName, pageWidth / 2, yPos, 20, "bold", "center");
    yPos += 10;
    if (!useGu) {
      addText(tHelv("billing.dailyBilling"), pageWidth / 2, yPos, 16, "normal", "center");
      yPos += 15;
    }

    if (useGu) {
      const customerLines: GujaratiTextLine[] = [
        { text: `${tPdf("customer.name")}: ${customer.name}`, bold: true, fontSizePt: 14 },
      ];
      if (customer.phone) {
        customerLines.push({ text: `${tPdf("customer.phone")}: ${customer.phone}`, fontSizePt: 12 });
      }
      if (customer.address) {
        customerLines.push({ text: `${tPdf("customer.address")}: ${customer.address}`, fontSizePt: 12 });
      }
      customerLines.push({ text: monthLabel, bold: true, fontSizePt: 12 });
      await addGuImageBlock(customerLines, true);
      addLine(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;
      const summaryLines: GujaratiTextLine[] = [
        { text: tPdf("billing.monthlySummary"), bold: true, fontSizePt: 14 },
        {
          text: `${tPdf("billing.totalLiters")}: ${totalLiters.toFixed(1)} ${tPdf("entry.liters")}`,
          fontSizePt: 11,
        },
        { text: `${tPdf("detail.totalBill")}: ${formatAmount(totalAmount)}`, fontSizePt: 11 },
        { text: `${tPdf("detail.totalPaid")}: ${formatAmount(totalPaid)}`, fontSizePt: 11 },
      ];
      if (jamaAmount > 0) {
        summaryLines.push({
          text: `${tPdf("detail.jama")}: ${formatAmount(jamaAmount)}`,
          bold: true,
          fontSizePt: 11,
        });
      } else {
        summaryLines.push({
          text: `${tPdf("detail.remaining")}: ${formatAmount(remainingAmount)}`,
          bold: true,
          fontSizePt: 11,
        });
      }
      await addGuImageBlock(summaryLines, true);
      yPos += 4;
    } else {
      await addLabelLine(`${lbl("customer.name")}: ${customer.name}`, 14, true);
      if (customer.phone) await addLabelLine(`${lbl("customer.phone")}: ${customer.phone}`, 12);
      if (customer.address) await addLabelLine(`${lbl("customer.address")}: ${customer.address}`, 12);
      await addLabelLine(monthLabel, 12, true);
      addLine(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;
      await addLabelLine(lbl("billing.monthlySummary"), 14, true);
      await addLabelLine(
        `${lbl("billing.totalLiters")}: ${totalLiters.toFixed(1)} ${lbl("entry.liters")}`,
        11
      );
      await addLabelLine(`${lbl("detail.totalBill")}: ${formatAmount(totalAmount)}`, 11);
      await addLabelLine(`${lbl("detail.totalPaid")}: ${formatAmount(totalPaid)}`, 11);
      if (jamaAmount > 0) {
        await addLabelLine(`${lbl("detail.jama")}: ${formatAmount(jamaAmount)}`, 11, true);
      } else {
        await addLabelLine(`${lbl("detail.remaining")}: ${formatAmount(remainingAmount)}`, 11, true);
      }
      yPos += 4;
    }

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 8;
  }

  if (!useSplitTableLayout && (entries.length > 0 || dualMilk)) {
    if (useGu) {
      await addGuImageBlock([{ text: tPdf("detail.monthlyRecord"), bold: true, fontSizePt: 14 }], true);
    } else {
      addText(tHelv("detail.monthlyRecord"), margin, yPos, 14, "bold");
      yPos += 7;
    }

    if (dualMilk) {
      // Cow + Buffalo columns (matches app monthly table)
      const colWidths = [16, 18, 18, 22, 22, 16, 28];
      const headers = [
        tPdf("detail.day"),
        tPdf("customer.cowMilk") + " AM",
        tPdf("customer.cowMilk") + " PM",
        tPdf("customer.buffaloMilk") + " AM",
        tPdf("customer.buffaloMilk") + " PM",
        tPdf("entry.total"),
        tPdf("billing.amount"),
      ];
      if (useGu) {
        const drew = await addGuTableHeaderRow(headers, colWidths);
        if (!drew) {
          const helvHeaders = [
            tHelv("detail.day"),
            tHelv("customer.cowMilk") + " AM",
            tHelv("customer.cowMilk") + " PM",
            tHelv("customer.buffaloMilk") + " AM",
            tHelv("customer.buffaloMilk") + " PM",
            tHelv("entry.total"),
            tHelv("billing.amount"),
          ];
          drawTableHeadersHelv(helvHeaders, colWidths);
        } else {
          addLine(margin, yPos, pageWidth - margin, yPos);
          yPos += 4;
        }
      } else {
        drawTableHeadersHelv(headers, colWidths);
      }

      let sumCowM = 0;
      let sumCowE = 0;
      let sumBufM = 0;
      let sumBufE = 0;

      for (let i = 0; i < daysInMonth; i++) {
        ensurePageSpace();
        const date = addDays(monthStart, i);
        const dateStr = format(date, "yyyy-MM-dd");
        const raw = entryByDate.get(dateStr);
        const dayNum = i + 1;
        const dayName = pdfDayName(date);

        let xPos = margin;
        addText(`${dayNum} (${dayName})`, xPos, yPos, TABLE_FONT);
        xPos += colWidths[0];

        if (raw) {
          const entry = normalizeEntry(raw, customer);
          const amount = computeEntryDayAmount(entry, customer);
          const cowM = entry.cowMorningLtr ?? 0;
          const cowE = entry.cowEveningLtr ?? 0;
          const bufM = entry.buffaloMorningLtr ?? 0;
          const bufE = entry.buffaloEveningLtr ?? 0;
          sumCowM += cowM;
          sumCowE += cowE;
          sumBufM += bufM;
          sumBufE += bufE;

          addText(fmtLtrCell(cowM), xPos, yPos, TABLE_FONT);
          xPos += colWidths[1];
          addText(fmtLtrCell(cowE), xPos, yPos, TABLE_FONT);
          xPos += colWidths[2];
          addText(fmtLtrCell(bufM), xPos, yPos, TABLE_FONT);
          xPos += colWidths[3];
          addText(fmtLtrCell(bufE), xPos, yPos, TABLE_FONT);
          xPos += colWidths[4];
          addText(entry.totalLtr.toFixed(1), xPos, yPos, TABLE_FONT);
          xPos += colWidths[5];
          addText(formatAmount(amount), xPos, yPos, TABLE_FONT);
        } else {
          for (let c = 1; c < colWidths.length; c++) {
            addText("-", xPos, yPos, TABLE_FONT);
            xPos += colWidths[c];
          }
        }
        yPos += 4;
      }

      yPos += 2;
      addLine(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;
      ensurePageSpace();

      let xPos = margin;
      addText(tHelv("billing.grandTotal"), xPos, yPos, 8, "bold");
      xPos += colWidths[0];
      addText(sumCowM.toFixed(1), xPos, yPos, 8, "bold");
      xPos += colWidths[1];
      addText(sumCowE.toFixed(1), xPos, yPos, 8, "bold");
      xPos += colWidths[2];
      addText(sumBufM.toFixed(1), xPos, yPos, 8, "bold");
      xPos += colWidths[3];
      addText(sumBufE.toFixed(1), xPos, yPos, 8, "bold");
      xPos += colWidths[4];
      addText(totalLiters.toFixed(1), xPos, yPos, 8, "bold");
      xPos += colWidths[5];
      addText(formatAmount(milkAmount), xPos, yPos, 8, "bold");
      yPos += 10;
    }
  }

  // Additional Items Section - Always in English
  if (billItems.length > 0) {
    if (yPos > 220) {
      doc.addPage();
      yPos = margin;
    }

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 8;

    if (useGu) {
      await addGuImageBlock([{ text: tPdf("billItem.additionalItems"), bold: true, fontSizePt: 14 }]);
    } else {
      addText(tHelv("billItem.additionalItems"), margin, yPos, 14, "bold");
      yPos += 7;
    }

    // Table Header - Use shorter headers to prevent overlap
    // Page width: 210mm, margins: 15mm each = 180mm available
    // Column widths: [50, 40, 40, 50] = 180mm total
    const itemColWidths = [50, 40, 40, 50];
    const itemHeaders = [
      "Item", // Shorter: "Item Name" -> "Item"
      "Qty", // Shorter: "Quantity" -> "Qty"
      "Price", // Shorter: "Price per Unit" -> "Price"
      "Amount"
    ];
    let xPos = margin;

    itemHeaders.forEach((header, index) => {
      addText(header, xPos, yPos, 9, "bold");
      xPos += itemColWidths[index];
    });
    yPos += 6;

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 5;

    // Table Rows
    billItems.forEach((item) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = margin;
      }

      xPos = margin;
      // Truncate item name if too long (max ~25 chars for 50mm width)
      const itemName = item.itemName.length > 25 ? item.itemName.substring(0, 22) + "..." : item.itemName;
      addText(itemName, xPos, yPos, 9);
      xPos += itemColWidths[0];

      // Quantity + unit (max ~15 chars for 40mm width)
      const qtyText = item.quantity.toFixed(2) + " " + item.unit;
      const qtyDisplay = qtyText.length > 15 ? qtyText.substring(0, 12) + "..." : qtyText;
      addText(qtyDisplay, xPos, yPos, 9);
      xPos += itemColWidths[1];

      // Price per unit (max ~15 chars for 40mm width)
      const priceText = formatAmount(item.pricePerUnit);
      addText(priceText, xPos, yPos, 9);
      xPos += itemColWidths[2];

      // Amount (max ~15 chars for 50mm width)
      addText(formatAmount(item.totalAmount), xPos, yPos, 9);
      yPos += 6;

      if (item.note) {
        addText("(" + item.note + ")", margin + 5, yPos, 8, "italic");
        yPos += 5;
      }
    });

    yPos += 5;
    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 6;

    // Total Row - Use shorter label and ensure proper spacing
    // Position "Total" starting from column 1, leaving space for amount column
    const totalLabelX = margin + itemColWidths[0] + itemColWidths[1] + itemColWidths[2] - 5;
    addText("Total", totalLabelX, yPos, 10, "bold");
    // Position amount at the right edge of the amount column
    const totalAmountX = margin + itemColWidths[0] + itemColWidths[1] + itemColWidths[2];
    addText(formatAmount(billItemsTotal), totalAmountX + itemColWidths[3] - 5, yPos, 10, "bold", "right");
    yPos += 10;
  }

  if (!useSplitTableLayout && monthPayments.length > 0) {
    if (yPos > 220) {
      doc.addPage();
      yPos = margin;
    }

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 8;

    if (useGu) {
      await addGuImageBlock([
        {
          text: `${tPdf("detail.totalPaid")} ${tPdf("detail.monthlyRecord")}`,
          bold: true,
          fontSizePt: 14,
        },
      ]);
    } else {
      addText(
        `${tHelv("detail.totalPaid")} ${tHelv("detail.monthlyRecord")}`,
        margin,
        yPos,
        14,
        "bold"
      );
      yPos += 7;
    }

    monthPayments.forEach((payment) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = margin;
      }

      const paymentDate = new Date(normalizeEntryDateStr(payment.date) + "T12:00:00");
      const dateStr = `${paymentDate.getDate()} ${format(paymentDate, "MMM")} ${paymentDate.getFullYear()}`;
      addText(`${dateStr} - ${formatAmount(payment.amount)}`, margin + 5, yPos, 10);
      if (payment.note) {
        addText(`(${payment.note})`, margin + 5, yPos + 4, 9, "italic");
        yPos += 4;
      }
      yPos += 6;
    });
  }

  // UPI Payment QR Code Section (show in every bill if user has set their UPI ID)
  // UPI ID already fetched above with business name (no need to query again)
  // Show QR code regardless of remaining amount - customers can pay anytime (advance, partial, full)

  // Debug: Log QR code display condition
  console.log("QR Code display check:", { 
    remainingAmount, 
    upiId, 
    willShow: !!upiId 
  });

  // Show QR code in every bill if user has set their UPI ID (regardless of remaining amount)
  // This prevents customers from asking for UPI ID repeatedly
  if (upiId) {
    if (yPos > 180) {
      doc.addPage();
      yPos = margin;
    }

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 8;

    // Title + scan hint ABOVE QR (centered stack)
    if (useGu) {
      await addGuCenteredBlock([
        { text: tPdf("billing.payViaUpi"), bold: true, fontSizePt: 14 },
        { text: tPdf("billing.scanQrPay"), fontSizePt: 11 },
      ]);
    } else {
      addText(tHelv("billing.payViaUpi"), pageWidth / 2, yPos, 14, "bold", "center");
      yPos += 7;
      addText(tHelv("billing.scanQrPay"), pageWidth / 2, yPos, 10, "normal", "center");
      yPos += 8;
    }

    // Generate UPI payment URL
    // If remaining amount is 0, use it anyway (customer can modify amount in their UPI app)
    const generateUPIUrl = (upi: string, amount: number, merchant: string): string => {
      const encodedName = encodeURIComponent(merchant);
      // Always include amount (even if 0) - customer can change it in UPI app
      return `upi://pay?pa=${upi}&pn=${encodedName}&am=${Math.max(0, amount).toFixed(2)}&cu=INR`;
    };

    // Use remainingAmount (or 0 if fully paid) - customer can modify in UPI app
    const qrAmount = remainingAmount > 0 ? remainingAmount : 0;
    const upiUrl = generateUPIUrl(upiId, qrAmount, businessName);

    try {
      // Generate QR code
      const qrCodeDataUrl = await generateQRCode(upiUrl);
      
      if (qrCodeDataUrl) {
        const qrSize = 50;
        const qrX = (pageWidth - qrSize) / 2;
        doc.addImage(qrCodeDataUrl, "PNG", qrX, yPos, qrSize, qrSize);
        yPos += qrSize + 8;

        // UPI ID + amount BELOW QR (centered)
        const upiFooterLines: GujaratiTextLine[] = [
          {
            text: `${useGu ? tPdf("billing.upiIdLabel") : tHelv("billing.upiIdLabel")}: ${upiId}`,
            fontSizePt: 10,
            bold: true,
          },
        ];
        if (remainingAmount > 0) {
          upiFooterLines.push({
            text: `${useGu ? tPdf("billing.amount") : tHelv("billing.amount")}: ${formatAmount(remainingAmount)}`,
            bold: true,
            fontSizePt: 11,
          });
        } else {
          upiFooterLines.push({
            text: useGu ? tPdf("billing.payAnyAmount") : tHelv("billing.payAnyAmount"),
            fontSizePt: 10,
          });
        }
        if (useGu) {
          await addGuCenteredBlock(upiFooterLines);
        } else {
          upiFooterLines.forEach((line) => {
            addText(
              line.text,
              pageWidth / 2,
              yPos,
              line.fontSizePt ?? 10,
              line.bold ? "bold" : "normal",
              "center"
            );
            yPos += 6;
          });
        }
        yPos += 6;
      } else {
        const footerLabel = useGu ? tPdf : tHelv;
        const upiFooterLines: GujaratiTextLine[] = [
          { text: `${footerLabel("billing.upiIdLabel")}: ${upiId}`, bold: true, fontSizePt: 10 },
        ];
        if (remainingAmount > 0) {
          upiFooterLines.push({
            text: `${footerLabel("billing.amount")}: ${formatAmount(remainingAmount)}`,
            bold: true,
            fontSizePt: 11,
          });
        } else {
          upiFooterLines.push({ text: footerLabel("billing.payAnyAmount"), fontSizePt: 10 });
        }
        if (useGu) {
          await addGuCenteredBlock(upiFooterLines);
        } else {
          upiFooterLines.forEach((line) => {
            addText(line.text, pageWidth / 2, yPos, line.fontSizePt ?? 10, line.bold ? "bold" : "normal", "center");
            yPos += 6;
          });
        }
        yPos += 8;
      }
    } catch {
      addText(`${tHelv("billing.upiIdLabel")}: ${upiId}`, pageWidth / 2, yPos, 10, "bold", "center");
      yPos += 8;
    }
  }

  // Gujarati instructions (image — Helvetica cannot render Gujarati script)
  const instructionsImage = await renderGujaratiInstructionsImage(
    BILL_PDF_INSTRUCTIONS_TITLE,
    BILL_PDF_INSTRUCTIONS_LINES
  );
  if (instructionsImage) {
    if (yPos > 200) {
      doc.addPage();
      yPos = margin;
    }

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 6;

    const w = contentWidthMm();
    const imageHeightMm = (instructionsImage.heightPx / instructionsImage.widthPx) * w;

    if (yPos + imageHeightMm > 265) {
      doc.addPage();
      yPos = margin;
    }

    doc.addImage(instructionsImage.dataUrl, "PNG", margin, yPos, w, imageHeightMm);
    yPos += imageHeightMm + 6;
  }

  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pageLabel = tHelv("billing.pageOf")
      .replace("{page}", String(i))
      .replace("{total}", String(totalPages));
    const genLabel = `${tHelv("billing.generatedOn")}: ${format(new Date(), "dd MMM yyyy")}`;
    addText(pageLabel, pageWidth / 2, pageHeight - 10, 8, "normal", "center");
    addText(genLabel, pageWidth / 2, pageHeight - 5, 8, "normal", "center");
  }

  const cleanCustomerName = customer.name.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
  const fileName = `${cleanCustomerName}_${monthNameEn}_${year}.pdf`.replace(/\s+/g, "_");

  const blob = doc.output("blob") as Blob;
  return { blob, fileName };
};

export const downloadBlobAsFile = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};

/** Generate bill PDF and trigger browser download */
export const downloadCustomerBillPDF = async (billData: BillData) => {
  const { blob, fileName } = await generateCustomerBillPDF(billData);
  downloadBlobAsFile(blob, fileName);
};
