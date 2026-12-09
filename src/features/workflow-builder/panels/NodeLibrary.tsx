import { useMemo, useState, type DragEvent } from "react";
import { Plus, Search } from "lucide-react";
import {
  workflowNodeCategories,
  workflowNodeDefinitions,
} from "../nodes/nodeRegistry";
import type { WorkflowNodeKind } from "../types/workflow";

export const workflowNodeDragType = "application/x-finflow-workflow-node";

interface NodeLibraryProps {
  onAddNode: (kind: WorkflowNodeKind) => void;
}

export function NodeLibrary({ onAddNode }: NodeLibraryProps) {
  const [query, setQuery] = useState("");
  const filteredNodes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return workflowNodeDefinitions.filter((node) => {
      if (!normalizedQuery) return true;
      return [node.title, node.category, node.description]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [query]);

  const handleDragStart = (event: DragEvent<HTMLButtonElement>, kind: WorkflowNodeKind) => {
    event.dataTransfer.setData(workflowNodeDragType, kind);
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <aside
      aria-label="Node library"
      className="flex min-h-0 flex-col border-b border-border bg-surface xl:border-b-0 xl:border-r"
    >
      <div className="border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Node library</h2>
            <p className="mt-1 text-[11px] text-muted">Drag onto canvas or click to add</p>
          </div>
          <span className="rounded-md bg-surface-raised px-2 py-1 text-[10px] font-medium tabular-nums text-muted">
            {filteredNodes.length} nodes
          </span>
        </div>
        <label className="relative mt-4 block">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            aria-label="Search nodes"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search nodes..."
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3">
        {workflowNodeCategories.map((category) => {
          const nodes = filteredNodes.filter((node) => node.category === category);
          if (nodes.length === 0) return null;

          return (
            <section key={category} aria-label={category}>
              <h3 className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {category}
              </h3>
              <div className="space-y-1.5">
                {nodes.map((node) => (
                  <button
                    key={node.kind}
                    type="button"
                    draggable
                    onDragStart={(event) => handleDragStart(event, node.kind)}
                    onClick={() => onAddNode(node.kind)}
                    className="group flex w-full items-center gap-3 rounded-lg border border-transparent p-2.5 text-left transition-colors hover:border-border hover:bg-surface-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    aria-label={`Add ${node.title} to canvas`}
                    title="Drag to canvas, or click to add"
                  >
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${node.accent} 14%, var(--surface))`,
                      }}
                    >
                      <node.icon
                        aria-hidden="true"
                        className="size-[17px]"
                        style={{ color: node.accent }}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-foreground">
                        {node.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-muted">
                        {node.description}
                      </span>
                    </span>
                    <Plus
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    />
                  </button>
                ))}
              </div>
            </section>
          );
        })}

        {filteredNodes.length === 0 && (
          <p className="rounded-lg border border-dashed border-border px-3 py-5 text-center text-xs text-muted">
            No nodes match “{query}”.
          </p>
        )}
      </div>
    </aside>
  );
}
