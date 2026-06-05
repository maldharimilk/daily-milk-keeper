import { format } from "date-fns";
import { DailyChangeReport, DailyChangeRow } from "@/lib/dailyChangeReportUtils";

const loadJsPDF = async () => {
  const jsPDFModule = await import("jspdf");
  return jsPDFModule.jsPDF || jsPDFModule.default || jsPDFModule;
};

const getBusinessName = async (): Promise<string> => {
  try {
    const { getUser } = await import("./storage");
    const user = getUser();
    if (user?.businessName?.trim()) return user.businessName.trim();
  } catch {
    /* keep default */
  }
  return "Maldhari Milk Management";
};

const formatLtr = (n: number) => n.toFixed(1);

export const downloadDailyChangeReportPDF = async (
  report: DailyChangeReport,
  labels: {
    title: string;
    date: string;
    morning: string;
    evening: string;
    noChanges: string;
    colNo: string;
    colName: string;
    colDefault: string;
    colActual: string;
    colChange: string;
    holiday: string;
    extra: string;
    less: string;
    morningSummary: string;
    eveningSummary: string;
  }
) => {
  const PDF = await loadJsPDF();
  const businessName = await getBusinessName();
  const doc = new PDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = margin;

  const addText = (
    text: string,
    x: number,
    yPos: number,
    size = 11,
    style: "normal" | "bold" = "normal",
    align: "left" | "center" | "right" = "left"
  ) => {
    doc.setFontSize(size);
    doc.setFont("helvetica", style);
    doc.text(text, x, yPos, { align });
  };

  const typeLabels = {
    holiday: labels.holiday,
    extra: labels.extra,
    less: labels.less,
  };

  const dateLabel = format(new Date(report.date + "T12:00:00"), "dd MMM yyyy");

  addText(businessName, pageWidth / 2, y, 14, "bold", "center");
  y += 7;
  addText(labels.title, pageWidth / 2, y, 12, "bold", "center");
  y += 6;
  addText(`${labels.date}: ${dateLabel}`, pageWidth / 2, y, 10, "normal", "center");
  y += 8;

  addText(
    labels.morningSummary
      .replace("{changed}", String(report.morningChanges.length))
      .replace("{default}", String(report.defaultMorningCount)),
    margin,
    y,
    10,
    "bold"
  );
  y += 5;
  addText(
    labels.eveningSummary
      .replace("{changed}", String(report.eveningChanges.length))
      .replace("{default}", String(report.defaultEveningCount)),
    margin,
    y,
    10,
    "bold"
  );
  y += 10;

  const drawSection = (title: string, rows: DailyChangeRow[]) => {
    if (y > 250) {
      doc.addPage();
      y = margin;
    }
    addText(title, margin, y, 11, "bold");
    y += 6;

    if (rows.length === 0) {
      addText(labels.noChanges, margin, y, 10);
      y += 10;
      return;
    }

    const colX = {
      no: margin,
      name: margin + 12,
      def: pageWidth - margin - 52,
      act: pageWidth - margin - 36,
      chg: pageWidth - margin - 18,
    };

    addText(labels.colNo, colX.no, y, 9, "bold");
    addText(labels.colName, colX.name, y, 9, "bold");
    addText(labels.colDefault, colX.def, y, 9, "bold");
    addText(labels.colActual, colX.act, y, 9, "bold");
    addText(labels.colChange, colX.chg, y, 9, "bold");
    y += 5;
    doc.setLineWidth(0.2);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    rows.forEach((row, idx) => {
      if (y > 275) {
        doc.addPage();
        y = margin;
      }
      const no = row.order < 9999 ? String(row.order) : String(idx + 1);
      addText(no, colX.no, y, 9);
      addText(row.customerName.slice(0, 28), colX.name, y, 9);
      addText(formatLtr(row.defaultLtr), colX.def, y, 9);
      addText(formatLtr(row.actualLtr), colX.act, y, 9);
      addText(typeLabels[row.changeType], colX.chg, y, 9);
      y += 5;
    });
    y += 8;
  };

  drawSection(labels.morning, report.morningChanges);
  drawSection(labels.evening, report.eveningChanges);

  const fileName = `changes-${report.date}.pdf`;
  doc.save(fileName);
  return fileName;
};
