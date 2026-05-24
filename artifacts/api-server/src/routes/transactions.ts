import { Router, Request, Response } from "express";
import { db, transactionsTable, usersTable } from "@workspace/db";
import { eq, and, desc, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { CreateTransactionBody, ListTransactionsQueryParams } from "@workspace/api-zod";

const router = Router();

const BINANCE_BASE = "https://api.binance.com";

async function fetchNgnRate(): Promise<number> {
  const res = await fetch(`${BINANCE_BASE}/api/v3/ticker/price?symbol=USDTNGN`);
  const data = (await res.json()) as { symbol: string; price: string };
  return parseFloat(data.price);
}

async function fetchCryptoUsdtPrice(symbol: string): Promise<number> {
  if (symbol === "USDT") return 1;
  const res = await fetch(`${BINANCE_BASE}/api/v3/ticker/price?symbol=${symbol}USDT`);
  const data = (await res.json()) as { symbol: string; price: string };
  return parseFloat(data.price);
}

function formatTx(tx: typeof transactionsTable.$inferSelect & { userEmail?: string | null }) {
  return {
    id: tx.id,
    userId: tx.userId,
    userEmail: tx.userEmail ?? null,
    crypto: tx.crypto,
    amount: parseFloat(tx.amount),
    nairaAmount: parseFloat(tx.nairaAmount),
    status: tx.status,
    txHash: tx.txHash ?? null,
    createdAt: tx.createdAt.toISOString(),
    updatedAt: tx.updatedAt.toISOString(),
  };
}

// GET /api/transactions/summary (must be before /:id)
router.get("/summary", requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  try {
    const txs = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, userId));

    const summary = {
      totalDeposited: 0,
      totalNaira: 0,
      pendingCount: 0,
      completedCount: 0,
      failedCount: 0,
      bySymbol: { BTC: 0, ETH: 0, USDT: 0 } as Record<string, number>,
    };

    for (const tx of txs) {
      const amount = parseFloat(tx.amount);
      const naira = parseFloat(tx.nairaAmount);

      if (tx.status === "pending") summary.pendingCount++;
      else if (tx.status === "completed") summary.completedCount++;
      else if (tx.status === "failed") summary.failedCount++;

      if (tx.status !== "failed") {
        summary.totalDeposited += amount;
        summary.totalNaira += naira;
        summary.bySymbol[tx.crypto] = (summary.bySymbol[tx.crypto] ?? 0) + amount;
      }
    }

    res.json(summary);
  } catch (err) {
    req.log.error({ err }, "Error fetching transaction summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/transactions
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.userId;

  const paramsResult = ListTransactionsQueryParams.safeParse(req.query);
  const { status, limit = 20, offset = 0 } = paramsResult.success
    ? paramsResult.data
    : { status: undefined, limit: 20, offset: 0 };

  try {
    const conditions = [eq(transactionsTable.userId, userId)];

    if (status && status !== "all") {
      conditions.push(
        eq(transactionsTable.status, status as "pending" | "completed" | "failed")
      );
    }

    const whereClause = and(...conditions);

    const [rows, totalResult] = await Promise.all([
      db
        .select()
        .from(transactionsTable)
        .where(whereClause)
        .orderBy(desc(transactionsTable.createdAt))
        .limit(limit ?? 20)
        .offset(offset ?? 0),
      db.select({ count: count() }).from(transactionsTable).where(whereClause),
    ]);

    res.json({
      data: rows.map((tx) => formatTx(tx)),
      total: totalResult[0]?.count ?? 0,
      limit: limit ?? 20,
      offset: offset ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Error listing transactions");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/transactions
router.post("/", requireAuth, async (req: Request, res: Response) => {
  const parse = CreateTransactionBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: parse.error.message });
    return;
  }

  const { crypto, amount, txHash } = parse.data;
  const userId = req.user!.userId;

  try {
    const [cryptoUsdtPrice, ngnRate] = await Promise.all([
      fetchCryptoUsdtPrice(crypto),
      fetchNgnRate(),
    ]);

    const nairaAmount = amount * cryptoUsdtPrice * ngnRate;

    const [tx] = await db
      .insert(transactionsTable)
      .values({
        userId,
        crypto: crypto as "BTC" | "ETH" | "USDT",
        amount: amount.toString(),
        nairaAmount: nairaAmount.toFixed(2),
        status: "pending",
        txHash: txHash ?? null,
      })
      .returning();

    res.status(201).json(formatTx(tx));
  } catch (err) {
    req.log.error({ err }, "Error creating transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/transactions/:id
router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  const id = parseInt(req.params["id"] ?? "0", 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  try {
    const [tx] = await db
      .select()
      .from(transactionsTable)
      .where(
        and(
          eq(transactionsTable.id, id),
          eq(transactionsTable.userId, req.user!.userId)
        )
      )
      .limit(1);

    if (!tx) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }

    res.json(formatTx(tx));
  } catch (err) {
    req.log.error({ err }, "Error fetching transaction");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
