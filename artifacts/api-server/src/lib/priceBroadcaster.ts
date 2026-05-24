import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage, Server } from "http";
import { logger } from "./logger";

const BINANCE_BASE = "https://api.binance.com";

const FALLBACK_PRICES = {
  BTCUSDT: 105000,
  ETHUSDT: 3800,
  USDTNGN: 1620,
};

async function fetchBinancePrice(symbol: string): Promise<number> {
  try {
    const res = await fetch(`${BINANCE_BASE}/api/v3/ticker/price?symbol=${symbol}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return FALLBACK_PRICES[symbol as keyof typeof FALLBACK_PRICES] ?? 0;
    const data = (await res.json()) as { symbol: string; price: string };
    return parseFloat(data.price);
  } catch {
    return FALLBACK_PRICES[symbol as keyof typeof FALLBACK_PRICES] ?? 0;
  }
}

async function buildPricePayload() {
  const [btcUsdt, ethUsdt, usdtNgn] = await Promise.all([
    fetchBinancePrice("BTCUSDT"),
    fetchBinancePrice("ETHUSDT"),
    fetchBinancePrice("USDTNGN"),
  ]);
  const now = new Date().toISOString();
  return {
    type: "prices",
    data: {
      BTC: { symbol: "BTC", priceUSDT: btcUsdt, priceNGN: btcUsdt * usdtNgn, change24h: null, updatedAt: now },
      ETH: { symbol: "ETH", priceUSDT: ethUsdt, priceNGN: ethUsdt * usdtNgn, change24h: null, updatedAt: now },
      USDT: { symbol: "USDT", priceUSDT: 1, priceNGN: usdtNgn, change24h: null, updatedAt: now },
      usdNgnRate: usdtNgn,
      fetchedAt: now,
    },
  };
}

export function attachPriceBroadcaster(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: "/api/ws/prices" });

  async function broadcast() {
    if (wss.clients.size === 0) return;
    try {
      const payload = await buildPricePayload();
      const msg = JSON.stringify(payload);
      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(msg);
        }
      }
    } catch (err) {
      logger.warn({ err }, "WS broadcast error");
    }
  }

  wss.on("connection", async (ws: WebSocket, req: IncomingMessage) => {
    logger.info({ url: req.url }, "WS client connected");

    // Send current prices immediately on connect
    try {
      const payload = await buildPricePayload();
      ws.send(JSON.stringify(payload));
    } catch (err) {
      logger.warn({ err }, "WS initial send error");
    }

    ws.on("close", () => logger.info("WS client disconnected"));
    ws.on("error", (err) => logger.warn({ err }, "WS client error"));
  });

  // Broadcast every 10 seconds
  const interval = setInterval(broadcast, 10_000);

  wss.on("close", () => clearInterval(interval));

  logger.info("Price WebSocket broadcaster attached at /api/ws/prices");
  return wss;
}
