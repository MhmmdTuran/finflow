import { useMemo, useState } from "react";
import { instrumentCatalog } from "../../../core/market-data/instrumentCatalog";
import { useMarketPolling } from "../hooks/useMarketPolling";
import { useMarketStore } from "../../../stores/market.store";

export function MarketsPage() {
  useMarketPolling();
  const [query, setQuery] = useState("");
  const { watchlist, quotes, error, loading, lastSuccessAt, addSymbol, removeSymbol } = useMarketStore((state) => state);
  const listed = useMemo(() => instrumentCatalog.filter((item) => watchlist.includes(item.symbol)), [watchlist]);
  const results = instrumentCatalog.filter((item) => !watchlist.includes(item.symbol) && `${item.displayName} ${item.symbol}`.toLowerCase().includes(query.toLowerCase()));
  const money = (n?: number) => n == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 10 ? 4 : 2 }).format(n);
  return <main className="mx-auto w-full max-w-[1440px] space-y-5"><header><h1 className="text-2xl font-semibold text-foreground">Watchlist</h1><p className="mt-1 text-sm text-muted">BingX USDT-M perpetual market data · updated {lastSuccessAt ? new Date(lastSuccessAt).toLocaleTimeString() : "—"}</p></header>
    <label className="block"><span className="sr-only">Search markets</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search symbol or display name" className="h-10 w-full max-w-lg rounded-lg border border-border bg-surface px-3 text-sm text-foreground" /></label>
    {results.length > 0 && query && <div className="flex flex-wrap gap-2">{results.map((item) => <button key={item.symbol} onClick={() => addSymbol(item.symbol)} className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground">+ {item.displayName}</button>)}</div>}
    {loading && <p className="text-sm text-muted">Loading live data…</p>}{error && <p role="alert" className="rounded-lg border border-danger/30 p-3 text-sm text-danger">BingX data unavailable: {error}. {lastSuccessAt ? "Showing last successful values; they may be stale." : "No live values are available."}</p>}
    <div className="overflow-x-auto rounded-xl border border-border bg-surface"><table className="w-full min-w-[720px] text-left"><thead className="text-[11px] uppercase text-muted"><tr>{["Market","Mark price","Index price","24h","Funding rate","Next funding",""].map((x) => <th key={x} className="px-4 py-3">{x}</th>)}</tr></thead><tbody>{listed.map((item) => { const q=quotes[item.symbol]; return <tr key={item.symbol} className="border-t border-border"><td className="px-4 py-3"><div className="text-sm font-medium text-foreground">{item.displayName}</div><div className="text-[10px] text-muted">{item.category} · BingX symbol {item.symbol}</div></td><td className="px-4 py-3 font-mono text-sm tabular-nums">{money(q?.markPrice)}</td><td className="px-4 py-3 font-mono text-sm tabular-nums">{money(q?.indexPrice)}</td><td className={`px-4 py-3 font-mono text-sm tabular-nums ${(q?.priceChangePercent??0)>=0?"text-success":"text-danger"}`}>{q?`${q.priceChangePercent}%`:"—"}</td><td className="px-4 py-3 font-mono text-sm tabular-nums">{q?`${(q.lastFundingRate*100).toFixed(4)}% · ${q.fundingIntervalHours}h`:"—"}</td><td className="px-4 py-3 text-xs tabular-nums">{q?new Date(q.nextFundingTime).toLocaleString():"—"}</td><td className="px-4 py-3"><button onClick={()=>removeSymbol(item.symbol)} className="text-xs text-danger">Remove</button></td></tr>; })}</tbody></table></div>
  </main>;
}
