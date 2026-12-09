import { CircleCheck, Trash2 } from "lucide-react";
import { getWorkflowNodeDefinition } from "../nodes/nodeRegistry";
import { validateWorkflowNode } from "../nodes/validateWorkflowNode";
import type { WorkflowFlowNode } from "../nodes/workflowFlowTypes";

interface NodeConfigurationPanelProps {
  node: WorkflowFlowNode | null;
  onRenameNode: (nodeId: string, name: string) => void;
  onUpdateDescription: (nodeId: string, description: string) => void;
  onUpdateConfig: (nodeId: string, field: string, value: string | number) => void;
  onDeleteNode: (nodeId: string) => void;
}

const inputClassName =
  "mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary";

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  max,
  step,
  hint,
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "number";
  min?: number;
  max?: number;
  step?: number | "any";
  hint?: string;
}) {
  return (
    <label className="block text-xs font-medium text-muted">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        className={inputClassName}
      />
      {hint && (
        <span className="mt-1.5 block text-[10px] leading-4 text-muted-foreground">
          {hint}
        </span>
      )}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="block text-xs font-medium text-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClassName}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block text-xs font-medium text-muted">
      {label}
      <textarea
        value={value}
        rows={rows}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm leading-5 text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
      />
    </label>
  );
}

function NodeConfigFields({
  node,
  onUpdateConfig,
}: {
  node: WorkflowFlowNode;
  onUpdateConfig: NodeConfigurationPanelProps["onUpdateConfig"];
}) {
  const update = (field: string, value: string | number) =>
    onUpdateConfig(node.id, field, value);

  switch (node.data.kind) {
    case "manualTrigger":
      return (
        <div className="rounded-lg border border-border bg-surface-raised p-3 text-xs leading-5 text-muted">
          This node starts the workflow when you press Test. Test runs are manual in this phase.
        </div>
      );
    case "scheduleTrigger":
      return (
        <>
          <TextField
            label="Run every (minutes)"
            type="number"
            min={1}
            max={1440}
            step={1}
            value={node.data.configuration.intervalMinutes}
            onChange={(value) => update("intervalMinutes", Number(value))}
            hint="Minute intervals such as 1, 5, 15, or 60 are supported. Active schedules resume when FINFLOW reopens and run only while it is open."
          />
          <TextField
            label="Time zone"
            value={node.data.configuration.timeZone}
            onChange={(value) => update("timeZone", value)}
            placeholder="Local time"
          />
        </>
      );
    case "priceAlertTrigger":
      return (
        <>
          <TextField
            label="Market symbol"
            value={node.data.configuration.symbol}
            onChange={(value) => update("symbol", value)}
            placeholder="BTC-USDT"
          />
          <SelectField
            label="Condition"
            value={node.data.configuration.comparator}
            onChange={(value) => update("comparator", value)}
            options={[
              { value: "above", label: "Price rises above" },
              { value: "below", label: "Price falls below" },
            ]}
          />
          <TextField
            label="Threshold"
            type="number"
            min={0}
            step="any"
            value={node.data.configuration.threshold}
            onChange={(value) => update("threshold", Number(value))}
          />
          <p className="rounded-lg border border-warning/25 bg-warning/5 p-3 text-xs leading-5 text-warning">
            Test runs simulate this trigger with DEMO market data. Activation needs a real market-data provider and is currently unavailable.
          </p>
        </>
      );
    case "getMarketPrice":
    case "getFundingRate":
      return (
        <>
          <TextField
            label="Contract / market symbol"
            value={node.data.configuration.symbol}
            onChange={(value) => update("symbol", value)}
            placeholder="BTC-USDT"
            hint="Use the exchange symbol from the active instrument catalog, for example BTC-USDT."
          />
          {node.data.kind === "getFundingRate" && (
            <p className="rounded-lg border border-border bg-surface-raised p-3 text-xs leading-5 text-muted">
              Test runs use the live BingX funding rate, interval, and next funding time.
            </p>
          )}
        </>
      );
    case "mathematicalOperation":
      return (
        <>
          <TextField
            label="Left operand"
            value={node.data.configuration.leftOperand}
            onChange={(value) => update("leftOperand", value)}
            placeholder="price"
            hint="Enter a number or a field from a connected node output, such as markPrice or value."
          />
          <SelectField
            label="Operation"
            value={node.data.configuration.operator}
            onChange={(value) => update("operator", value)}
            options={[
              { value: "add", label: "Add (+)" },
              { value: "subtract", label: "Subtract (−)" },
              { value: "multiply", label: "Multiply (×)" },
              { value: "divide", label: "Divide (÷)" },
            ]}
          />
          <TextField
            label="Right operand"
            value={node.data.configuration.rightOperand}
            onChange={(value) => update("rightOperand", value)}
            placeholder="1.05"
            hint="Enter a number or a field from a connected node output."
          />
        </>
      );
    case "compareValues":
      return (
        <>
          <TextField
            label="Left value"
            value={node.data.configuration.leftOperand}
            onChange={(value) => update("leftOperand", value)}
            placeholder="markPrice"
            hint="Enter a number or a field from a connected node output, such as markPrice or value."
          />
          <SelectField
            label="Comparison"
            value={node.data.configuration.operator}
            onChange={(value) => update("operator", value)}
            options={[
              { value: "greaterThan", label: "Greater than (>)" },
              { value: "greaterThanOrEqual", label: "Greater than or equal (≥)" },
              { value: "lessThan", label: "Less than (<)" },
              { value: "lessThanOrEqual", label: "Less than or equal (≤)" },
              { value: "equal", label: "Equal (=)" },
            ]}
          />
          <TextField
            label="Right value"
            value={node.data.configuration.rightOperand}
            onChange={(value) => update("rightOperand", value)}
            placeholder="100000"
            hint="Enter a number or a field from a connected node output."
          />
        </>
      );
    case "sendNotification":
      return (
        <>
          <TextField
            label="Notification title"
            value={node.data.configuration.title}
            onChange={(value) => update("title", value)}
            placeholder="Price alert"
          />
          <TextAreaField
            label="Message"
            value={node.data.configuration.message}
            onChange={(value) => update("message", value)}
          />
          <p className="rounded-lg border border-border bg-surface-raised p-3 text-xs leading-5 text-muted">
            This node creates an in-app notification when its input branch runs.
          </p>
        </>
      );
  }
}

export function NodeConfigurationPanel({
  node,
  onRenameNode,
  onUpdateDescription,
  onUpdateConfig,
  onDeleteNode,
}: NodeConfigurationPanelProps) {
  if (!node) {
    return (
      <aside
        aria-label="Node configuration"
        className="flex min-h-[360px] flex-col border-t border-border bg-surface xl:min-h-0 xl:border-l xl:border-t-0"
      >
        <div className="border-b border-border px-4 py-4">
          <h2 className="text-sm font-semibold text-foreground">Configuration</h2>
          <p className="mt-1 text-[11px] text-muted">Node settings</p>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-surface-raised text-muted">
            <CircleCheck aria-hidden="true" className="size-5" />
          </span>
          <h3 className="text-sm font-medium text-foreground">Select a node</h3>
          <p className="mt-1.5 max-w-[220px] text-xs leading-5 text-muted">
            Choose a node on the canvas to edit its name, description, and settings.
          </p>
        </div>
      </aside>
    );
  }

  const definition = getWorkflowNodeDefinition(node.data.kind);
  const errors = validateWorkflowNode(node.data);

  return (
    <aside
      aria-label="Node configuration"
      className="flex min-h-0 flex-col border-t border-border bg-surface xl:border-l xl:border-t-0"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Selected node
          </p>
          <h2 className="mt-1 truncate text-sm font-semibold text-foreground">{node.data.name}</h2>
          <span
            className="mt-2 inline-flex rounded-md px-2 py-1 text-[9px] font-semibold uppercase tracking-wide"
            style={{
              color: definition.accent,
              backgroundColor: `color-mix(in srgb, ${definition.accent} 12%, var(--surface))`,
            }}
          >
            {definition.category}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onDeleteNode(node.id)}
          aria-label={`Delete ${node.data.name}`}
          title="Delete node"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger"
        >
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <div className="space-y-4">
          <TextField
            label="Node name"
            value={node.data.name}
            onChange={(value) => onRenameNode(node.id, value)}
            placeholder={definition.title}
          />
          <TextAreaField
            label="Description"
            value={node.data.description}
            onChange={(value) => onUpdateDescription(node.id, value)}
            rows={2}
          />
        </div>

        <div className="border-t border-border pt-4">
          <h3 className="mb-4 text-xs font-semibold text-foreground">Node settings</h3>
          <div className="space-y-4">
            <NodeConfigFields node={node} onUpdateConfig={onUpdateConfig} />
          </div>
        </div>

        <section
          aria-live="polite"
          className={[
            "rounded-lg border p-3",
            errors.length
              ? "border-warning/30 bg-warning/5"
              : "border-success/20 bg-success/5",
          ].join(" ")}
        >
          <p
            className={[
              "text-xs font-semibold",
              errors.length ? "text-warning" : "text-success",
            ].join(" ")}
          >
            {errors.length ? "Needs attention" : "Configuration looks valid"}
          </p>
          {errors.length > 0 && (
            <ul className="mt-2 list-inside list-disc space-y-1 text-[11px] leading-4 text-muted">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
}
