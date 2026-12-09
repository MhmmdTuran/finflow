import { availableInstruments } from "../../market-data/instrumentCatalog";
import { marketDataService } from "../../market-data/adapters/marketDataService";
import { NodeExecutionFault, type MarketDataAdapter } from "../types/executor.ts";

const MARKET_DATA_REQUEST_TIMEOUT_MS = 15_000;

function getInstrument(symbol: string) {
  const instrument = availableInstruments.find((item) => item.symbol === symbol);
  if (!instrument) throw new NodeExecutionFault("UNSUPPORTED_SYMBOL", `“${symbol}” is not an active, API-open catalog symbol.`);
  return instrument;
}

async function getQuote(symbol: string) {
  getInstrument(symbol);
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), MARKET_DATA_REQUEST_TIMEOUT_MS);
  try {
    const quotes = await marketDataService.fetchQuotes([symbol], controller.signal);
    const quote = quotes.find((item) => item.symbol === symbol);
    if (!quote) throw new NodeExecutionFault("MARKET_DATA_MISSING", `BingX did not return market data for “${symbol}”.`);
    return quote;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new NodeExecutionFault("MARKET_DATA_TIMEOUT", `BingX did not respond for “${symbol}” within 15 seconds.`);
    }
    throw error;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

export const marketDataServiceAdapter: MarketDataAdapter = {
  async getMarketPrice(symbol) {
    const quote = await getQuote(symbol);
    return { symbol: quote.symbol, markPrice: quote.markPrice, price: quote.markPrice, indexPrice: quote.indexPrice, lastPrice: quote.lastPrice, source: quote.source, isDemo: false, retrievedAt: new Date(quote.receivedAt).toISOString() };
  },
  async getFundingRate(symbol) {
    const quote = await getQuote(symbol);
    return { symbol: quote.symbol, fundingRate: quote.lastFundingRate, fundingIntervalHours: quote.fundingIntervalHours, nextFundingTime: quote.nextFundingTime, source: quote.source, isDemo: false, retrievedAt: new Date(quote.receivedAt).toISOString() };
  },
};
