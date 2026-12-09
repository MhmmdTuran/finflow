import { useCallback, type DragEvent } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type IsValidConnection,
  type OnBeforeDelete,
  type OnEdgesChange,
  type OnNodeDrag,
  type OnNodesChange,
} from "@xyflow/react";
import { MousePointer2 } from "lucide-react";
import { getWorkflowNodeDefinition, isWorkflowNodeKind } from "../nodes/nodeRegistry";
import { workflowNodeTypes } from "../nodes/WorkflowNode";
import { workflowNodeDragType } from "../panels/NodeLibrary";
import type { WorkflowFlowEdge, WorkflowFlowNode } from "../nodes/workflowFlowTypes";
import type { WorkflowNodeData, WorkflowNodeKind } from "../types/workflow";

interface WorkflowCanvasProps {
  nodes: WorkflowFlowNode[];
  edges: WorkflowFlowEdge[];
  onNodesChange: OnNodesChange<WorkflowFlowNode>;
  onEdgesChange: OnEdgesChange<WorkflowFlowEdge>;
  onConnect: (connection: Connection) => void;
  isValidConnection: IsValidConnection<WorkflowFlowEdge>;
  onBeforeDelete: OnBeforeDelete<WorkflowFlowNode, WorkflowFlowEdge>;
  onNodeDragStart: OnNodeDrag<WorkflowFlowNode>;
  onNodeDragStop: OnNodeDrag<WorkflowFlowNode>;
  onAddNode: (kind: WorkflowNodeKind, position: { x: number; y: number }) => void;
  onSelectNode: (nodeId: string) => void;
}

function WorkflowCanvasSurface({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  isValidConnection,
  onBeforeDelete,
  onNodeDragStart,
  onNodeDragStop,
  onAddNode,
  onSelectNode,
}: WorkflowCanvasProps) {
  const { screenToFlowPosition } = useReactFlow<WorkflowFlowNode, WorkflowFlowEdge>();
  const defaultViewport = window.matchMedia("(min-width: 1280px)").matches
    ? { x: 100, y: 40, zoom: 1 }
    : { x: 20, y: 30, zoom: 0.9 };

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData(workflowNodeDragType);
      if (!isWorkflowNodeKind(kind)) return;

      onAddNode(
        kind,
        screenToFlowPosition({ x: event.clientX, y: event.clientY }),
      );
    },
    [onAddNode, screenToFlowPosition],
  );

  return (
    <div
      aria-label="Workflow canvas"
      className="workflow-canvas relative min-h-[540px] flex-1 overflow-hidden bg-background xl:min-h-0"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <ReactFlow<WorkflowFlowNode, WorkflowFlowEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={workflowNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onBeforeDelete={onBeforeDelete}
        onNodeDragStart={onNodeDragStart}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={(_event, node) => onSelectNode(node.id)}
        defaultEdgeOptions={{
          type: "smoothstep",
          style: { stroke: "var(--muted-foreground)", strokeWidth: 1.5 },
        }}
        deleteKeyCode={["Backspace", "Delete"]}
        defaultViewport={defaultViewport}
        snapToGrid
        snapGrid={[16, 16]}
        minZoom={0.25}
        maxZoom={1.5}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--border)"
        />
        <Controls
          position="bottom-left"
          showInteractive={false}
          aria-label="Canvas controls"
        />
        <MiniMap
          position="bottom-right"
          pannable
          zoomable
          ariaLabel="Workflow canvas overview"
          nodeColor={(node) =>
            getWorkflowNodeDefinition((node.data as WorkflowNodeData).kind).accent
          }
          style={{
            backgroundColor: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 10,
          }}
        />
        <Panel position="top-left">
          <div className="rounded-lg border border-border bg-surface/90 px-2.5 py-1.5 text-[10px] font-medium text-muted shadow-sm backdrop-blur">
            {nodes.length} nodes <span className="mx-1.5 text-border">·</span> {edges.length} connections
          </div>
        </Panel>
        {nodes.length === 0 && (
          <Panel position="top-center">
            <div className="mt-20 flex max-w-[280px] flex-col items-center rounded-2xl border border-dashed border-border bg-surface/90 px-6 py-7 text-center shadow-lg backdrop-blur">
              <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <MousePointer2 aria-hidden="true" className="size-5" />
              </span>
              <h2 className="text-sm font-semibold text-foreground">Start building</h2>
              <p className="mt-1.5 text-xs leading-5 text-muted">
                Drag a node from the library, or click a node to add it here.
              </p>
            </div>
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
}

export function WorkflowCanvas(props: WorkflowCanvasProps) {
  return (
    <ReactFlowProvider>
      <WorkflowCanvasSurface {...props} />
    </ReactFlowProvider>
  );
}
