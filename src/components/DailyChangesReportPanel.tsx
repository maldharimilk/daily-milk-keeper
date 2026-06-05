import { useState } from "react";
import { Download, FileText, Moon, Sunrise, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DailyChangeReport, DailyChangeRow } from "@/lib/dailyChangeReportUtils";
import { downloadDailyChangeReportPDF } from "@/lib/dailyChangeReportPdf";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDecimal, formatNumber } from "@/lib/numberUtils";
import { useToast } from "@/hooks/use-toast";

type Props = {
  report: DailyChangeReport;
  formattedDate: string;
};

const ChangeTypeBadge = ({
  type,
  label,
}: {
  type: DailyChangeRow["changeType"];
  label: string;
}) => {
  const variant =
    type === "holiday"
      ? "destructive"
      : type === "extra"
        ? "default"
        : "secondary";
  return <Badge variant={variant}>{label}</Badge>;
};

const ChangesTable = ({
  title,
  icon,
  rows,
  changeTypeLabel,
  noChangesText,
  colNo,
  colName,
  colDefault,
  colActual,
  colChange,
  language,
}: {
  title: string;
  icon: React.ReactNode;
  rows: DailyChangeRow[];
  changeTypeLabel: (t: DailyChangeRow["changeType"]) => string;
  noChangesText: string;
  colNo: string;
  colName: string;
  colDefault: string;
  colActual: string;
  colChange: string;
  language: "en" | "gu";
}) => (
  <Card>
    <CardHeader className="pb-2">
      <CardTitle className="flex items-center gap-2 text-base">
        {icon}
        {title}
        <Badge variant="outline" className="ml-auto font-normal">
          {rows.length}
        </Badge>
      </CardTitle>
    </CardHeader>
    <CardContent>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">{noChangesText}</p>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">{colNo}</TableHead>
                <TableHead>{colName}</TableHead>
                <TableHead className="text-right">{colDefault}</TableHead>
                <TableHead className="text-right">{colActual}</TableHead>
                <TableHead>{colChange}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, idx) => (
                <TableRow key={`${row.customerId}-${row.session}`}>
                  <TableCell className="font-medium">
                    {row.order < 9999 ? formatNumber(row.order, language) : idx + 1}
                  </TableCell>
                  <TableCell>{row.customerName}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatDecimal(row.defaultLtr, language)}L
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {formatDecimal(row.actualLtr, language)}L
                  </TableCell>
                  <TableCell>
                    <ChangeTypeBadge
                      type={row.changeType}
                      label={changeTypeLabel(row.changeType)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </CardContent>
  </Card>
);

const DailyChangesReportPanel = ({ report, formattedDate }: Props) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [downloading, setDownloading] = useState(false);

  const changeTypeLabel = (type: DailyChangeRow["changeType"]) => {
    if (type === "holiday") return t("changesReport.holiday");
    if (type === "extra") return t("changesReport.extra");
    return t("changesReport.less");
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadDailyChangeReportPDF(report, {
        title: t("changesReport.title"),
        date: t("changesReport.date"),
        morning: t("entry.morning"),
        evening: t("entry.evening"),
        noChanges: t("changesReport.noChanges"),
        colNo: "#",
        colName: t("customer.name"),
        colDefault: t("changesReport.default"),
        colActual: t("changesReport.actual"),
        colChange: t("changesReport.change"),
        holiday: t("changesReport.holiday"),
        extra: t("changesReport.extra"),
        less: t("changesReport.less"),
        morningSummary: t("changesReport.morningSummary"),
        eveningSummary: t("changesReport.eveningSummary"),
      });
      toast({
        title: t("changesReport.downloaded"),
        description: t("changesReport.downloadedDesc"),
      });
    } catch (error) {
      console.error("Changes report PDF error:", error);
      toast({
        title: t("entry.error"),
        description: t("changesReport.downloadError"),
        variant: "destructive",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-5 pb-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileText className="h-8 w-8 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-heading font-semibold">{formattedDate}</p>
                <p className="text-sm text-muted-foreground mt-1">{t("changesReport.desc")}</p>
              </div>
            </div>
            <Button
              type="button"
              className="gap-2 shrink-0"
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {t("changesReport.downloadPdf")}
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <p>
              <Sunrise className="inline h-4 w-4 mr-1 text-amber-600" />
              {t("changesReport.morningSummary")
                .replace("{changed}", formatNumber(report.morningChanges.length, language))
                .replace("{default}", formatNumber(report.defaultMorningCount, language))}
            </p>
            <p>
              <Moon className="inline h-4 w-4 mr-1 text-indigo-600" />
              {t("changesReport.eveningSummary")
                .replace("{changed}", formatNumber(report.eveningChanges.length, language))
                .replace("{default}", formatNumber(report.defaultEveningCount, language))}
            </p>
          </div>
        </CardContent>
      </Card>

      <ChangesTable
        title={t("changesReport.morningChanges")}
        icon={<Sunrise className="h-5 w-5 text-amber-600" />}
        rows={report.morningChanges}
        changeTypeLabel={changeTypeLabel}
        noChangesText={t("changesReport.noChanges")}
        colNo="#"
        colName={t("customer.name")}
        colDefault={t("changesReport.default")}
        colActual={t("changesReport.actual")}
        colChange={t("changesReport.change")}
        language={language}
      />
      <ChangesTable
        title={t("changesReport.eveningChanges")}
        icon={<Moon className="h-5 w-5 text-indigo-600" />}
        rows={report.eveningChanges}
        changeTypeLabel={changeTypeLabel}
        noChangesText={t("changesReport.noChanges")}
        colNo="#"
        colName={t("customer.name")}
        colDefault={t("changesReport.default")}
        colActual={t("changesReport.actual")}
        colChange={t("changesReport.change")}
        language={language}
      />
    </div>
  );
};

export default DailyChangesReportPanel;
