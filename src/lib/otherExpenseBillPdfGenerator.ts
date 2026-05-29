import { format } from "date-fns";
import { IncomeExpense } from "@/types/milk";
import { supabase } from "./supabase";

const loadJsPDF = async () => {
  const jsPDFModule = await import("jspdf");
  return jsPDFModule.jsPDF || jsPDFModule.default || jsPDFModule;
};

const getBusinessName = async (): Promise<string> => {
  let businessName = "Maldhari Milk Management";
  try {
    const { getUser } = await import("./storage");
    const currentUser = getUser();
    if (currentUser?.mobile) {
      const { data: userData } = await supabase
        .from("users")
        .select("business_name")
        .eq("mobile", currentUser.mobile)
        .single();
      if (userData?.business_name?.trim()) {
        businessName = userData.business_name.trim();
      }
    }
    if (businessName === "Maldhari Milk Management" && currentUser?.businessName?.trim()) {
      businessName = currentUser.businessName.trim();
    }
  } catch {
    try {
      const { getUser } = await import("./storage");
      const user = getUser();
      if (user?.businessName?.trim()) businessName = user.businessName.trim();
    } catch {
      /* keep default */
    }
  }
  return businessName;
};

const formatAmount = (amount: number) =>
  "Rs. " + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export interface OtherExpenseCategoryBillPdfData {
  categoryKey: string;
  categoryLabel: string;
  periodLabel: string;
  expenses: IncomeExpense[];
  totalAmount: number;
}

export const generateOtherExpenseCategoryBillPDF = async (
  data: OtherExpenseCategoryBillPdfData
) => {
  const PDF = await loadJsPDF();
  const businessName = await getBusinessName();
  const sorted = [...data.expenses].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const doc = new PDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let yPos = margin;

  const addText = (
    text: string,
    x: number,
    y: number,
    size = 12,
    style = "normal",
    align: "left" | "center" | "right" = "left"
  ) => {
    doc.setFontSize(size);
    doc.setFont("helvetica", style);
    const maxLen = 90;
    const line = text.length > maxLen ? text.substring(0, maxLen - 3) + "..." : text;
    doc.text(line, x, y, { align });
  };

  const addLine = (x1: number, y1: number, x2: number, y2: number) => {
    doc.line(x1, y1, x2, y2);
  };

  const ensurePageSpace = (minY = 265) => {
    if (yPos > minY) {
      doc.addPage();
      yPos = margin;
    }
  };

  addText(businessName, pageWidth / 2, yPos, 18, "bold", "center");
  yPos += 9;
  addText("Other Expense Bill", pageWidth / 2, yPos, 14, "normal", "center");
  yPos += 10;

  addText("Category: " + data.categoryLabel, margin, yPos, 13, "bold");
  yPos += 7;
  addText("Period: " + data.periodLabel, margin, yPos, 11);
  yPos += 5;
  addText("Entries: " + sorted.length, margin, yPos, 10);
  yPos += 8;
  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 7;

  const colWidths = [32, 28, 55, 35];
  const headers = ["Date", "Payment", "Note", "Amount"];
  let xPos = margin;
  headers.forEach((h, i) => {
    addText(h, xPos, yPos, 8, "bold");
    xPos += colWidths[i];
  });
  yPos += 5;
  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 4;

  sorted.forEach((e) => {
    ensurePageSpace();
    xPos = margin;
    const dateStr = format(new Date(e.date + "T12:00:00"), "dd MMM yyyy");
    addText(dateStr, xPos, yPos, 8);
    xPos += colWidths[0];
    addText(e.paymentMethod, xPos, yPos, 8);
    xPos += colWidths[1];
    addText(e.note?.trim() || "-", xPos, yPos, 8);
    xPos += colWidths[2];
    addText(formatAmount(e.amount), xPos, yPos, 8);
    yPos += 5;
  });

  yPos += 2;
  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 6;
  ensurePageSpace();

  addText("TOTAL BILL: " + formatAmount(data.totalAmount), margin, yPos, 12, "bold");
  yPos += 10;
  addText(
    "Amount payable (" + data.categoryLabel + "): " + formatAmount(data.totalAmount),
    pageWidth / 2,
    yPos,
    11,
    "bold",
    "center"
  );

  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    addText(`Page ${i} of ${totalPages}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, 8, "normal", "center");
    addText(
      "Generated on: " + format(new Date(), "dd MMM yyyy"),
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 5,
      8,
      "normal",
      "center"
    );
  }

  const safeCat = data.categoryLabel.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
  const safePeriod = data.periodLabel.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
  doc.save(`${safeCat}_${safePeriod}_expense_bill.pdf`);
};
