import { CheckCircle2, CircleX, Clock3, SkipForward, TriangleAlert, X } from "lucide-react";
import type { WorkflowExecutionResult } from "../../../core/workflow-engine/types/execution.ts";

function formatDuration(duration: number) {
  return duration < 1000 ? `${duration} ms` : `${(duration / 1000).toFixed(2)} s`;
}

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function formatNodeType(value: string) {
  return value.replace(/([a-z])([A-Z])/g, "$1 $2");
}

function ResultPayload({ value }: { value: unknown }) {
  return (
    <pre className="max-h-52 overflow-auto rounded-lg border border-border bg-background p-3 text-[11px] leading-5 text-muted">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function ExecutionResultDialog({
  result,
  onClose,
}: {
  result: WorkflowExecutionResult;
  onClose: () => void;
}) {
  const isDemo = result.nodeResults.some(
    (node) => node.output?.isDemo === true || String(node.output?.source ?? "").includes("DEMO"),
  );
  const statusIcon =
    result.status === "success" ? CheckCircle2 : result.status === "failed" ? CircleX : TriangleAlert;
  const StatusIcon = statusIcon;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="execution-result-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusIcon
                aria-hidden="true"
                className={[
                  "size-5",
                  result.status === "success"
                    ? "text-success"
                    : result.status === "failed"
                      ? "text-danger"
                      : "text-warning",
                ].join(" ")}
              />
              <h2 id="execution-result-title" className="text-base font-semibold text-foreground">
                {result.mode === "test" ? "Test run result" : "Scheduled run result"}
              </h2>
              <span className="rounded-full border border-border bg-surface-raised px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
                {result.status}
              </span>
              {isDemo && (
                <span className="rounded-full border border-warning/30 bg-warning/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-warning">
                  DEMO data
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-muted">
              Workflow {result.workflowId} · execution {result.executionId}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Clock3 aria-hidden="true" className="size-3.5" />
              {formatDuration(result.duration)} · {formatTime(result.startedAt)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close execution result"
            onClick={onClose}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted hover:bg-surface-raised hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          {isDemo && (
            <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs leading-5 text-warning">
              Market values in this run came from the deterministic DEMO adapter. No live market provider was called.
            </p>
          )}

          {(result.validation.errors.length > 0 || result.validation.warnings.length > 0) && (
            <section className="space-y-2" aria-label="Validation results">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Graph validation</h3>
              {result.validation.errors.map((issue, index) => (
                <p key={`error-${issue.code}-${index}`} className="rounded-lg border border-danger/25 bg-danger/5 p-3 text-xs leading-5 text-danger">
                  {issue.message}
                </p>
              ))}
              {result.validation.warnings.map((issue, index) => (
                <p key={`warning-${issue.code}-${index}`} className="rounded-lg border border-warning/25 bg-warning/5 p-3 text-xs leading-5 text-warning">
                  {issue.message}
                </p>
              ))}
            </section>
          )}

          <section className="space-y-3" aria-label="Node execution results">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Node results</h3>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {result.nodeResults.filter((node) => node.status === "success").length} succeeded · {result.nodeResults.filter((node) => node.status === "failed").length} failed · {result.nodeResults.filter((node) => node.status === "skipped").length} skipped
              </span>
            </div>

            {result.nodeResults.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted">
                No nodes ran because graph validation rejected this workflow.
              </p>
            ) : (
              result.nodeResults.map((node) => {
                const NodeIcon =
                  node.status === "success" ? CheckCircle2 : node.status === "failed" ? CircleX : SkipForward;
                return (
                  <article key={node.nodeId} className="rounded-xl border border-border bg-background/70">
                    <div className="flex items-start justify-between gap-3 p-3.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <NodeIcon
                          aria-hidden="true"
                          className={[
                            "mt-0.5 size-4 shrink-0",
                            node.status === "success"
                              ? "text-success"
                              : node.status === "failed"
                                ? "text-danger"
                                : "text-muted-foreground",
                          ].join(" ")}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">{node.nodeName}</p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                            {formatNodeType(node.nodeType)} · {formatDuration(node.duration)} · <span className="font-mono normal-case">{node.nodeId}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {node.selectedBranch && (
                          <span className="rounded-md bg-warning/10 px-2 py-1 text-[9px] font-bold uppercase text-warning">
                            {node.selectedBranch} branch
                          </span>
                        )}
                        <span className="text-[10px] font-semibold uppercase text-muted">{node.status}</span>
                      </div>
                    </div>
                    {node.error && (
                      <p className="border-t border-danger/20 px-3.5 py-3 text-xs leading-5 text-danger">
                        <span className="font-semibold">{node.error.code}: </span>
                        {node.error.message}
                      </p>
                    )}
                    {node.skipReason && (
                      <p className="border-t border-border px-3.5 py-3 text-xs leading-5 text-muted">
                        {node.skipReason}
                      </p>
                    )}
                    {(node.output || node.error) && (
                      <details className="border-t border-border px-3.5 py-2.5">
                        <summary className="cursor-pointer text-[11px] font-medium text-primary">Input / output</summary>
                        <div className="mt-3 space-y-3">
                          <div>
                            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">Input</p>
                            <ResultPayload value={node.input} />
                          </div>
                          {node.output && (
                            <div>
                              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">Output</p>
                              <ResultPayload value={node.output} />
                            </div>
                          )}
                        </div>
                      </details>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
