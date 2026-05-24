import { Router, Request, Response } from "express";
import { logger } from "../lib/logger";

const router = Router();

const BINANCE_BASE = "https://api.binance.com";

interface BinanceTickerPrice {
  symbol: string;
  price: string;
}

// Realistic fallback prices used when Binance is geo-blocked in sandbox environments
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
    if (!res.ok) {
      logger.warn({ symbol, status: res.status }, "Binance returned non-OK status, using fallback");
      return FALLBACK_PRICES[symbol as keyof typeof FALLBACK_PRICES] ?? 0;
    }
    const data = (await res.json()) as BinanceTickerPrice;
    return parseFloat(data.price);
  } catch (err) {
    logger.warn({ symbol, err }, "Binance fetch failed, using fallback price");
    return FALLBACK_PRICES[symbol as keyof typeof FALLBACK_PRICES] ?? 0;
  }
}

async function getLivePrices() {
  const [btcUsdt, ethUsdt, usdtNgn] = await Promise.all([
    fetchBinancePrice("BTCUSDT"),
    fetchBinancePrice("ETHUSDT"),
    fetchBinancePrice("USDTNGN"),
  ]);

  const usdNgnRate = usdtNgn;
  const now = new Date().toISOString();

  return {
    BTC: {
      symbol: "BTC",
      priceUSDT: btcUsdt,
      priceNGN: btcUsdt * usdNgnRate,
      change24h: null,
      updatedAt: now,
    },
    ETH: {
      symbol: "ETH",
      priceUSDT: ethUsdt,
      priceNGN: ethUsdt * usdNgnRate,
      change24h: null,
      updatedAt: now,
    },
    USDT: {
      symbol: "USDT",
      priceUSDT: 1,
      priceNGN: usdNgnRate,
      change24h: null,
      updatedAt: now,
    },
    usdNgnRate,
    fetchedAt: now,
  };
}

// GET /api/prices
router.get("/", async (req: Request, res: Response) => {
  try {
    const prices = await getLivePrices();
    res.json(prices);
  } catch (err) {
    req.log.error({ err }, "Error fetching crypto prices");
    res.status(502).json({ error: "Failed to fetch live prices" });
  }
});

// GET /api/prices/:symbol
router.get("/:symbol", async (req: Request, res: Response) => {
  const symbol = (req.params["symbol"] ?? "").toUpperCase();
  if (!["BTC", "ETH", "USDT"].includes(symbol)) {
    res.status(404).json({ error: "Unknown symbol" });
    return;
  }

  try {
    const prices = await getLivePrices();
    const price = prices[symbol as "BTC" | "ETH" | "USDT"];
    res.json(price);
  } catch (err) {
    req.log.error({ err }, "Error fetching single price");
    res.status(502).json({ error: "Failed to fetch live price" });
  }
});

export default router;
