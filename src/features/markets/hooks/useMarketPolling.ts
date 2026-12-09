import { useEffect } from "react";
import { useMarketStore } from "../../../stores/market.store";

export function useMarketPolling() {
  const refresh = useMarketStore((state) => state.refresh);
  useEffect(() => {
    const controller = new AbortController();
    const initial = window.setTimeout(() => void refresh(controller.signal), 0);
    const timer = window.setInterval(() => void refresh(controller.signal), 15_000);
    return () => { controller.abort(); window.clearTimeout(initial); window.clearInterval(timer); };
  }, [refresh]);
}
