import { useMutation } from "@tanstack/react-query";
import type { CreateReportRun } from "@reports/db/schema/report-runs";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { apiClient } from "@/shared/api/client";

export const useGenerateReport = () => {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (payload: CreateReportRun) =>
      apiClient.post("/api/report-runs", payload),
    onSuccess: () => {
      toast.success("Генерация началась", {
        description: "Отчёт появится в списке после завершения",
      });
      navigate({ to: "/" });
    },
  });
};
