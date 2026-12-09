import { useExecutionHistoryStore } from "../../../stores/executionHistory.store";
import { PagePlaceholder } from "../../../components/shared/PagePlaceholder";

function formatDuration(milliseconds: number) {
  return milliseconds < 1000
    ? `${Math.round(milliseconds)} ms`
    : `${(milliseconds / 1000).toFixed(2)} s`;
}

function JsonBlock({ label, value }: { label: string; value: unknown }) {
  if (value === undefined) return null;
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 font-mono text-[10px] leading-4 text-muted">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}

export function ExecutionHistoryPage() {
  const executions = useExecutionHistoryStore((state) => state.executions);

  return (
    <PagePlaceholder
      title="Execution History"
      description="Inspect manual and scheduled workflow runs, including each node's input, output, and error details. History is stored on this device."
    >
      {executions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <h2 className="text-sm font-semibold text-foreground">No execution records yet</h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted">Run a workflow from the Builder or wait for an active Schedule Trigger. Real run records will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {executions.map(({ workflowId, workflowName, runType, result }) => {
            const succeeded = result.status === "success";
            return (
              <details key={result.executionId} className="group rounded-xl border border-border bg-surface">
                <summary className="flex cursor-pointer list-none flex-col gap-3 p-4 marker:hidden sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-semibold text-foreground">{workflowName}</h2>
                      <span className="rounded-full bg-surface-raised px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-muted">{runType}</span>
                      <span className={["rounded-full px-2 py-1 text-[9px] font-semibold uppercase tracking-wide", succeeded ? "bg-success/10 text-success" : "bg-danger/10 text-danger"].join(" ")}>{result.status}</span>
                    </div>
                    <p className="mt-1.5 truncate text-[10px] text-muted-foreground">Execution {result.executionId} · Workflow {workflowId}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                    <span>Started {new Date(result.startedAt).toLocaleString()}</span>
                    <span>{formatDuration(result.duration)}</span>
                    <span className="text-primary group-open:hidden">Details ↓</span>
                    <span className="hidden text-primary group-open:inline">Hide ↑</span>
                  </div>
                </summary>

                <div className="space-y-4 border-t border-border p-4 sm:p-5">
                  <div className="grid grid-cols-1 gap-3 text-[11px] text-muted sm:grid-cols-3">
                    <p>Started: {new Date(result.startedAt).toLocaleString()}</p>
                    <p>Finished: {new Date(result.finishedAt).toLocaleString()}</p>
                    <p>Duration: {formatDuration(result.duration)}</p>
                  </div>

                  {result.validation.errors.length > 0 && (
                    <section className="rounded-lg border border-danger/25 bg-danger/5 p-3">
                      <h3 className="text-xs font-semibold text-danger">Validation errors</h3>
                      <ul className="mt-2 list-inside list-disc space-y-1 text-[11px] leading-5 text-muted">
                        {result.validation.errors.map((issue, index) => <li key={`${issue.code}-${index}`}>{issue.message}</li>)}
                      </ul>
                    </section>
                  )}

                  {result.nodeResults.length === 0 ? (
                    <p className="rounded-lg border border-border bg-background p-4 text-xs text-muted">No nodes ran for this execution.</p>
                  ) : (
                    <div className="space-y-3">
                      {result.nodeResults.map((node) => (
                        <article key={node.nodeId} className="rounded-lg border border-border bg-background p-3 sm:p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-xs font-semibold text-foreground">{node.nodeName}</h3>
                              <p className="mt-0.5 text-[10px] text-muted-foreground">{node.nodeType} · {node.nodeId}</p>
                            </div>
                            <span className={["rounded-full px-2 py-1 text-[9px] font-semibold uppercase", node.status === "success" ? "bg-success/10 text-success" : node.status === "failed" ? "bg-danger/10 text-danger" : "bg-surface-raised text-muted"].join(" ")}>{node.status}</span>
                          </div>
                          <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-2">
                            <JsonBlock label="Input" value={node.input} />
                            <JsonBlock label="Output" value={node.output} />
                            {node.error && <JsonBlock label="Error" value={node.error} />}
                            {node.skipReason && <JsonBlock label="Skip reason" value={node.skipReason} />}
                          </div>
                          <p className="mt-3 text-[10px] text-muted-foreground">{new Date(node.startedAt).toLocaleTimeString()} – {new Date(node.finishedAt).toLocaleTimeString()} · {formatDuration(node.duration)}</p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </PagePlaceholder>
  );
}
