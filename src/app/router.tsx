import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router";
import { AppShell } from "../components/layout/AppShell";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { WorkflowsPage } from "../features/workflows/pages/WorkflowsPage";
import { TemplatesPage } from "../features/templates/pages/TemplatesPage";
import { ExecutionHistoryPage } from "../features/execution-history/pages/ExecutionHistoryPage";
import { MarketsPage } from "../features/markets/pages/MarketsPage";
import { NotificationsPage } from "../features/notifications/pages/NotificationsPage";
import { SettingsPage } from "../features/settings/pages/SettingsPage";

const WorkflowBuilder = lazy(() =>
  import("../features/workflow-builder/components/WorkflowBuilder").then((module) => ({
    default: module.WorkflowBuilder,
  })),
);

export const router = createBrowserRouter([
  {
    path: "/",
    Component: AppShell,
    children: [
      { index: true, Component: DashboardPage },
      {
        path: "workflows/new",
        element: (
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted">
                Loading workflow editor…
              </div>
            }
          >
            <WorkflowBuilder />
          </Suspense>
        ),
      },
      {
        path: "workflows/:workflowId",
        element: (
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] items-center justify-center text-sm text-muted">
                Loading workflow editor…
              </div>
            }
          >
            <WorkflowBuilder />
          </Suspense>
        ),
      },
      { path: "workflows", Component: WorkflowsPage },
      { path: "templates", Component: TemplatesPage },
      { path: "history", Component: ExecutionHistoryPage },
      { path: "markets", Component: MarketsPage },
      { path: "notifications", Component: NotificationsPage },
      { path: "settings", Component: SettingsPage },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
