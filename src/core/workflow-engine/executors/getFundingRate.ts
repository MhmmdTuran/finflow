import type { WorkflowNodeExecutor } from "../types/executor.ts";

export const executeGetFundingRate: WorkflowNodeExecutor<"getFundingRate"> = async (
  node,
  _input,
  context,
) => {
  const funding = await context.marketData.getFundingRate(node.configuration.symbol);
  return { ...funding, value: funding.fundingRate };
};
