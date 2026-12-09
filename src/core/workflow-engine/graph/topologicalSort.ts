export interface TopologicalNodeRef {
  id: string;
}

export interface TopologicalEdgeRef {
  source: string;
  target: string;
}

export interface TopologicalSortResult {
  orderedNodeIds: string[];
  cycleNodeIds: string[];
}

export function topologicalSort(
  nodes: readonly TopologicalNodeRef[],
  edges: readonly TopologicalEdgeRef[],
): TopologicalSortResult {
  const nodeIds = [...new Set(nodes.map((node) => node.id))];
  const nodeIdSet = new Set(nodeIds);
  const incomingCount = new Map(nodeIds.map((nodeId) => [nodeId, 0]));
  const outgoing = new Map(nodeIds.map((nodeId) => [nodeId, [] as string[]]));

  for (const edge of edges) {
    if (!nodeIdSet.has(edge.source) || !nodeIdSet.has(edge.target)) continue;
    incomingCount.set(edge.target, (incomingCount.get(edge.target) ?? 0) + 1);
    outgoing.get(edge.source)?.push(edge.target);
  }

  const ready = nodeIds.filter((nodeId) => incomingCount.get(nodeId) === 0);
  const orderedNodeIds: string[] = [];

  while (ready.length > 0) {
    const nodeId = ready.shift()!;
    orderedNodeIds.push(nodeId);

    for (const targetId of outgoing.get(nodeId) ?? []) {
      const remaining = (incomingCount.get(targetId) ?? 0) - 1;
      incomingCount.set(targetId, remaining);
      if (remaining === 0) ready.push(targetId);
    }
  }

  return {
    orderedNodeIds,
    cycleNodeIds: nodeIds.filter((nodeId) => (incomingCount.get(nodeId) ?? 0) > 0),
  };
}
