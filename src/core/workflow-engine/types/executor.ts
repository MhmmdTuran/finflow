import type {
  NodeExecutionInput,
  WorkflowExecutionMode,
} from "./execution.ts";
import type {
  WorkflowDefinitionNode,
  WorkflowNodeKind,
  WorkflowNodeOutput,
} from "./workflow.ts";

export interface MarketPriceData {
  symbol: string;
  markPrice: number;
  price: number;
  indexPrice: number;
  lastPrice: number;
  source: string;
  isDemo: boolean;
  retrievedAt: string;
}

export interface FundingRateData {
  symbol: string;
  fundingRate: number;
  fundingIntervalHours: number;
  nextFundingTime: number;
  source: string;
  isDemo: boolean;
  retrievedAt: string;
}

export interface MarketDataAdapter {
  getMarketPrice(symbol: string): Promise<MarketPriceData> | MarketPriceData;
  getFundingRate(symbol: string): Promise<FundingRateData> | FundingRateData;
}

export interface WorkflowEngineDependencies {
  marketData: MarketDataAdapter;
  now?: () => Date;
  createId?: () => string;
  onNodeResult?: (result: import("./execution.ts").NodeExecutionResult) => void;
}

export class NodeExecutionFault extends Error {
  public readonly code: string;
  public readonly details?: string;

  constructor(
    code: string,
    message: string,
    details?: string,
  ) {
    super(message);
    this.name = "NodeExecutionFault";
    this.code = code;
    this.details = details;
  }
}

export interface NodeExecutionContext {
  workflowId: string;
  executionId: string;
  mode: WorkflowExecutionMode;
  marketData: MarketDataAdapter;
  now: () => Date;
}

export type WorkflowNodeOfKind<Kind extends WorkflowNodeKind> = Extract<
  WorkflowDefinitionNode,
  { type: Kind }
>;

export type WorkflowNodeExecutor<Kind extends WorkflowNodeKind> = (
  node: WorkflowNodeOfKind<Kind>,
  input: NodeExecutionInput,
  context: NodeExecutionContext,
) => Promise<WorkflowNodeOutput> | WorkflowNodeOutput;

export type WorkflowExecutorRegistry = {
  [Kind in WorkflowNodeKind]: WorkflowNodeExecutor<Kind>;
};
