import { cn } from "@reports/ui/lib/utils";
import { Loader2 } from "lucide-react";

interface ILoaderProps {
  className?: string;
}

export const Loader = ({ className }: ILoaderProps) => {
  return (
    <div className={cn("flex h-full items-center justify-center", className)}>
      <Loader2 className="animate-spin h-full" strokeWidth={2.4} />
    </div>
  );
};
