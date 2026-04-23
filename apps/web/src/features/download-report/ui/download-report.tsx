import { Button } from "@reports/ui/components/button";
import { DownloadIcon } from "lucide-react";
import { downloadReport } from "../lib/download-report";

interface IDownloadReportProps {
  runId: string;
  format: string;
}

export const DownloadReport = ({ runId, format }: IDownloadReportProps) => {
  return (
    <Button onClick={() => downloadReport(runId, format)}>
      <DownloadIcon strokeWidth={2.4} />
      Загрузить
    </Button>
  );
};
