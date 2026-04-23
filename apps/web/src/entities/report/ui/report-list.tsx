import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@reports/ui/components/item";
import { Skeleton } from "@reports/ui/components/skeleton";
import { DownloadReport } from "@/features/download-report";
import { Status } from "@/shared/ui";
import { useReportList } from "../lib/use-report-list";

interface IReportListProps {
  className?: string;
}

export const ReportList = ({ className }: IReportListProps) => {
  const { data: runs, isLoading } = useReportList();

  return (
    <ItemGroup className={className}>
      {isLoading && (
        <>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </>
      )}
      {runs?.map((run) => (
        <Item key={run.id} variant="outline">
          <ItemContent>
            <ItemTitle>{run.reportId}</ItemTitle>
            <ItemDescription>{run.format.toUpperCase()}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Status status={run.status as "completed" | "running" | "failed"} />
            {run.status === "completed" && (
              <DownloadReport runId={run.id} format={run.format} />
            )}
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
};
