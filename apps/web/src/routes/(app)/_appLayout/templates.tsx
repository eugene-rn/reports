import { createFileRoute } from "@tanstack/react-router";
import { TemplateList } from "@/entities/template";

export const Route = createFileRoute("/(app)/_appLayout/templates")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div>
      <h2 className="scroll-m-20 text-xl font-semibold tracking-tight">
        Шаблоны
      </h2>
      <TemplateList className="mt-4" />
    </div>
  );
}
