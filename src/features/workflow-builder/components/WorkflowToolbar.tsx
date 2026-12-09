import {
  ArrowLeft,
  Clock3,
  LoaderCircle,
  Pause,
  Play,
  Redo2,
  Save,
  Undo2,
  Workflow,
} from "lucide-react";
import { Link } from "react-router";

interface WorkflowToolbarProps {
  name: string;
  onNameChange: (name: string) => void;
  description: string;
  onDescriptionChange: (description: string) => void;
  nodeCount: number;
  connectionCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onTest: () => void;
  canTest: boolean;
  testMessage: string;
  isTesting: boolean;
  canSave: boolean;
  isDirty: boolean;
  onSave: () => void;
  canActivate: boolean;
  isActive: boolean;
  activationMessage: string;
  onActivate: () => void;
  onPause: () => void;
  latestRunSummary?: string;
  onViewLatestRun?: () => void;
}

export function WorkflowToolbar({
  name,
  onNameChange,
  description,
  onDescriptionChange,
  nodeCount,
  connectionCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onTest,
  canTest,
  testMessage,
  isTesting,
  canSave,
  isDirty,
  onSave,
  canActivate,
  isActive,
  activationMessage,
  onActivate,
  onPause,
  latestRunSummary,
  onViewLatestRun,
}: WorkflowToolbarProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-border bg-background px-4 py-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <Link
          to="/workflows"
          aria-label="Back to workflows"
          title="Back to workflows"
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-surface-raised hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Workflow aria-hidden="true" className="size-4 text-primary" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Workflow builder
            </span>
            <span
              className={[
                "rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide",
                isActive
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-border bg-surface text-muted",
              ].join(" ")}
            >
              {isActive ? "Active" : "Paused / Draft"}
            </span>
          </div>
          <input
            aria-label="Workflow name"
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Untitled workflow"
            className="mt-1.5 block w-full max-w-[340px] truncate border-0 bg-transparent p-0 text-base font-semibold text-foreground outline-none placeholder:text-muted-foreground focus:ring-0 sm:text-lg"
          />
          <input
            aria-label="Workflow description"
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            placeholder="Describe what this workflow does"
            className="mt-1 block w-full max-w-[460px] truncate border-0 bg-transparent p-0 text-xs text-muted outline-none placeholder:text-muted-foreground focus:ring-0"
          />
          <p className="mt-1 text-[10px] text-muted-foreground">
            {nodeCount} nodes · {connectionCount} connections · {isDirty ? "unsaved changes" : "saved on this device"}
          </p>
          {isActive && (
            <p className="mt-1 text-[10px] leading-4 text-warning">
              Runs while the app is open and resumes after reopening. Pause stops new runs; an execution already running will finish.
            </p>
          )}
          {latestRunSummary && onViewLatestRun && (
            <button
              type="button"
              onClick={onViewLatestRun}
              className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-medium text-primary hover:underline"
            >
              <Clock3 aria-hidden="true" className="size-3" />
              {latestRunSummary} · View result
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-border bg-surface p-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || isTesting}
            aria-label="Undo"
            title="Undo canvas change"
            className="flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-raised hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Undo2 aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo || isTesting}
            aria-label="Redo"
            title="Redo canvas change"
            className="flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-raised hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Redo2 aria-hidden="true" className="size-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave || isTesting}
          title={canSave ? "Save this workflow on this device." : "There are no unsaved changes."}
          aria-label="Save"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Save aria-hidden="true" className="size-3.5" />
          <span>Save</span>
        </button>
        <button
          type="button"
          onClick={onTest}
          disabled={isTesting || !canTest}
          title={testMessage}
          aria-label="Test"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-primary/30 bg-primary px-3 text-xs font-medium text-white transition-colors hover:bg-primary/90 disabled:cursor-wait disabled:opacity-70"
        >
          {isTesting ? (
            <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
          ) : (
            <Play aria-hidden="true" className="size-3.5" />
          )}
          <span>{isTesting ? "Testing…" : "Test"}</span>
        </button>
        <button
          type="button"
          onClick={onActivate}
          disabled={!canActivate || isActive || isTesting}
          title={activationMessage}
          aria-label="Activate"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Play aria-hidden="true" className="size-3.5" />
          <span>Activate</span>
        </button>
        <button
          type="button"
          onClick={onPause}
          disabled={!isActive}
          title={isActive ? "Pause scheduled runs for this editor session." : "No schedule is currently active."}
          aria-label="Pause"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Pause aria-hidden="true" className="size-3.5" />
          <span>Pause</span>
        </button>
      </div>
    </header>
  );
}
