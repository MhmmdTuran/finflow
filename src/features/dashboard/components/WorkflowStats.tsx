import {
  CircleAlert,
  CirclePause,
  CirclePlay,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { useExecutionHistoryStore } from "../../../stores/executionHistory.store";
import { useWorkflowStore } from "../../../stores/workflow.store";
import { calculateWorkflowDashboardStats } from "../data/workflowDashboardStats";

type StatTone = "blue" | "green" | "amber" | "red";

interface WorkflowStat {
  label: string;
  value: number;
  detail: string;
  tone: StatTone;
}

const statIcons: Record<StatTone, LucideIcon> = {
  blue: Workflow,
  green: CirclePlay,
  amber: CirclePause,
  red: CircleAlert,
};

const toneStyles: Record<StatTone, string> = {
  blue: "bg-primary/10 text-primary",
  green: "bg-success/10 text-success",
  amber: "bg-warning/10 text-warning",
  red: "bg-danger/10 text-danger",
};

export function WorkflowStats() {
  const workflows = useWorkflowStore((state) => state.workflows);
  const executions = useExecutionHistoryStore((state) => state.executions);
  const summary = calculateWorkflowDashboardStats(workflows, executions);
  const stats: WorkflowStat[] = [
    { label: "Total Workflows", value: summary.total, detail: "Saved on this device", tone: "blue" },
    { label: "Active Workflows", value: summary.active, detail: "Schedules enabled", tone: "green" },
    { label: "Paused Workflows", value: summary.paused, detail: "Not scheduling runs", tone: "amber" },
    { label: "Failed Workflows", value: summary.failed, detail: "Latest run failed or rejected", tone: "red" },
  ];

  return (
    <section aria-labelledby="workflow-stats-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="workflow-stats-title" className="text-sm font-semibold text-foreground">
          Workflow statistics
        </h2>
        <span className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
          Local records
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = statIcons[stat.tone];
          return (
            <article
              key={stat.label}
              className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/30 sm:p-5"
            >
              <span className={`flex size-10 items-center justify-center rounded-xl ${toneStyles[stat.tone]}`}>
                <Icon aria-hidden="true" className="size-[18px]" />
              </span>
              <p className="mt-5 text-sm font-medium text-muted">{stat.label}</p>
              <div className="mt-1 flex items-end justify-between gap-2">
                <p className="font-mono text-3xl font-semibold leading-none tracking-tight tabular-nums text-foreground">
                  {stat.value.toLocaleString()}
                </p>
                <p className="text-right text-xs text-muted-foreground">{stat.detail}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
