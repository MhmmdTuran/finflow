import type { Instrument, MarketQuote } from "../types/market";

export interface BingXEnvelope<T> { code: number; msg: string; data: T | T[] }
export interface BingXPremium { symbol: string; markPrice: string; indexPrice: string; lastFundingRate: string; nextFundingTime: number; fundingIntervalHours: number; updateTime: number }
export interface BingXTicker { symbol: string; lastPrice: string; priceChangePercent: string; priceChange: string; openPrice: string; closeTime: number }

export function normalizeBingXQuotes(premium: BingXPremium[], tickers: BingXTicker[], instruments: Instrument[], receivedAt = Date.now()): MarketQuote[] {
  const bySymbol = new Map(tickers.map((item) => [item.symbol, item]));
  return premium.flatMap((item) => {
    const instrument = instruments.find((entry) => entry.symbol === item.symbol);
    const ticker = bySymbol.get(item.symbol);
    if (!instrument || !ticker) return [];
    const values = [item.markPrice, item.indexPrice, item.lastFundingRate, ticker.lastPrice, ticker.priceChangePercent].map(Number);
    if (!values.every(Number.isFinite)) return [];
    return [{ symbol: instrument.symbol, displayName: instrument.displayName, category: instrument.category,
      markPrice: values[0], indexPrice: values[1], lastFundingRate: values[2], lastPrice: values[3], priceChangePercent: values[4],
      nextFundingTime: Number(item.nextFundingTime), fundingIntervalHours: Number(item.fundingIntervalHours),
      providerUpdatedAt: Number(item.updateTime), receivedAt, source: "BingX" as const }];
  });
}
