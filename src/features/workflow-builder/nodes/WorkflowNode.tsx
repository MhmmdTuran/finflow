import type { CSSProperties } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { getWorkflowNodeDefinition } from "./nodeRegistry";
import type { WorkflowFlowNode } from "./workflowFlowTypes";

export function WorkflowNode({ data, selected }: NodeProps<WorkflowFlowNode>) {
  const definition = getWorkflowNodeDefinition(data.kind);

  return (
    <article
      className="relative w-[252px] rounded-xl border bg-surface px-3.5 py-3 text-foreground transition-[border-color,box-shadow] duration-150"
      style={
        {
          "--node-accent": definition.accent,
          borderColor: selected ? "var(--node-accent)" : "var(--border)",
          boxShadow: selected
            ? "0 0 0 1px var(--node-accent), 0 10px 24px rgb(0 0 0 / 0.18)"
            : "0 8px 22px rgb(0 0 0 / 0.14)",
        } as CSSProperties
      }
    >
      {definition.acceptsInput && (
        <Handle
          id="input"
          type="target"
          position={Position.Top}
          className="!size-3 !border-[3px] !border-surface !bg-[var(--node-accent)]"
        />
      )}

      <div className="flex items-center gap-3">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: "color-mix(in srgb, var(--node-accent) 14%, var(--surface))" }}
        >
          <definition.icon
            aria-hidden="true"
            className="size-[18px]"
            style={{ color: "var(--node-accent)" }}
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-5 text-foreground">
            {data.name}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted">{data.description}</p>
        </div>
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: "var(--node-accent)" }}
          aria-hidden="true"
        />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
        <span
          className="rounded-md px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.1em]"
          style={{
            color: "var(--node-accent)",
            backgroundColor: "color-mix(in srgb, var(--node-accent) 12%, var(--surface))",
          }}
        >
          {definition.category}
        </span>
        {data.kind === "compareValues" ? (
          <div className="flex w-[94px] justify-between text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            <span>True</span>
            <span>False</span>
          </div>
        ) : (
          <span className="text-[10px] text-muted-foreground">
            {definition.outputs[0]?.label ?? "End"}
          </span>
        )}
      </div>

      {definition.outputs.map((output, index) => (
        <Handle
          key={output.id}
          id={output.id}
          type="source"
          position={Position.Bottom}
          className="!size-3 !border-[3px] !border-surface !bg-[var(--node-accent)]"
          style={definition.outputs.length > 1 ? { left: index === 0 ? "35%" : "65%" } : undefined}
        />
      ))}
    </article>
  );
}

export const workflowNodeTypes = {
  workflowNode: WorkflowNode,
};
