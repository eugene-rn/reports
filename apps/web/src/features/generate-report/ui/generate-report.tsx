import { Button } from "@reports/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@reports/ui/components/dropdown-menu";
import type { Report } from "@reports/db/schema/reports";
import { ChevronDownIcon } from "lucide-react";
import { useGenerateReport } from "../lib/use-generate-report";

interface IGenerateReportProps {
  reportId: string;
  supportedFormats: Report["supportedFormats"];
}

export const GenerateReport = ({
  reportId,
  supportedFormats,
}: IGenerateReportProps) => {
  const { mutate, isPending } = useGenerateReport();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button disabled={isPending}>
            Сгенерировать отчет <ChevronDownIcon />
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        {supportedFormats.map((format) => (
          <DropdownMenuItem
            key={format}
            onClick={() => {
              const now = new Date();
              const year = now.getFullYear();
              const today = now.toISOString().slice(0, 10);
              mutate({
                reportId,
                format,
                parameters: { dateFrom: `${year - 1}-01-01`, dateTo: today },
              });
            }}
          >
            {format.toUpperCase()}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
