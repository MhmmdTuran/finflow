import type { WorkflowNodeExecutor } from "../types/executor.ts";

export const executePriceAlertTrigger: WorkflowNodeExecutor<"priceAlertTrigger"> = async (
  node,
  _input,
  context,
) => {
  const quote = await context.marketData.getMarketPrice(node.configuration.symbol);
  const { comparator, threshold } = node.configuration;
  const triggered = comparator === "above" ? quote.markPrice > threshold : quote.markPrice < threshold;

  return {
    triggerType: "priceAlert",
    symbol: quote.symbol,
    price: quote.markPrice,
    value: quote.markPrice,
    comparator,
    threshold,
    triggered,
    source: quote.source,
    isDemo: quote.isDemo,
    simulated: context.mode === "test",
  };
};
