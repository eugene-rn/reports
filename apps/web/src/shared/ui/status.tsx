import { Badge } from "@reports/ui/components/badge";
import { CheckIcon, Loader, XIcon } from "lucide-react";

type StatusType = "completed" | "running" | "failed";

interface IStatusProps {
  status: StatusType;
}

export const Status = ({ status }: IStatusProps) => {
  const getBadge = () => {
    switch (status) {
      case "completed":
        return (
          <Badge className="bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300">
            <CheckIcon
              data-icon="inline-start"
              className="size-3"
              strokeWidth={2.4}
            />
            Готово
          </Badge>
        );
      case "running":
        return (
          <Badge className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Loader data-icon="inline-start" className="size-3 animate-spin" />
            Генерируется
          </Badge>
        );
      default:
        return (
          <Badge variant="destructive">
            <XIcon
              data-icon="inline-start"
              className="size-3"
              strokeWidth={2.4}
            />
            Произошла ошибка
          </Badge>
        );
    }
  };

  return getBadge();
};
