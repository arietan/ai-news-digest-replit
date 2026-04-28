import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { articlesTable } from "@workspace/db";
import { and, desc, eq, gte, ilike, or, sql } from "drizzle-orm";
import {
  ListArticlesQueryParams,
  GetTrendingArticlesQueryParams,
  GetArticleParams,
} from "@workspace/api-zod";
import type { ArticleRow } from "@workspace/db";

const router: IRouter = Router();

function serializeArticle(row: ArticleRow) {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    source: row.source,
    author: row.author,
    publishedAt: row.publishedAt.toISOString(),
    score: row.score,
    commentsCount: row.commentsCount,
    commentsUrl: row.commentsUrl,
    category: row.category,
    summary: row.summary,
    keyPoints: row.keyPoints ?? [],
    tags: row.tags ?? [],
    readTimeMinutes: row.readTimeMinutes,
  };
}

router.get("/articles", async (req, res) => {
  const parsed = ListArticlesQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};
  const limit = params.limit ?? 30;
  const conds = [] as ReturnType<typeof eq>[];
  if (params.category) {
    conds.push(eq(articlesTable.category, params.category));
  }
  if (params.search) {
    const term = `%${params.search}%`;
    conds.push(
      or(
        ilike(articlesTable.title, term),
        ilike(articlesTable.summary, term),
      ) as never,
    );
  }
  const where = conds.length > 0 ? and(...conds) : undefined;
  const baseQuery = db.select().from(articlesTable);
  const rows = await (where ? baseQuery.where(where) : baseQuery)
    .orderBy(desc(articlesTable.publishedAt))
    .limit(limit);
  res.json(rows.map(serializeArticle));
});

router.get("/articles/trending", async (req, res) => {
  const parsed = GetTrendingArticlesQueryParams.safeParse(req.query);
  const limit = parsed.success ? parsed.data.limit ?? 8 : 8;
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const rows = await db
    .select()
    .from(articlesTable)
    .where(gte(articlesTable.publishedAt, since))
    .orderBy(desc(articlesTable.score))
    .limit(limit);
  res.json(rows.map(serializeArticle));
});

router.get("/articles/:articleId", async (req, res) => {
  const parsed = GetArticleParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid article id" });
    return;
  }
  const rows = await db
    .select()
    .from(articlesTable)
    .where(eq(articlesTable.id, parsed.data.articleId))
    .limit(1);
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "Article not found" });
    return;
  }
  res.json(serializeArticle(row));
});

export default router;
