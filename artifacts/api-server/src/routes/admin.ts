import { Router, Request, Response } from "express";
import { db, transactionsTable, usersTable } from "@workspace/db";
import { eq, desc, count, sum, and, sql, gte } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";
import {
  AdminListTransactionsQueryParams,
  AdminUpdateTransactionStatusBody,
  AdminUpdateTransactionStatusParams,
} from "@workspace/api-zod";

const router = Router();

function formatTx(
  tx: typeof transactionsTable.$inferSelect & { userEmail?: string | null }
) {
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

// GET /api/admin/users
router.get("/users", requireAdmin, async (req: Request, res: Response) => {
  try {
    const users = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        name: usersTable.name,
        role: usersTable.role,
        createdAt: usersTable.createdAt,
      })
      .from(usersTable)
      .orderBy(desc(usersTable.createdAt));

    res.json(
      users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Admin: error listing users");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/admin/transactions
router.get("/transactions", requireAdmin, async (req: Request, res: Response) => {
  const paramsResult = AdminListTransactionsQueryParams.safeParse(req.query);
  const { status, limit = 50, offset = 0 } = paramsResult.success
    ? paramsResult.data
    : { status: undefined, limit: 50, offset: 0 };

  try {
    const conditions = [];
    if (status && status !== "all") {
      conditions.push(
        eq(transactionsTable.status, status as "pending" | "completed" | "failed")
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totalResult] = await Promise.all([
      db
        .select({
          id: transactionsTable.id,
          userId: transactionsTable.userId,
          userEmail: usersTable.email,
          crypto: transactionsTable.crypto,
          amount: transactionsTable.amount,
          nairaAmount: transactionsTable.nairaAmount,
          status: transactionsTable.status,
          txHash: transactionsTable.txHash,
          createdAt: transactionsTable.createdAt,
          updatedAt: transactionsTable.updatedAt,
        })
        .from(transactionsTable)
        .leftJoin(usersTable, eq(transactionsTable.userId, usersTable.id))
        .where(whereClause)
        .orderBy(desc(transactionsTable.createdAt))
        .limit(limit ?? 50)
        .offset(offset ?? 0),
      db
        .select({ count: count() })
        .from(transactionsTable)
        .where(whereClause),
    ]);

    res.json({
      data: rows.map((tx) => formatTx(tx)),
      total: totalResult[0]?.count ?? 0,
      limit: limit ?? 50,
      offset: offset ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Admin: error listing transactions");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/admin/transactions/:id/status
router.patch(
  "/transactions/:id/status",
  requireAdmin,
  async (req: Request, res: Response) => {
    const paramsResult = AdminUpdateTransactionStatusParams.safeParse(req.params);
    if (!paramsResult.success) {
      res.status(400).json({ error: "Invalid transaction ID" });
      return;
    }

    const bodyResult = AdminUpdateTransactionStatusBody.safeParse(req.body);
    if (!bodyResult.success) {
      res.status(400).json({ error: "Invalid status value" });
      return;
    }

    const { id } = paramsResult.data;
    const { status } = bodyResult.data;

    try {
      const [tx] = await db
        .update(transactionsTable)
        .set({
          status: status as "pending" | "completed" | "failed",
          updatedAt: new Date(),
        })
        .where(eq(transactionsTable.id, id))
        .returning();

      if (!tx) {
        res.status(404).json({ error: "Transaction not found" });
        return;
      }

      res.json(formatTx(tx));
    } catch (err) {
      req.log.error({ err }, "Admin: error updating transaction status");
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

// GET /api/admin/stats
router.get("/stats", requireAdmin, async (req: Request, res: Response) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsersResult,
      totalTxResult,
      pendingTxResult,
      completedTxResult,
      volumeResult,
      recentSignupsResult,
    ] = await Promise.all([
      db.select({ count: count() }).from(usersTable),
      db.select({ count: count() }).from(transactionsTable),
      db
        .select({ count: count() })
        .from(transactionsTable)
        .where(eq(transactionsTable.status, "pending")),
      db
        .select({ count: count() })
        .from(transactionsTable)
        .where(eq(transactionsTable.status, "completed")),
      db
        .select({ total: sum(transactionsTable.nairaAmount) })
        .from(transactionsTable)
        .where(eq(transactionsTable.status, "completed")),
      db
        .select({ count: count() })
        .from(usersTable)
        .where(gte(usersTable.createdAt, sevenDaysAgo)),
    ]);

    res.json({
      totalUsers: totalUsersResult[0]?.count ?? 0,
      totalTransactions: totalTxResult[0]?.count ?? 0,
      totalVolumeNGN: parseFloat(volumeResult[0]?.total ?? "0"),
      pendingTransactions: pendingTxResult[0]?.count ?? 0,
      completedTransactions: completedTxResult[0]?.count ?? 0,
      recentSignups: recentSignupsResult[0]?.count ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Admin: error fetching stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
