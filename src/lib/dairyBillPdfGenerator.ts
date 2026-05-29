import { format } from "date-fns";
import { DairyPurchase } from "@/types/milk";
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

export interface DairyBrandBillPdfData {
  brandKey: string;
  brandLabel: string;
  periodLabel: string;
  purchases: DairyPurchase[];
  totals: {
    morning: number;
    evening: number;
    liters: number;
    amount: number;
  };
}

export const generateDairyBrandBillPDF = async (data: DairyBrandBillPdfData) => {
  const PDF = await loadJsPDF();
  const businessName = await getBusinessName();
  const sorted = [...data.purchases].sort(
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
    doc.text(text, x, y, { align });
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
  addText("Dairy Purchase Bill", pageWidth / 2, yPos, 14, "normal", "center");
  yPos += 10;

  addText("Brand: " + data.brandLabel, margin, yPos, 13, "bold");
  yPos += 7;
  addText("Period: " + data.periodLabel, margin, yPos, 11);
  yPos += 5;
  addText("Entries: " + sorted.length, margin, yPos, 10);
  yPos += 8;
  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 7;

  const colWidths = [28, 22, 22, 22, 24, 30];
  const headers = ["Date", "Morning", "Evening", "Total", "Price/L", "Amount"];
  let xPos = margin;
  headers.forEach((h, i) => {
    addText(h, xPos, yPos, 8, "bold");
    xPos += colWidths[i];
  });
  yPos += 5;
  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 4;

  sorted.forEach((p) => {
    ensurePageSpace();
    xPos = margin;
    const dateStr = format(new Date(p.date + "T12:00:00"), "dd MMM yyyy");
    addText(dateStr, xPos, yPos, 8);
    xPos += colWidths[0];
    addText((p.morningLtr ?? 0).toFixed(1) + "L", xPos, yPos, 8);
    xPos += colWidths[1];
    addText((p.eveningLtr ?? 0).toFixed(1) + "L", xPos, yPos, 8);
    xPos += colWidths[2];
    addText(p.liters.toFixed(1) + "L", xPos, yPos, 8);
    xPos += colWidths[3];
    addText(formatAmount(p.pricePerLiter), xPos, yPos, 8);
    xPos += colWidths[4];
    addText(formatAmount(p.totalAmount), xPos, yPos, 8);
    yPos += 5;
  });

  yPos += 2;
  addLine(margin, yPos, pageWidth - margin, yPos);
  yPos += 6;
  ensurePageSpace();

  xPos = margin;
  addText("TOTAL BILL", xPos, yPos, 10, "bold");
  xPos += colWidths[0];
  addText(data.totals.morning.toFixed(1) + "L", xPos, yPos, 9, "bold");
  xPos += colWidths[1];
  addText(data.totals.evening.toFixed(1) + "L", xPos, yPos, 9, "bold");
  xPos += colWidths[2];
  addText(data.totals.liters.toFixed(1) + "L", xPos, yPos, 9, "bold");
  xPos += colWidths[3] + colWidths[4];
  addText(formatAmount(data.totals.amount), xPos, yPos, 11, "bold");

  yPos += 12;
  addText(
    "Amount payable to " + data.brandLabel + ": " + formatAmount(data.totals.amount),
    pageWidth / 2,
    yPos,
    12,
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

  const safeBrand = data.brandLabel.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
  const safePeriod = data.periodLabel.replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
  doc.save(`${safeBrand}_${safePeriod}_dairy_bill.pdf`);
};
