import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@reports/ui/components/item";
import { Skeleton } from "@reports/ui/components/skeleton";
import { GenerateReport } from "@/features/generate-report";
import { useTemplateList } from "../lib/use-tamplate-list";

interface ITemplateListProps {
  className?: string;
}

export const TemplateList = ({ className }: ITemplateListProps) => {
  const { data: reports, isLoading } = useTemplateList();

  return (
    <ItemGroup className={className}>
      {isLoading && (
        <>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </>
      )}
      {reports?.map((report) => (
        <Item key={report.id} variant="outline">
          <ItemContent>
            <ItemTitle>{report.name}</ItemTitle>
            {report.description && (
              <ItemDescription>{report.description}</ItemDescription>
            )}
          </ItemContent>
          <ItemActions>
            <GenerateReport
              reportId={report.id}
              supportedFormats={report.supportedFormats}
            />
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
};
