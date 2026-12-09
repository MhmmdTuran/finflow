import test from "node:test";
import assert from "node:assert/strict";
import { createBingxHandler, handler as netlifyHandler } from "../netlify/functions/bingx.ts";

const request = (path, init = {}) => new Request(`https://finflow.example${path}`, init);

test("BingX proxy forwards only the allowed premiumIndex route and symbol", async () => {
  let requestedUrl;
  const handler = createBingxHandler(async (url) => {
    requestedUrl = String(url);
    return Response.json({ code: 0, data: { symbol: "BTC-USDT" } });
  });

  const response = await handler(request("/api/bingx/openApi/swap/v2/quote/premiumIndex?symbol=BTC-USDT"));
  assert.equal(response.status, 200);
  assert.equal(requestedUrl, "https://open-api.bingx.com/openApi/swap/v2/quote/premiumIndex?symbol=BTC-USDT");
  assert.equal(response.headers.get("cache-control"), "public, max-age=1, stale-while-revalidate=2");
  assert.deepEqual(await response.json(), { code: 0, data: { symbol: "BTC-USDT" } });
});

test("BingX proxy accepts ticker and preserves upstream status and JSON error body", async () => {
  const handler = createBingxHandler(async (url) => {
    assert.equal(String(url), "https://open-api.bingx.com/openApi/swap/v2/quote/ticker");
    return Response.json({ code: 100001, msg: "invalid symbol" }, { status: 400 });
  });

  const response = await handler(request("/api/bingx/openApi/swap/v2/quote/ticker"));
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { code: 100001, msg: "invalid symbol" });
});

test("BingX proxy rejects unknown routes, non-GET methods, and uncontrolled query parameters", async () => {
  let upstreamCalls = 0;
  const handler = createBingxHandler(async () => {
    upstreamCalls += 1;
    return Response.json({ code: 0 });
  });

  const unknown = await handler(request("/api/bingx/openApi/swap/v2/quote/fundingRate"));
  const method = await handler(request("/api/bingx/openApi/swap/v2/quote/ticker", { method: "POST" }));
  const query = await handler(request("/api/bingx/openApi/swap/v2/quote/ticker?url=https%3A%2F%2Fevil.example"));
  const duplicate = await handler(request("/api/bingx/openApi/swap/v2/quote/ticker?symbol=BTC-USDT&symbol=ETH-USDT"));

  assert.equal(unknown.status, 404);
  assert.equal(method.status, 405);
  assert.equal(method.headers.get("allow"), "GET");
  assert.equal(query.status, 400);
  assert.equal(duplicate.status, 400);
  assert.equal(upstreamCalls, 0);
});

test("BingX proxy maps upstream network errors to a gateway error", async () => {
  const handler = createBingxHandler(async () => {
    throw new Error("network unavailable");
  });

  const response = await handler(request("/api/bingx/openApi/swap/v2/quote/premiumIndex"));
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "BingX upstream request failed: network unavailable" });
});

test("Netlify handler preserves the original rewritten path and query", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return Response.json({ code: 0, data: { symbol: "BTC-USDT" } });
  };

  try {
    const response = await netlifyHandler({
      httpMethod: "GET",
      path: "/api/bingx/openApi/swap/v2/quote/premiumIndex",
      rawQuery: "symbol=BTC-USDT",
      headers: { host: "finflow.netlify.app" },
    });
    assert.equal(response.statusCode, 200);
    assert.equal(requestedUrl, "https://open-api.bingx.com/openApi/swap/v2/quote/premiumIndex?symbol=BTC-USDT");
    assert.deepEqual(JSON.parse(response.body), { code: 0, data: { symbol: "BTC-USDT" } });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
