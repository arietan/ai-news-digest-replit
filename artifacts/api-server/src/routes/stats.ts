import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { articlesTable, digestsTable } from "@workspace/db";
import { desc, gte, sql } from "drizzle-orm";
import { GetTopSourcesQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats/overview", async (_req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [totalsRow] = await db
    .select({
      totalArticles: sql<number>`count(*)::int`,
      averageScore: sql<number>`coalesce(avg(${articlesTable.score}), 0)::float`,
    })
    .from(articlesTable);

  const [digestsRow] = await db
    .select({
      totalDigests: sql<number>`count(*)::int`,
    })
    .from(digestsTable);

  const [todayRow] = await db
    .select({ articlesToday: sql<number>`count(*)::int` })
    .from(articlesTable)
    .where(gte(articlesTable.fetchedAt, startOfDay));

  const [weekRow] = await db
    .select({ articlesThisWeek: sql<number>`count(*)::int` })
    .from(articlesTable)
    .where(gte(articlesTable.publishedAt, sevenDaysAgo));

  const [latestRow] = await db
    .select({ generatedAt: digestsTable.generatedAt })
    .from(digestsTable)
    .orderBy(desc(digestsTable.generatedAt))
    .limit(1);

  res.json({
    totalArticles: totalsRow?.totalArticles ?? 0,
    totalDigests: digestsRow?.totalDigests ?? 0,
    articlesToday: todayRow?.articlesToday ?? 0,
    articlesThisWeek: weekRow?.articlesThisWeek ?? 0,
    averageScore: Number((totalsRow?.averageScore ?? 0).toFixed(1)),
    lastRefreshedAt: latestRow?.generatedAt
      ? latestRow.generatedAt.toISOString()
      : null,
  });
});

router.get("/stats/categories", async (_req, res) => {
  const rows = await db
    .select({
      category: articlesTable.category,
      count: sql<number>`count(*)::int`,
    })
    .from(articlesTable)
    .groupBy(articlesTable.category)
    .orderBy(sql`count(*) desc`);
  res.json(
    rows.map((r) => ({
      category: r.category,
      count: r.count,
    })),
  );
});

router.get("/stats/sources", async (req, res) => {
  const parsed = GetTopSourcesQueryParams.safeParse(req.query);
  const limit = parsed.success ? parsed.data.limit ?? 8 : 8;
  const rows = await db
    .select({
      source: articlesTable.source,
      count: sql<number>`count(*)::int`,
      averageScore: sql<number>`coalesce(avg(${articlesTable.score}), 0)::float`,
    })
    .from(articlesTable)
    .groupBy(articlesTable.source)
    .orderBy(sql`count(*) desc`)
    .limit(limit);
  res.json(
    rows.map((r) => ({
      source: r.source,
      count: r.count,
      averageScore: Number(r.averageScore.toFixed(1)),
    })),
  );
});

export default router;
