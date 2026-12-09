import { useEffect, useRef, useState } from "react";
import { Blocks, SlidersHorizontal, Workflow } from "lucide-react";
import type { NodeExecutionResult, WorkflowExecutionResult } from "../../../core/workflow-engine/types/execution.ts";
import { runWorkflowTest } from "../../../services/workflow/runWorkflowTest";
import { activateWorkflow, pauseWorkflow, saveWorkflow } from "../../../services/workflow/workflowManager";
import { toWorkflowDefinition } from "../../../services/workflow/workflowGraphAdapter";
import { useExecutionHistoryStore } from "../../../stores/executionHistory.store";
import { useWorkflowStore } from "../../../stores/workflow.store";
import type { StoredWorkflow } from "../../../services/storage/workflowStorage";
import { WorkflowCanvas } from "../canvas/WorkflowCanvas";
import { useWorkflowEditor } from "../hooks/useWorkflowEditor";
import { NodeConfigurationPanel } from "../panels/NodeConfigurationPanel";
import { NodeLibrary } from "../panels/NodeLibrary";
import type { WorkflowNodeKind } from "../types/workflow";
import { ExecutionResultDialog } from "./ExecutionResultDialog";
import { WorkflowToolbar } from "./WorkflowToolbar";
import { useNavigate, useParams } from "react-router";

type MobilePanel = "library" | "canvas" | "configuration";

const mobilePanels: { id: MobilePanel; label: string; icon: typeof Blocks }[] = [
  { id: "library", label: "Nodes", icon: Blocks },
  { id: "canvas", label: "Canvas", icon: Workflow },
  { id: "configuration", label: "Settings", icon: SlidersHorizontal },
];

function createDraftWorkflowId() {
  return globalThis.crypto?.randomUUID?.() ?? `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatLatestRun(result: WorkflowExecutionResult) {
  const kind = result.mode === "test" ? "Manual" : "Scheduled";
  const time = new Date(result.finishedAt).toLocaleTimeString();
  return `${kind} ${result.status} · ${time}`;
}

export function WorkflowBuilder() {
  const [workflowName, setWorkflowName] = useState("Untitled workflow");
  const [workflowDescription, setWorkflowDescription] = useState("");
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("canvas");
  const { workflowId: routeWorkflowId } = useParams();
  const navigate = useNavigate();
  const [newWorkflowId] = useState(createDraftWorkflowId);
  const [createdAt] = useState(() => new Date().toISOString());
  const workflowId = routeWorkflowId ?? newWorkflowId;
  const [isTesting, setIsTesting] = useState(false);
  const [resultDialogOpen, setResultDialogOpen] = useState(false);
  const [latestExecutionOverride, setLatestExecutionOverride] = useState<WorkflowExecutionResult | null>(null);
  const [liveNodeResults, setLiveNodeResults] = useState<NodeExecutionResult[]>([]);
  const [runnerNotice, setRunnerNotice] = useState<string | null>(null);
  const editor = useWorkflowEditor();
  const loadedWorkflowId = useRef<string | null>(null);
  const savedWorkflow = useWorkflowStore((state) => state.workflows.find((item) => item.id === workflowId));
  const savedExecutions = useExecutionHistoryStore((state) => state.executions);

  useEffect(() => {
    if (loadedWorkflowId.current === workflowId) return;
    loadedWorkflowId.current = workflowId;
    if (savedWorkflow) {
      setWorkflowName(savedWorkflow.name);
      setWorkflowDescription(savedWorkflow.description);
      editor.loadGraph(savedWorkflow.graph);
      setLatestExecutionOverride(null);
      return;
    }
    if (routeWorkflowId) {
      setRunnerNotice("This saved workflow could not be found on this device.");
    }
  }, [editor.loadGraph, routeWorkflowId, savedWorkflow, workflowId]);

  const normalizedName = workflowName.trim() || "Untitled workflow";
  const normalizedDescription = workflowDescription.trim();
  const builderGraph = editor.toGraph(normalizedName);
  const engineWorkflow = toWorkflowDefinition(builderGraph, workflowId);
  const isActive = savedWorkflow?.status === "active";
  const previousExecution = savedExecutions.find((item) => item.workflowId === workflowId)?.result ?? null;
  const latestExecution = latestExecutionOverride ?? previousExecution;
  const currentContent = JSON.stringify({ name: normalizedName, description: normalizedDescription, graph: builderGraph });
  const savedContent = savedWorkflow
    ? JSON.stringify({ name: savedWorkflow.name, description: savedWorkflow.description, graph: savedWorkflow.graph })
    : null;
  const isDirty = savedContent !== currentContent;
  const hasManualTrigger = engineWorkflow.nodes.some((node) => node.type === "manualTrigger");
  const testMessage = hasManualTrigger
    ? "Run this workflow manually with live BingX market data."
    : "Add a Manual Trigger to run a test now. Schedule Triggers run automatically after their interval.";
  const activationMessage = "Activation requires a valid connected workflow with at least one Schedule Trigger.";

  const currentWorkflow = (status: StoredWorkflow["status"]): StoredWorkflow => ({
    id: workflowId,
    name: normalizedName,
    description: normalizedDescription,
    graph: builderGraph,
    status,
    createdAt: savedWorkflow?.createdAt ?? createdAt,
    updatedAt: new Date().toISOString(),
  });

  const addNodeFromLibrary = (kind: WorkflowNodeKind) => {
    editor.addNode(kind);
    setMobilePanel("canvas");
  };

  const runTest = async () => {
    if (isTesting) return;
    setIsTesting(true);
    setLiveNodeResults([]);
    setRunnerNotice(null);
    try {
      const result = await runWorkflowTest(engineWorkflow, (nodeResult) => setLiveNodeResults((items) => [...items.filter((item) => item.nodeId !== nodeResult.nodeId), nodeResult]));
      setLatestExecutionOverride(result);
      setResultDialogOpen(true);
    } catch (error) {
      setRunnerNotice(error instanceof Error ? error.message : "Workflow test could not be started.");
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    const result = saveWorkflow(currentWorkflow(savedWorkflow?.status ?? "paused"));
    setRunnerNotice(result.message);
    if (result.success && !routeWorkflowId) {
      navigate(`/workflows/${workflowId}`, { replace: true });
    }
  };

  const activateSchedule = () => {
    const result = activateWorkflow(currentWorkflow("active"));
    setRunnerNotice([result.message, ...(result.warnings ?? [])].join(" "));
    if (result.success && !routeWorkflowId) {
      navigate(`/workflows/${workflowId}`, { replace: true });
    }
  };

  const pauseSchedule = () => {
    const result = pauseWorkflow(workflowId);
    setRunnerNotice(result.message);
  };

  return (
    <div className="-mx-4 -my-7 flex min-h-[calc(100vh-120px)] flex-col xl:h-[calc(100vh-120px)]">
      <WorkflowToolbar
        name={workflowName}
        onNameChange={setWorkflowName}
        description={workflowDescription}
        onDescriptionChange={setWorkflowDescription}
        nodeCount={builderGraph.nodes.length}
        connectionCount={builderGraph.edges.length}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onUndo={editor.undo}
        onRedo={editor.redo}
        onTest={runTest}
        canTest={hasManualTrigger}
        testMessage={testMessage}
        isTesting={isTesting}
        canSave={isDirty || !savedWorkflow}
        isDirty={isDirty}
        onSave={handleSave}
        canActivate={builderGraph.nodes.length > 0}
        isActive={isActive}
        activationMessage={activationMessage}
        onActivate={activateSchedule}
        onPause={pauseSchedule}
        latestRunSummary={latestExecution ? formatLatestRun(latestExecution) : undefined}
        onViewLatestRun={latestExecution ? () => setResultDialogOpen(true) : undefined}
      />

      {runnerNotice && (
        <p
          role="status"
          className="border-b border-border bg-surface px-4 py-2 text-xs text-muted sm:px-6"
        >
          {runnerNotice}
        </p>
      )}

      {isTesting && <div role="status" className="flex flex-wrap gap-2 border-b border-border bg-surface px-4 py-2 text-xs sm:px-6">{liveNodeResults.map((node) => <span key={node.nodeId} className={node.status === "failed" ? "text-danger" : node.status === "success" ? "text-success" : "text-primary"}>{node.nodeName}: {node.status}</span>)}</div>}

      <div
        className="grid grid-cols-3 border-b border-border bg-surface xl:hidden"
        role="tablist"
        aria-label="Workflow editor panels"
      >
        {mobilePanels.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mobilePanel === id}
            onClick={() => setMobilePanel(id)}
            className={[
              "flex h-11 items-center justify-center gap-2 border-b-2 text-xs font-medium transition-colors",
              mobilePanel === id
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-foreground",
            ].join(" ")}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid min-h-[580px] flex-1 grid-cols-1 overflow-hidden xl:min-h-[calc(100vh-300px)] xl:grid-cols-[250px_minmax(0,1fr)_300px]">
        <div
          className={[
            "min-h-0 min-w-0 overflow-hidden xl:flex xl:flex-col",
            mobilePanel === "library" ? "flex" : "hidden",
          ].join(" ")}
        >
          <NodeLibrary onAddNode={addNodeFromLibrary} />
        </div>

        <div
          className={[
            "min-h-0 min-w-0 flex-col overflow-hidden xl:flex",
            mobilePanel === "canvas" ? "flex" : "hidden",
          ].join(" ")}
        >
          <WorkflowCanvas
            nodes={editor.nodes}
            edges={editor.edges}
            onNodesChange={editor.onNodesChange}
            onEdgesChange={editor.onEdgesChange}
            onConnect={editor.onConnect}
            isValidConnection={editor.isValidConnection}
            onBeforeDelete={editor.onBeforeDelete}
            onNodeDragStart={editor.onNodeDragStart}
            onNodeDragStop={editor.onNodeDragStop}
            onAddNode={editor.addNode}
            onSelectNode={() => setMobilePanel("configuration")}
          />
        </div>

        <div
          className={[
            "min-h-0 min-w-0 overflow-hidden xl:flex xl:flex-col",
            mobilePanel === "configuration" ? "flex" : "hidden",
          ].join(" ")}
        >
          <NodeConfigurationPanel
            node={editor.selectedNode}
            onRenameNode={editor.renameNode}
            onUpdateDescription={editor.updateDescription}
            onUpdateConfig={editor.updateConfig}
            onDeleteNode={editor.deleteNode}
          />
        </div>
      </div>

      {resultDialogOpen && latestExecution && (
        <ExecutionResultDialog
          result={latestExecution}
          onClose={() => setResultDialogOpen(false)}
        />
      )}
    </div>
  );
}
