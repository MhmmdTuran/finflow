export type MarketCategory = "Crypto" | "Stocks" | "Commodities" | "Other";

export interface Instrument {
  symbol: string;
  displayName: string;
  contractId: string;
  category: MarketCategory;
  status: number;
  apiStateOpen: boolean;
}

export interface MarketQuote {
  symbol: string;
  displayName: string;
  category: MarketCategory;
  markPrice: number;
  indexPrice: number;
  lastPrice: number;
  priceChangePercent: number;
  lastFundingRate: number;
  nextFundingTime: number;
  fundingIntervalHours: number;
  providerUpdatedAt: number;
  receivedAt: number;
  source: "BingX";
}

export interface MarketDataProvider {
  fetchQuotes(symbols: string[], signal?: AbortSignal): Promise<MarketQuote[]>;
}
