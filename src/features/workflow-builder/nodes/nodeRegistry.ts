import {
  Bell,
  Calculator,
  Clock3,
  GitCompareArrows,
  Hand,
  Radio,
  TrendingUp,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type {
  WorkflowNodeCategory,
  WorkflowNodeData,
  WorkflowNodeKind,
} from "../types/workflow";
import { workflowNodePorts } from "../../../core/workflow-engine/types/nodePorts.ts";

export interface WorkflowNodeDefinition {
  kind: WorkflowNodeKind;
  category: WorkflowNodeCategory;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: string;
  acceptsInput: boolean;
  outputs: { id: string; label: string }[];
}

export const workflowNodeCategories: WorkflowNodeCategory[] = [
  "Triggers",
  "Market Data",
  "Calculations",
  "Conditions",
  "Outputs",
];

const outputLabels: Record<WorkflowNodeKind, Record<string, string>> = {
  manualTrigger: { output: "Trigger" },
  scheduleTrigger: { output: "Trigger" },
  priceAlertTrigger: { output: "Trigger" },
  getMarketPrice: { output: "Price" },
  getFundingRate: { output: "Rate" },
  mathematicalOperation: { output: "Result" },
  compareValues: { true: "True", false: "False" },
  sendNotification: {},
};

function portsFor(kind: WorkflowNodeKind) {
  const ports = workflowNodePorts[kind];
  return {
    acceptsInput: ports.input !== null,
    outputs: ports.outputs.map((id) => ({ id, label: outputLabels[kind][id] ?? id })),
  };
}

export const workflowNodeDefinitions: WorkflowNodeDefinition[] = [
  {
    kind: "manualTrigger",
    category: "Triggers",
    title: "Manual Trigger",
    description: "Start this workflow manually.",
    icon: Hand,
    accent: "var(--primary)",
    ...portsFor("manualTrigger"),
  },
  {
    kind: "scheduleTrigger",
    category: "Triggers",
    title: "Schedule Trigger",
    description: "Start on a recurring interval.",
    icon: Clock3,
    accent: "var(--primary)",
    ...portsFor("scheduleTrigger"),
  },
  {
    kind: "priceAlertTrigger",
    category: "Triggers",
    title: "Price Alert Trigger",
    description: "Start when a price threshold is crossed.",
    icon: TrendingUp,
    accent: "var(--primary)",
    ...portsFor("priceAlertTrigger"),
  },
  {
    kind: "getMarketPrice",
    category: "Market Data",
    title: "Get Market Price",
    description: "Request a market price from a configured source.",
    icon: Radio,
    accent: "#8b5cf6",
    ...portsFor("getMarketPrice"),
  },
  {
    kind: "getFundingRate",
    category: "Market Data",
    title: "Get Funding Rate",
    description: "Request the funding rate for a contract.",
    icon: Waves,
    accent: "#8b5cf6",
    ...portsFor("getFundingRate"),
  },
  {
    kind: "mathematicalOperation",
    category: "Calculations",
    title: "Mathematical Operation",
    description: "Combine two values with an arithmetic operation.",
    icon: Calculator,
    accent: "#14b8a6",
    ...portsFor("mathematicalOperation"),
  },
  {
    kind: "compareValues",
    category: "Conditions",
    title: "Compare Values",
    description: "Compare values and branch on the result.",
    icon: GitCompareArrows,
    accent: "var(--warning)",
    ...portsFor("compareValues"),
  },
  {
    kind: "sendNotification",
    category: "Outputs",
    title: "Send Notification",
    description: "Prepare an in-app notification action.",
    icon: Bell,
    accent: "var(--success)",
    ...portsFor("sendNotification"),
  },
];

export function getWorkflowNodeDefinition(kind: WorkflowNodeKind) {
  return workflowNodeDefinitions.find((definition) => definition.kind === kind)!;
}

export function isWorkflowNodeKind(value: string): value is WorkflowNodeKind {
  return workflowNodeDefinitions.some((definition) => definition.kind === value);
}

export function createDefaultNodeData(kind: WorkflowNodeKind): WorkflowNodeData {
  switch (kind) {
    case "manualTrigger":
      return {
        kind,
        name: "Manual Trigger",
        description: "Start this workflow manually.",
        configuration: { triggerMode: "manual" },
      };
    case "scheduleTrigger":
      return {
        kind,
        name: "Schedule Trigger",
        description: "Start on a recurring interval.",
        configuration: { intervalMinutes: 5, timeZone: "Local time" },
      };
    case "priceAlertTrigger":
      return {
        kind,
        name: "Price Alert Trigger",
        description: "Start when a price threshold is crossed.",
        configuration: { symbol: "BTC-USDT", comparator: "above", threshold: 100000 },
      };
    case "getMarketPrice":
      return {
        kind,
        name: "Get Market Price",
        description: "Request a market price from a configured source.",
        configuration: { symbol: "BTC-USDT" },
      };
    case "getFundingRate":
      return {
        kind,
        name: "Get Funding Rate",
        description: "Request the funding rate for a contract.",
        configuration: { symbol: "BTC-USDT" },
      };
    case "mathematicalOperation":
      return {
        kind,
        name: "Mathematical Operation",
        description: "Combine two values with an arithmetic operation.",
        configuration: { leftOperand: "price", operator: "multiply", rightOperand: "1.05" },
      };
    case "compareValues":
      return {
        kind,
        name: "Compare Values",
        description: "Compare values and branch on the result.",
        configuration: {
          leftOperand: "price",
          operator: "greaterThan",
          rightOperand: "100000",
        },
      };
    case "sendNotification":
      return {
        kind,
        name: "Send Notification",
        description: "Prepare an in-app notification action.",
        configuration: {
          title: "Price alert",
          message: "BTC-USDT crossed your configured threshold.",
        },
      };
  }
}
