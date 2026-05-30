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
import { renderGujaratiInstructionsImage } from "./renderGujaratiForPdf";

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

  // Force English language for PDF generation to avoid garbled Gujarati characters
  // jsPDF default fonts don't support Gujarati, so all PDF content will be in English
  const tEn = (key: string) => getTranslation(key, "en");

  const doc = new PDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let yPos = margin;

  // Helper function to add text
  // All PDF text will be in English to ensure proper rendering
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

  const fmtLtrCell = (value: number | null | undefined) => {
    if (value == null) return "-";
    return value.toFixed(1);
  };


  // Skip HTML method for now - it's causing blank pages
  // We'll use the text-based method which works reliably

  // Fallback to original text-based method (for older jsPDF versions or if html fails)
  // Header - Use user's custom business name
  addText(businessName, pageWidth / 2, yPos, 20, "bold", "center");
  yPos += 10;

  addText(tEn("billing.dailyBilling"), pageWidth / 2, yPos, 16, "normal", "center");
  yPos += 15;

  // Customer Information - Note: Customer name/address may still be in Gujarati if entered in Gujarati
  // For best results, users should enter customer details in English
  addText(tEn("customer.name") + ": " + customer.name, margin, yPos, 14, "bold");
  yPos += 7;

  if (customer.phone) {
    addText(tEn("customer.phone") + ": " + customer.phone, margin, yPos, 12);
    yPos += 6;
  }

  if (customer.address) {
    addText(tEn("customer.address") + ": " + customer.address, margin, yPos, 12);
    yPos += 6;
  }

  // Always use English month and year
  const monthName = format(new Date(year, month, 1), "MMMM");
  addText(`${monthName} ${year}`, margin, yPos, 12, "bold");
  yPos += 10;

  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 8;

  // Monthly Summary - Always in English
  addText(tEn("billing.monthlySummary"), margin, yPos, 14, "bold");
  yPos += 7;

  addText(tEn("billing.totalLiters") + ": " + totalLiters.toFixed(1) + " " + tEn("entry.liters"), margin + 5, yPos, 11);
  yPos += 6;

  if (isDualMilkCustomer(customer)) {
    addText(
      `${tEn("customer.cowMilk")}: Rs. ${getCowPrice(customer).toFixed(0)}/L | ${tEn("customer.buffaloMilk")}: Rs. ${getBuffaloPrice(customer).toFixed(0)}/L`,
      margin + 5,
      yPos,
      9
    );
    yPos += 6;
  }

  // Format amounts without toLocaleString to avoid unwanted prefixes
  // Use "Rs." instead of "₹" because jsPDF default fonts don't support rupee symbol
  const formatAmount = (amount: number) => "Rs. " + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  
  // Calculate milk amount and bill items amount separately
  const milkAmount = computeMonthMilkAmount(entries, customer, year, month);
  const billItemsTotal = billItems.reduce((sum, item) => sum + item.totalAmount, 0);
  const openingBalance = customer.openingBalance || 0;
  const isFirstMonth = previousBalance === 0 && entries.length > 0;
  const currentMonthOpeningBalance = isFirstMonth ? openingBalance : 0;
  
  addText(tEn("detail.totalBill") + ": " + formatAmount(totalAmount), margin + 5, yPos, 11);
  yPos += 6;
  
  // Show breakdown if there are multiple components
  if (
    previousBalance > 0 ||
    previousJama > 0 ||
    billItems.length > 0 ||
    currentMonthOpeningBalance > 0
  ) {
    if (previousBalance > 0) {
      addText("  - " + (tEn("billing.previousBalance") || "Previous Balance") + ": " + formatAmount(previousBalance), margin + 10, yPos, 10);
      yPos += 5;
    }
    if (previousJama > 0) {
      addText("  - " + (tEn("detail.jamaCarried") || "Jama (advance)") + ": -" + formatAmount(previousJama), margin + 10, yPos, 10);
      yPos += 5;
    }
    addText("  - Milk: " + formatAmount(milkAmount), margin + 10, yPos, 10);
    yPos += 5;
    if (billItems.length > 0) {
      addText("  - Additional Items: " + formatAmount(billItemsTotal), margin + 10, yPos, 10);
      yPos += 5;
    }
    if (currentMonthOpeningBalance > 0) {
      addText("  - " + (tEn("customer.openingBalanceLabel") || "Opening Balance") + ": " + formatAmount(currentMonthOpeningBalance), margin + 10, yPos, 10);
      yPos += 5;
    }
    yPos += 1; // Small gap after breakdown
  }

  addText(tEn("detail.totalPaid") + ": " + formatAmount(totalPaid), margin + 5, yPos, 11);
  yPos += 6;

  if (jamaAmount > 0) {
    addText((tEn("detail.jama") || "Jama") + ": " + formatAmount(jamaAmount), margin + 5, yPos, 11, "bold");
  } else {
    addText(tEn("detail.remaining") + ": " + formatAmount(remainingAmount), margin + 5, yPos, 11, "bold");
  }
  yPos += 10;

  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 8;

  // Monthly record table - Always in English
  const dualMilk = isDualMilkCustomer(customer);
  const daysInMonth = getDaysInMonth(new Date(year, month));
  const monthStart = startOfMonth(new Date(year, month));

  if (entries.length > 0 || dualMilk) {
    addText(tEn("detail.monthlyRecord"), margin, yPos, 14, "bold");
    yPos += 7;

    if (dualMilk) {
      // Cow + Buffalo columns (matches app monthly table)
      const colWidths = [16, 18, 18, 22, 22, 16, 28];
      const headers = [
        tEn("detail.day"),
        tEn("customer.cowMilk") + " AM",
        tEn("customer.cowMilk") + " PM",
        tEn("customer.buffaloMilk") + " AM",
        tEn("customer.buffaloMilk") + " PM",
        tEn("entry.total"),
        tEn("billing.amount"),
      ];
      let xPos = margin;
      headers.forEach((header, index) => {
        addText(header, xPos, yPos, 7, "bold");
        xPos += colWidths[index];
      });
      yPos += 5;
      addLine(margin, yPos, pageWidth - margin, yPos);
      yPos += 4;

      let sumCowM = 0;
      let sumCowE = 0;
      let sumBufM = 0;
      let sumBufE = 0;

      for (let i = 0; i < daysInMonth; i++) {
        ensurePageSpace();
        const date = addDays(monthStart, i);
        const dateStr = format(date, "yyyy-MM-dd");
        const raw = entries.find((e) => e.date === dateStr);
        const dayNum = i + 1;
        const dayName = format(date, "EEE");

        xPos = margin;
        addText(`${dayNum} ${dayName}`, xPos, yPos, 7);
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

          addText(fmtLtrCell(cowM), xPos, yPos, 7);
          xPos += colWidths[1];
          addText(fmtLtrCell(cowE), xPos, yPos, 7);
          xPos += colWidths[2];
          addText(fmtLtrCell(bufM), xPos, yPos, 7);
          xPos += colWidths[3];
          addText(fmtLtrCell(bufE), xPos, yPos, 7);
          xPos += colWidths[4];
          addText(entry.totalLtr.toFixed(1), xPos, yPos, 7);
          xPos += colWidths[5];
          addText(formatAmount(amount), xPos, yPos, 7);
        } else {
          for (let c = 1; c < colWidths.length; c++) {
            addText("-", xPos, yPos, 7);
            xPos += colWidths[c];
          }
        }
        yPos += 4;
      }

      yPos += 2;
      addLine(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;
      ensurePageSpace();

      xPos = margin;
      addText(tEn("detail.monthlyRecord"), xPos, yPos, 8, "bold");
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
    } else {
      // Standard single milk type
      const colWidths = [15, 30, 25, 25, 25, 35];
      const headers = [
        tEn("billing.srNo"),
        tEn("detail.day"),
        tEn("entry.morning"),
        tEn("entry.evening"),
        tEn("entry.total"),
        tEn("billing.amount"),
      ];
      let xPos = margin;

      headers.forEach((header, index) => {
        addText(header, xPos, yPos, 10, "bold");
        xPos += colWidths[index];
      });
      yPos += 6;
      addLine(margin, yPos, pageWidth - margin, yPos);
      yPos += 5;

      entries.forEach((entry, index) => {
        ensurePageSpace(250);

        const entryDate = new Date(entry.date + "T12:00:00");
        const dayName = format(entryDate, "EEE");
        const day = entryDate.getDate();
        const normalized = normalizeEntry(entry, customer);
        const amount = computeEntryDayAmount(normalized, customer);

        xPos = margin;
        addText(String(index + 1), xPos, yPos, 9);
        xPos += colWidths[0];
        addText(`${day} (${dayName})`, xPos, yPos, 9);
        xPos += colWidths[1];
        addText(entry.morningLtr.toFixed(1) + "L", xPos, yPos, 9);
        xPos += colWidths[2];
        addText(entry.eveningLtr.toFixed(1) + "L", xPos, yPos, 9);
        xPos += colWidths[3];
        addText(entry.totalLtr.toFixed(1) + "L", xPos, yPos, 9);
        xPos += colWidths[4];
        addText(formatAmount(amount), xPos, yPos, 9);
        yPos += 6;
      });

      yPos += 5;
      addLine(margin, yPos, pageWidth - margin, yPos);
      yPos += 6;
      ensurePageSpace();

      addText(tEn("billing.grandTotal"), margin + colWidths[0] + colWidths[1], yPos, 11, "bold");
      addText(
        totalLiters.toFixed(1) + "L",
        margin + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3],
        yPos,
        11,
        "bold"
      );
      addText(formatAmount(totalAmount), pageWidth - margin - colWidths[5], yPos, 11, "bold", "right");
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

    addText(tEn("billItem.additionalItems"), margin, yPos, 14, "bold");
    yPos += 7;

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

  // Payments Section - Always in English
  if (payments.length > 0) {
    if (yPos > 220) {
      doc.addPage();
      yPos = margin;
    }

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 8;

    addText(tEn("detail.totalPaid") + " " + tEn("detail.monthlyRecord"), margin, yPos, 14, "bold");
    yPos += 7;

    payments.forEach((payment) => {
      if (yPos > 250) {
        doc.addPage();
        yPos = margin;
      }

      // Always use English date format
      const paymentDate = new Date(payment.date);
      const dateStr = `${paymentDate.getDate()} ${format(paymentDate, "MMM")} ${paymentDate.getFullYear()}`;
      
      // Format payment amount without toLocaleString to avoid unwanted prefixes
      // Use "Rs." instead of "₹" because jsPDF default fonts don't support rupee symbol
      const formattedPaymentAmount = "Rs. " + payment.amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      addText(dateStr + " - " + formattedPaymentAmount, margin + 5, yPos, 10);
      if (payment.note) {
        addText("(" + payment.note + ")", margin + 5, yPos + 4, 9, "italic");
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
    // Check if we need a new page
    if (yPos > 180) {
      doc.addPage();
      yPos = margin;
    }

    addLine(margin, yPos, pageWidth - margin, yPos);
    yPos += 10;

    // Payment section header
    addText("Pay via UPI", pageWidth / 2, yPos, 14, "bold", "center");
    yPos += 8;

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
        // Calculate QR code position (center of page)
        const qrSize = 50; // 50mm
        const qrX = (pageWidth - qrSize) / 2;
        const qrY = yPos;

        // Add QR code image to PDF
        doc.addImage(qrCodeDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
        yPos += qrSize + 5;

        // Add instruction text
        addText("Scan QR code to pay", pageWidth / 2, yPos, 10, "normal", "center");
        yPos += 6;

        // Add UPI ID
        addText("UPI ID: " + upiId, pageWidth / 2, yPos, 10, "bold", "center");
        yPos += 6;

        // Add amount (show remaining amount if > 0, otherwise show "Any amount")
        if (remainingAmount > 0) {
          addText("Amount: " + formatAmount(remainingAmount), pageWidth / 2, yPos, 11, "bold", "center");
        } else {
          addText("You can pay any amount", pageWidth / 2, yPos, 10, "normal", "center");
        }
        yPos += 8;
      } else {
        // Fallback if QR code generation fails
        addText("UPI ID: " + upiId, pageWidth / 2, yPos, 10, "bold", "center");
        yPos += 6;
        if (remainingAmount > 0) {
          addText("Amount: " + formatAmount(remainingAmount), pageWidth / 2, yPos, 11, "bold", "center");
        } else {
          addText("You can pay any amount", pageWidth / 2, yPos, 10, "normal", "center");
        }
        yPos += 6;
        addText("Please pay using any UPI app", pageWidth / 2, yPos, 9, "normal", "center");
        yPos += 8;
      }
    } catch (error) {
      // Fallback if QR code fails
      addText("UPI ID: " + upiId, pageWidth / 2, yPos, 10, "bold", "center");
      yPos += 6;
      if (remainingAmount > 0) {
        addText("Amount: " + formatAmount(remainingAmount), pageWidth / 2, yPos, 11, "bold", "center");
      } else {
        addText("You can pay any amount", pageWidth / 2, yPos, 10, "normal", "center");
      }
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

    const contentWidthMm = pageWidth - margin * 2;
    const imageHeightMm =
      (instructionsImage.heightPx / instructionsImage.widthPx) * contentWidthMm;

    if (yPos + imageHeightMm > 265) {
      doc.addPage();
      yPos = margin;
    }

    doc.addImage(
      instructionsImage.dataUrl,
      "PNG",
      margin,
      yPos,
      contentWidthMm,
      imageHeightMm
    );
    yPos += imageHeightMm + 6;
  }

  // Footer
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    addText(`Page ${i} of ${totalPages}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, 8, "normal", "center");
    addText("Generated on: " + format(new Date(), "dd MMM yyyy"), pageWidth / 2, doc.internal.pageSize.getHeight() - 5, 8, "normal", "center");
  }

  // Generate filename - Use English month name (already defined above)
  // Clean customer name for filename (remove special characters that might be garbled)
  const cleanCustomerName = customer.name.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
  const fileName = `${cleanCustomerName}_${monthName}_${year}.pdf`.replace(/\s+/g, "_");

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
