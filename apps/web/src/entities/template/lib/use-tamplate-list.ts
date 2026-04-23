import { useQuery } from "@tanstack/react-query";
import type { Report } from "@reports/db/schema/reports";
import { apiClient } from "@/shared/api/client";

const fetchReports = (): Promise<Report[]> => apiClient.get("/api/reports");

export const useTemplateList = () => {
  return useQuery({
    queryKey: ["reports"],
    queryFn: fetchReports,
  });
};
