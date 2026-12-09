import { availableInstruments } from "../instrumentCatalog";
import { normalizeBingXQuotes, type BingXEnvelope, type BingXPremium, type BingXTicker } from "../normalizers/normalizeBingX";
import type { MarketDataProvider, MarketQuote } from "../types/market";

async function get<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const response = await fetch(`/api/bingx/openApi/swap/v2/quote/${path}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`BingX returned HTTP ${response.status}.`);
  const body = await response.json() as BingXEnvelope<T>;
  if (body.code !== 0) throw new Error(body.msg || `BingX error ${body.code}.`);
  return Array.isArray(body.data) ? body.data : [body.data];
}

export const bingXMarketDataProvider: MarketDataProvider = {
  async fetchQuotes(symbols, signal): Promise<MarketQuote[]> {
    const wanted = availableInstruments.filter((item) => symbols.includes(item.symbol));
    const [premium, ticker] = await Promise.all([get<BingXPremium>("premiumIndex", signal), get<BingXTicker>("ticker", signal)]);
    return normalizeBingXQuotes(premium, ticker, wanted);
  },
};
