import { useState } from "react";
import { ArrowRight, Clock3, Pause, Play, Plus, Workflow } from "lucide-react";
import { Link } from "react-router";
import { PagePlaceholder } from "../../../components/shared/PagePlaceholder";
import { activateWorkflow, pauseWorkflow } from "../../../services/workflow/workflowManager";
import { useWorkflowStore } from "../../../stores/workflow.store";

function getScheduleSummary(workflow: ReturnType<typeof useWorkflowStore.getState>["workflows"][number]) {
  const schedule = workflow.graph.nodes.find((node) => node.type === "scheduleTrigger");
  if (!schedule || schedule.type !== "scheduleTrigger") return "No schedule trigger";
  return `Every ${schedule.data.configuration.intervalMinutes} minute${schedule.data.configuration.intervalMinutes === 1 ? "" : "s"}`;
}

export function WorkflowsPage() {
  const workflows = useWorkflowStore((state) => state.workflows);
  const [notice, setNotice] = useState<string | null>(null);

  const handlePause = (workflowId: string) => {
    const result = pauseWorkflow(workflowId);
    setNotice(result.message);
  };

  const handleActivate = (workflowId: string) => {
    const workflow = workflows.find((item) => item.id === workflowId);
    if (!workflow) return;
    const result = activateWorkflow(workflow);
    setNotice([result.message, ...(result.warnings ?? [])].join(" "));
  };

  return (
    <PagePlaceholder
      title="Workflows"
      description="Create and manage workflows saved in this browser. Scheduled workflows run only while FINFLOW is open."
    >
      <div className="space-y-5">
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Workflow library</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted">
              {workflows.length} saved workflow{workflows.length === 1 ? "" : "s"} · {workflows.filter((item) => item.status === "active").length} active
            </p>
          </div>
          <Link
            to="/workflows/new"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
          >
            <Plus aria-hidden="true" className="size-4" />
            Create workflow
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        {notice && <p role="status" className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-xs leading-5 text-muted">{notice}</p>}

        {workflows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-14 text-center">
            <Workflow aria-hidden="true" className="mx-auto size-7 text-muted" />
            <h2 className="mt-3 text-sm font-semibold text-foreground">No saved workflows yet</h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted">Create a workflow and save it on this device. Activate it when its Schedule Trigger and connected nodes are ready.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {workflows.map((workflow) => (
              <article key={workflow.id} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-semibold text-foreground">{workflow.name}</h2>
                      <span className={["rounded-full px-2 py-1 text-[9px] font-semibold uppercase tracking-wide", workflow.status === "active" ? "bg-success/10 text-success" : "bg-surface-raised text-muted"].join(" ")}>
                        {workflow.status}
                      </span>
                    </div>
                    <p className="mt-1.5 min-h-5 text-xs leading-5 text-muted">{workflow.description || "No description"}</p>
                  </div>
                  {workflow.status === "active" ? (
                    <button type="button" onClick={() => handlePause(workflow.id)} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground hover:bg-surface-raised">
                      <Pause aria-hidden="true" className="size-3.5" /> Pause
                    </button>
                  ) : (
                    <button type="button" onClick={() => handleActivate(workflow.id)} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-2.5 text-xs font-medium text-primary hover:bg-primary/15">
                      <Play aria-hidden="true" className="size-3.5" /> Activate
                    </button>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="size-3.5" />{getScheduleSummary(workflow)}</span>
                  <span>{workflow.graph.nodes.length} nodes</span>
                  <span>Updated {new Date(workflow.updatedAt).toLocaleString()}</span>
                </div>
                <Link to={`/workflows/${workflow.id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                  Open workflow <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </PagePlaceholder>
  );
}
