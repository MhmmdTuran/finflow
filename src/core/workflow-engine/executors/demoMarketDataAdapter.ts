import type { MarketDataAdapter } from "../types/executor.ts";

/** Deterministic test data. It is never a live market feed. */
export const demoMarketDataAdapter: MarketDataAdapter = {
  getMarketPrice(symbol) {
    return {
      symbol,
      markPrice: 123.45,
      indexPrice: 123.40,
      lastPrice: 123.46,
      price: 123.45,
      source: "FINFLOW DEMO",
      isDemo: true,
      retrievedAt: new Date().toISOString(),
    };
  },
  getFundingRate(symbol) {
    return {
      symbol,
      fundingRate: 0.0001,
      fundingIntervalHours: 8,
      nextFundingTime: Date.now() + 8 * 60 * 60 * 1000,
      source: "FINFLOW DEMO",
      isDemo: true,
      retrievedAt: new Date().toISOString(),
    };
  },
};
