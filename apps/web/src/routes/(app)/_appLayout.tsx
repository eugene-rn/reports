import { Header } from "@/shared/ui";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/(app)/_appLayout")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div>
      <div className="flex border-b">
        <Header />
      </div>
      <div className="max-w-7xl mx-auto py-5">
        <Outlet />
      </div>
    </div>
  );
}
