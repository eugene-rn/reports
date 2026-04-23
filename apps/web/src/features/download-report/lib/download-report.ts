import { env } from "@reports/env/web";

export const downloadReport = async (runId: string, format: string) => {
  const res = await fetch(
    `${env.VITE_SERVER_URL}/api/report-runs/${runId}/download`
  );
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `report-${runId}.${format}`;
  a.click();
  URL.revokeObjectURL(url);
};
