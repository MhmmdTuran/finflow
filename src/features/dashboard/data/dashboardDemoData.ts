export type MarketCategory = "Crypto" | "Stocks" | "Forex" | "Commodities";

export interface DemoMarketAsset {
  symbol: string;
  name: string;
  price: string;
  change: string;
  positive: boolean;
}

export const demoMarketAssets: Record<MarketCategory, DemoMarketAsset[]> = {
  Crypto: [
    { symbol: "BTC/USDT", name: "Bitcoin", price: "$67,420.50", change: "+2.40%", positive: true },
    { symbol: "ETH/USDT", name: "Ethereum", price: "$3,482.16", change: "+1.18%", positive: true },
    { symbol: "SOL/USDT", name: "Solana", price: "$148.72", change: "-0.64%", positive: false },
  ],
  Stocks: [
    { symbol: "NVDA", name: "NVIDIA", price: "$124.82", change: "+1.76%", positive: true },
    { symbol: "AAPL", name: "Apple", price: "$213.07", change: "+0.42%", positive: true },
    { symbol: "SPY", name: "S&P 500 ETF", price: "$552.31", change: "-0.21%", positive: false },
  ],
  Forex: [
    { symbol: "EUR/USD", name: "Euro / US Dollar", price: "1.0842", change: "+0.16%", positive: true },
    { symbol: "GBP/USD", name: "British Pound / US Dollar", price: "1.2718", change: "-0.08%", positive: false },
    { symbol: "USD/JPY", name: "US Dollar / Japanese Yen", price: "157.62", change: "+0.31%", positive: true },
  ],
  Commodities: [
    { symbol: "XAU/USD", name: "Gold", price: "$2,326.40", change: "+0.72%", positive: true },
    { symbol: "WTI", name: "Crude Oil", price: "$78.14", change: "-0.35%", positive: false },
    { symbol: "XAG/USD", name: "Silver", price: "$29.52", change: "+0.24%", positive: true },
  ],
};

export const demoMarketSeries: Record<MarketCategory, number[]> = {
  Crypto: [32, 27, 30, 18, 23, 15, 21, 11, 15, 7, 12, 4],
  Stocks: [27, 31, 23, 28, 18, 22, 14, 18, 11, 15, 8, 10],
  Forex: [19, 22, 18, 25, 20, 23, 17, 20, 15, 18, 13, 16],
  Commodities: [30, 25, 28, 18, 21, 13, 17, 10, 15, 8, 13, 6],
};
