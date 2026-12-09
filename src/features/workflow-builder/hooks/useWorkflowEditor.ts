import { useCallback, useMemo, useRef, useState } from "react";
import {
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type OnNodeDrag,
} from "@xyflow/react";
import { createDefaultNodeData } from "../nodes/nodeRegistry";
import { toWorkflowGraph } from "../nodes/workflowFlowMappers";
import type { WorkflowFlowEdge, WorkflowFlowNode } from "../nodes/workflowFlowTypes";
import type { WorkflowGraph, WorkflowNodeData, WorkflowNodeKind } from "../types/workflow";

interface GraphSnapshot {
  nodes: WorkflowFlowNode[];
  edges: WorkflowFlowEdge[];
}

function copySnapshot(nodes: WorkflowFlowNode[], edges: WorkflowFlowEdge[]): GraphSnapshot {
  return { nodes: [...nodes], edges: [...edges] };
}

function createNodeId() {
  return globalThis.crypto?.randomUUID?.() ?? `node-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useWorkflowEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<WorkflowFlowEdge>([]);
  const undoStack = useRef<GraphSnapshot[]>([]);
  const redoStack = useRef<GraphSnapshot[]>([]);
  const dragStartSnapshot = useRef<GraphSnapshot | null>(null);
  const [, setHistoryRevision] = useState(0);

  const refreshHistoryState = useCallback(() => {
    setHistoryRevision((revision) => revision + 1);
  }, []);

  const recordSnapshot = useCallback(
    (snapshot: GraphSnapshot) => {
      undoStack.current = [...undoStack.current, snapshot].slice(-60);
      redoStack.current = [];
      refreshHistoryState();
    },
    [refreshHistoryState],
  );

  const commitGraph = useCallback(
    (nextNodes: WorkflowFlowNode[], nextEdges: WorkflowFlowEdge[]) => {
      recordSnapshot(copySnapshot(nodes, edges));
      setNodes(nextNodes);
      setEdges(nextEdges);
    },
    [edges, nodes, recordSnapshot, setEdges, setNodes],
  );

  const addNode = useCallback(
    (kind: WorkflowNodeKind, position?: { x: number; y: number }) => {
      const offset = nodes.length;
      const node: WorkflowFlowNode = {
        id: createNodeId(),
        type: "workflowNode",
        position: position ?? {
          // Keep click-added nodes in a vertical lane with enough room for
          // their connection handles. Users can rearrange them on the canvas.
          x: 72,
          y: 72 + offset * 150,
        },
        selected: true,
        data: createDefaultNodeData(kind),
      };
      const nextNodes = [
        ...nodes.map((existingNode) => ({ ...existingNode, selected: false })),
        node,
      ];
      commitGraph(nextNodes, edges);
      return node.id;
    },
    [commitGraph, edges, nodes],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) {
        return;
      }

      const duplicate = edges.some(
        (edge) =>
          edge.source === connection.source &&
          edge.target === connection.target &&
          edge.sourceHandle === connection.sourceHandle &&
          edge.targetHandle === connection.targetHandle,
      );
      if (duplicate) return;

      const branchLabel =
        connection.sourceHandle === "true"
          ? "TRUE"
          : connection.sourceHandle === "false"
            ? "FALSE"
            : undefined;
      const nextEdges = addEdge(
        {
          ...connection,
          id: `edge-${createNodeId()}`,
          type: "smoothstep",
          label: branchLabel,
          data: branchLabel ? { branchLabel } : undefined,
          style: { stroke: "var(--muted-foreground)", strokeWidth: 1.5 },
        },
        edges,
      ) as WorkflowFlowEdge[];

      if (nextEdges.length !== edges.length) {
        commitGraph(nodes, nextEdges);
      }
    },
    [commitGraph, edges, nodes],
  );

  const isValidConnection = useCallback(
    (connection: Edge | Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) {
        return false;
      }

      return !edges.some(
        (edge) =>
          edge.source === connection.source &&
          edge.target === connection.target &&
          edge.sourceHandle === connection.sourceHandle &&
          edge.targetHandle === connection.targetHandle,
      );
    },
    [edges],
  );

  const renameNode = useCallback(
    (nodeId: string, name: string) => {
      const nextNodes = nodes.map((node) =>
        node.id === nodeId ? { ...node, data: { ...node.data, name } } : node,
      );
      commitGraph(nextNodes, edges);
    },
    [commitGraph, edges, nodes],
  );

  const updateDescription = useCallback(
    (nodeId: string, description: string) => {
      const nextNodes = nodes.map((node) =>
        node.id === nodeId ? { ...node, data: { ...node.data, description } } : node,
      );
      commitGraph(nextNodes, edges);
    },
    [commitGraph, edges, nodes],
  );

  const updateConfig = useCallback(
    (nodeId: string, field: string, value: string | number) => {
      const nextNodes = nodes.map((node) => {
        if (node.id !== nodeId) return node;
        return {
          ...node,
          data: {
            ...node.data,
            configuration: {
              ...node.data.configuration,
              [field]: value,
            },
          } as WorkflowNodeData,
        };
      });
      commitGraph(nextNodes, edges);
    },
    [commitGraph, edges, nodes],
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      commitGraph(
        nodes.filter((node) => node.id !== nodeId),
        edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId),
      );
    },
    [commitGraph, edges, nodes],
  );

  const onBeforeDelete = useCallback(async () => {
    recordSnapshot(copySnapshot(nodes, edges));
    return true;
  }, [edges, nodes, recordSnapshot]);

  const onNodeDragStart = useCallback<OnNodeDrag<WorkflowFlowNode>>(
    () => {
      dragStartSnapshot.current = copySnapshot(nodes, edges);
    },
    [edges, nodes],
  );

  const onNodeDragStop = useCallback<OnNodeDrag<WorkflowFlowNode>>(() => {
    if (dragStartSnapshot.current) {
      recordSnapshot(dragStartSnapshot.current);
      dragStartSnapshot.current = null;
    }
  }, [recordSnapshot]);

  const undo = useCallback(() => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current = [...redoStack.current, copySnapshot(nodes, edges)].slice(-60);
    setNodes(previous.nodes);
    setEdges(previous.edges);
    refreshHistoryState();
  }, [edges, nodes, refreshHistoryState, setEdges, setNodes]);

  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current = [...undoStack.current, copySnapshot(nodes, edges)].slice(-60);
    setNodes(next.nodes);
    setEdges(next.edges);
    refreshHistoryState();
  }, [edges, nodes, refreshHistoryState, setEdges, setNodes]);

  const loadGraph = useCallback((graph: WorkflowGraph) => {
    const loadedNodes: WorkflowFlowNode[] = graph.nodes.map((node) => ({
      id: node.id,
      type: "workflowNode" as const,
      position: { ...node.position },
      data: { ...node.data, configuration: { ...node.data.configuration } },
    }) as WorkflowFlowNode);
    const loadedEdges: WorkflowFlowEdge[] = graph.edges.map((edge) => {
      const branchLabel = edge.sourceHandle === "true"
        ? "TRUE"
        : edge.sourceHandle === "false"
          ? "FALSE"
          : undefined;
      return {
        ...edge,
        type: "smoothstep" as const,
        label: branchLabel,
        data: branchLabel ? { branchLabel } : undefined,
        style: { stroke: "var(--muted-foreground)", strokeWidth: 1.5 },
      } as WorkflowFlowEdge;
    });
    undoStack.current = [];
    redoStack.current = [];
    setNodes(loadedNodes);
    setEdges(loadedEdges);
    refreshHistoryState();
  }, [refreshHistoryState, setEdges, setNodes]);

  const selectedNode = useMemo(
    () => nodes.find((node) => node.selected) ?? null,
    [nodes],
  );

  const toGraph = useCallback(
    (name: string) => toWorkflowGraph(name, nodes, edges),
    [edges, nodes],
  );

  return {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    isValidConnection,
    onBeforeDelete,
    onNodeDragStart,
    onNodeDragStop,
    selectedNode,
    addNode,
    renameNode,
    updateDescription,
    updateConfig,
    deleteNode,
    undo,
    redo,
    canUndo: undoStack.current.length > 0,
    canRedo: redoStack.current.length > 0,
    loadGraph,
    toGraph,
  };
}
