import { DashboardWelcome } from "../components/DashboardWelcome";
import { MarketOverview } from "../components/MarketOverview";
import { QuickActions } from "../components/QuickActions";
import { RecentExecutions } from "../components/RecentExecutions";
import { WorkflowStats } from "../components/WorkflowStats";

export function DashboardPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6">
      <DashboardWelcome />

      <WorkflowStats />

      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <RecentExecutions />
        </div>
        <div className="xl:col-span-2">
          <MarketOverview />
        </div>
      </div>

      <QuickActions />
    </div>
  );
}
