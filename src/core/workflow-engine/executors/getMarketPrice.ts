import type { WorkflowNodeExecutor } from "../types/executor.ts";

export const executeGetMarketPrice: WorkflowNodeExecutor<"getMarketPrice"> = async (
  node,
  _input,
  context,
) => {
  const quote = await context.marketData.getMarketPrice(node.configuration.symbol);
  return { ...quote, price: quote.markPrice, value: quote.markPrice };
};
