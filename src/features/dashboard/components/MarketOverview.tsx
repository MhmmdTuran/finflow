import { useState } from "react";
import { Link } from "react-router";
import { instrumentCatalog } from "../../../core/market-data/instrumentCatalog";
import type { MarketCategory } from "../../../core/market-data/types/market";
import { useMarketPolling } from "../../markets/hooks/useMarketPolling";
import { useMarketStore } from "../../../stores/market.store";

const categories: MarketCategory[] = ["Crypto", "Stocks", "Commodities"];
const price = (value?: number) => value == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: value < 10 ? 4 : 2 }).format(value);

export function MarketOverview() {
  useMarketPolling();
  const [selected, setSelected] = useState<MarketCategory>("Crypto");
  const { quotes, error, loading, lastSuccessAt } = useMarketStore((state) => state);
  const items = instrumentCatalog.filter((item) => item.category === selected);
  const stale = lastSuccessAt != null && Date.now() - lastSuccessAt > 60_000;
  return <section className="h-full rounded-xl border border-border bg-surface p-4 sm:p-5">
    <div className="flex items-start justify-between"><div><h2 className="text-sm font-semibold text-foreground">Market overview</h2><p className="mt-1 text-xs text-muted">BingX · {stale ? "Stale data" : "Live market data"}</p></div><Link to="/markets" className="text-xs text-primary">Watchlist</Link></div>
    <div className="mt-4 flex gap-2 border-b border-border" role="tablist">{categories.map((category) => <button key={category} role="tab" aria-selected={selected === category} onClick={() => setSelected(category)} className="border-b-2 border-primary px-2 py-2 text-xs text-foreground">{category}</button>)}</div>
    {loading && <p className="py-5 text-xs text-muted">Loading live BingX data…</p>}{error && <p className="py-3 text-xs text-danger">Market data unavailable: {error}</p>}{stale && <p className="py-2 text-xs text-warning">Showing last successful values; they may be out of date.</p>}
    <div className="divide-y divide-border">{items.map((item) => { const quote = quotes[item.symbol]; return <div key={item.symbol} className="flex justify-between gap-2 py-3"><div><p className="text-xs font-semibold text-foreground">{item.displayName}</p><p className="text-[10px] text-muted">Mark price · {quote ? new Date(quote.receivedAt).toLocaleTimeString() : "Waiting for data"}</p></div><div className="text-right"><p className="font-mono text-xs tabular-nums text-foreground">{price(quote?.markPrice)}</p><p className={`font-mono text-[11px] tabular-nums ${(quote?.priceChangePercent ?? 0) >= 0 ? "text-success" : "text-danger"}`}>{quote ? `${quote.priceChangePercent > 0 ? "+" : ""}${quote.priceChangePercent}%` : "—"}</p></div></div>; })}</div>
    <p className="mt-2 border-t border-border pt-2 text-[10px] text-muted">{lastSuccessAt ? `Updated ${new Date(lastSuccessAt).toLocaleTimeString()} · Source: BingX` : "Live feed not yet available. No demo values shown."}</p>
  </section>;
}
