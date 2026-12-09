import { create } from "zustand";
import { availableInstruments } from "../core/market-data/instrumentCatalog";
import { marketDataService } from "../core/market-data/adapters/marketDataService";
import type { MarketQuote } from "../core/market-data/types/market";

interface MarketState { watchlist: string[]; quotes: Record<string, MarketQuote>; loading: boolean; error: string | null; lastSuccessAt: number | null; addSymbol: (symbol: string) => void; removeSymbol: (symbol: string) => void; refresh: (signal?: AbortSignal) => Promise<void> }
let pending: Promise<void> | null = null;
export const useMarketStore = create<MarketState>((set, get) => ({
  watchlist: ["BTC-USDT", "NCSKNVDA2USD-USDT", "NCSKSPY2USD-USDT", "NCCOGOLD2USD-USDT", "NCCOXAG2USD-USDT", "NCCO1OILWTI2USD-USDT"],
  quotes: {}, loading: false, error: null, lastSuccessAt: null,
  addSymbol: (symbol) => { if (availableInstruments.some((item) => item.symbol === symbol)) set((state) => ({ watchlist: state.watchlist.includes(symbol) ? state.watchlist : [...state.watchlist, symbol] })); },
  removeSymbol: (symbol) => set((state) => ({ watchlist: state.watchlist.filter((item) => item !== symbol) })),
  refresh: async (signal) => {
    if (pending) return pending;
    const symbols = [...new Set([...get().watchlist, ...availableInstruments.map((item) => item.symbol)])];
    set({ loading: Object.keys(get().quotes).length === 0, error: null });
    pending = marketDataService.fetchQuotes(symbols, signal).then((quotes) => {
      set((state) => ({ quotes: { ...state.quotes, ...Object.fromEntries(quotes.map((q) => [q.symbol, q])) }, loading: false, error: null, lastSuccessAt: Date.now() }));
    }).catch((error: unknown) => { if (!signal?.aborted) set({ loading: false, error: error instanceof Error ? error.message : "Market data is unavailable." }); }).finally(() => { pending = null; });
    return pending;
  },
}));
