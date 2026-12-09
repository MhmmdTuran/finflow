import { ArrowRight, Workflow } from "lucide-react";
import { Link } from "react-router";
import { useExecutionHistoryStore } from "../../../stores/executionHistory.store";

function formatDuration(milliseconds: number) {
  return milliseconds < 1000
    ? `${Math.round(milliseconds)} ms`
    : `${(milliseconds / 1000).toFixed(2)} s`;
}

export function RecentExecutions() {
  const allExecutions = useExecutionHistoryStore((state) => state.executions);
  const executions = allExecutions.slice(0, 5);

  return (
    <section className="h-full rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Recent executions</h2>
          <p className="mt-1 text-xs text-muted">Latest recorded workflow runs</p>
        </div>
        <Link
          to="/history"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
        >
          View history
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>

      {executions.length === 0 ? (
        <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-border px-5 text-center">
          <Workflow aria-hidden="true" className="size-6 text-muted" />
          <p className="mt-3 text-sm font-medium text-foreground">No executions yet</p>
          <p className="mt-1 max-w-xs text-xs leading-5 text-muted">Manual tests and scheduled runs will appear here after they run.</p>
        </div>
      ) : (
        <>
          <div className="mb-2 hidden grid-cols-[minmax(0,1fr)_120px_84px_66px] gap-3 px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:grid">
            <span>Workflow</span>
            <span>Run time</span>
            <span>Status</span>
            <span className="text-right">Duration</span>
          </div>
          <div className="space-y-1">
            {executions.map((execution) => {
              const status = execution.result.status;
              const isSuccess = status === "success";
              return (
                <article
                  key={execution.result.executionId}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg px-2 py-3 transition-colors hover:bg-surface-raised sm:grid-cols-[minmax(0,1fr)_120px_84px_66px] sm:gap-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Workflow aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-foreground">{execution.workflowName}</span>
                      <span className="mt-0.5 block text-[10px] capitalize text-muted-foreground">{execution.runType}</span>
                    </span>
                  </div>
                  <span className="col-start-1 row-start-2 pl-12 text-xs text-muted sm:col-auto sm:row-auto sm:pl-0">
                    {new Date(execution.result.startedAt).toLocaleString()}
                  </span>
                  <span
                    className={["col-start-2 row-start-1 inline-flex items-center gap-1.5 justify-self-end rounded-full px-2 py-1 text-[11px] font-medium capitalize sm:col-auto sm:row-auto sm:justify-self-start", isSuccess ? "bg-success/10 text-success" : "bg-danger/10 text-danger"].join(" ")}
                  >
                    <span aria-hidden="true" className={["size-1.5 rounded-full", isSuccess ? "bg-success" : "bg-danger"].join(" ")} />
                    {status}
                  </span>
                  <span className="col-start-2 row-start-2 justify-self-end font-mono text-xs tabular-nums text-muted sm:col-auto sm:row-auto">
                    {formatDuration(execution.result.duration)}
                  </span>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
