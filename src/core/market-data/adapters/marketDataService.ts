import { bingXMarketDataProvider } from "../providers/BingXMarketDataProvider";
import type { MarketDataProvider } from "../types/market";

export function createMarketDataService(provider: MarketDataProvider = bingXMarketDataProvider) {
  return { fetchQuotes: provider.fetchQuotes.bind(provider) };
}

export const marketDataService = createMarketDataService();
