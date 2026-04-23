import { useQuery } from "@tanstack/react-query";
import type { ReportRun } from "@reports/db/schema/report-runs";
import { apiClient } from "@/shared/api/client";

const fetchReportRuns = (): Promise<ReportRun[]> =>
  apiClient.get("/api/report-runs");

export const useReportList = () => {
  return useQuery({
    queryKey: ["report-runs"],
    queryFn: fetchReportRuns,
    refetchInterval: (query) => {
      const runs = query.state.data;
      const hasPending = runs?.some(
        (r) => r.status === "pending" || r.status === "running"
      );
      return hasPending ? 2000 : false;
    },
  });
};
