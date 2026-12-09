const BINGX_ORIGIN = "https://open-api.bingx.com";
const API_PREFIX = "/api/bingx";
const ALLOWED_ENDPOINTS = new Set([
  "/openApi/swap/v2/quote/premiumIndex",
  "/openApi/swap/v2/quote/ticker",
]);
const ALLOWED_QUERY_PARAMETERS = new Set(["symbol"]);
const UPSTREAM_TIMEOUT_MS = 8_000;

type Fetcher = typeof fetch;

interface NetlifyEvent {
  httpMethod: string;
  path: string;
  rawUrl?: string;
  rawQuery?: string;
  headers: Record<string, string | undefined>;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

function jsonResponse(status: number, message: string, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...Object.fromEntries(new Headers(headers)),
    },
  });
}

function getUpstreamPath(requestUrl: URL): string | null {
  if (!requestUrl.pathname.startsWith(`${API_PREFIX}/`)) return null;
  const upstreamPath = requestUrl.pathname.slice(API_PREFIX.length);
  return ALLOWED_ENDPOINTS.has(upstreamPath) ? upstreamPath : null;
}

function hasValidQuery(url: URL): boolean {
  for (const [key, value] of url.searchParams) {
    if (!ALLOWED_QUERY_PARAMETERS.has(key)) return false;
    if (key === "symbol" && (!/^[A-Z0-9()_-]{1,40}$/.test(value) || url.searchParams.getAll(key).length !== 1)) {
      return false;
    }
  }
  return true;
}

export function createBingxHandler(upstreamFetch: Fetcher = fetch) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "GET") {
      return jsonResponse(405, "Only GET requests are allowed.", { Allow: "GET" });
    }

    const requestUrl = new URL(request.url);
    const upstreamPath = getUpstreamPath(requestUrl);
    if (!upstreamPath) return jsonResponse(404, "BingX endpoint is not allowed.");
    if (!hasValidQuery(requestUrl)) return jsonResponse(400, "Query parameters are invalid.");

    const upstreamUrl = new URL(upstreamPath, BINGX_ORIGIN);
    const symbol = requestUrl.searchParams.get("symbol");
    if (symbol) upstreamUrl.searchParams.set("symbol", symbol);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    const abortFromClient = () => controller.abort(request.signal.reason);
    request.signal.addEventListener("abort", abortFromClient, { once: true });

    try {
      const upstreamResponse = await upstreamFetch(upstreamUrl, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const body = await upstreamResponse.text();
      return new Response(body, {
        status: upstreamResponse.status,
        headers: {
          "Content-Type": upstreamResponse.headers.get("Content-Type") ?? "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=1, stale-while-revalidate=2",
        },
      });
    } catch (error) {
      if (controller.signal.aborted) {
        if (request.signal.aborted) return jsonResponse(499, "Request was cancelled.");
        return jsonResponse(504, "BingX request timed out.");
      }
      return jsonResponse(502, error instanceof Error ? `BingX upstream request failed: ${error.message}` : "BingX upstream request failed.");
    } finally {
      clearTimeout(timeoutId);
      request.signal.removeEventListener("abort", abortFromClient);
    }
  };
}

export const handler = async (event: NetlifyEvent): Promise<NetlifyResponse> => {
  const rawUrl = event.rawUrl ? new URL(event.rawUrl) : null;
  const originalPath = event.path.startsWith(`${API_PREFIX}/`) ? event.path : rawUrl?.pathname ?? event.path;
  const queryString = event.rawQuery || rawUrl?.searchParams.toString() || "";
  const requestUrl = `https://finflow.netlify.app${originalPath}${queryString ? `?${queryString}` : ""}`;
  const headers = new Headers();
  for (const [name, value] of Object.entries(event.headers)) {
    if (value !== undefined) headers.set(name, value);
  }

  const response = await createBingxHandler()(
    new Request(requestUrl, { method: event.httpMethod, headers }),
  );
  return {
    statusCode: response.status,
    headers: Object.fromEntries(response.headers.entries()),
    body: await response.text(),
  };
};
