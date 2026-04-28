import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { articlesTable, digestsTable } from "@workspace/db";
import { eq, inArray, sql } from "drizzle-orm";
import { ListDigestsQueryParams, GetDigestParams } from "@workspace/api-zod";
import { buildAndStoreDigest, ensureTodayDigestExists } from "../lib/digest-builder";
import type { ArticleRow, DigestRow } from "@workspace/db";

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

function serializeDigestSummary(row: DigestRow) {
  return {
    id: row.id,
    date: row.date,
    headline: row.headline,
    overview: row.overview,
    articleCount: row.articleCount,
    topCategory: row.topCategory,
    generatedAt: row.generatedAt.toISOString(),
  };
}

async function loadDigestWithArticles(digestId: string) {
  const digestRows = await db
    .select()
    .from(digestsTable)
    .where(eq(digestsTable.id, digestId))
    .limit(1);
  const digest = digestRows[0];
  if (!digest) return null;

  const articleIds = digest.articleIds ?? [];
  const articleRows = articleIds.length
    ? await db
        .select()
        .from(articlesTable)
        .where(inArray(articlesTable.id, articleIds))
    : [];

  const orderMap = new Map<string, number>();
  articleIds.forEach((id, idx) => orderMap.set(id, idx));
  articleRows.sort(
    (a, b) =>
      (orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
      (orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER),
  );

  return {
    id: digest.id,
    date: digest.date,
    headline: digest.headline,
    overview: digest.overview,
    themes: digest.themes ?? [],
    articles: articleRows.map(serializeArticle),
    generatedAt: digest.generatedAt.toISOString(),
  };
}

router.get("/digests/today", async (req, res) => {
  const id = await ensureTodayDigestExists();
  if (!id) {
    res.status(404).json({ error: "No digest available yet" });
    return;
  }
  const data = await loadDigestWithArticles(id);
  if (!data) {
    res.status(404).json({ error: "Digest not found" });
    return;
  }
  res.json(data);
});

router.get("/digests", async (req, res) => {
  const parsed = ListDigestsQueryParams.safeParse(req.query);
  const limit = parsed.success ? parsed.data.limit ?? 14 : 14;
  const rows = await db
    .select()
    .from(digestsTable)
    .orderBy(sql`${digestsTable.date} desc`)
    .limit(limit);
  res.json(rows.map(serializeDigestSummary));
});

router.get("/digests/:digestId", async (req, res) => {
  const parsed = GetDigestParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid digest id" });
    return;
  }
  const data = await loadDigestWithArticles(parsed.data.digestId);
  if (!data) {
    res.status(404).json({ error: "Digest not found" });
    return;
  }
  res.json(data);
});

router.post("/digests/refresh", async (req, res) => {
  try {
    const digestId = await buildAndStoreDigest({ maxArticles: 12 });
    const data = await loadDigestWithArticles(digestId);
    if (!data) {
      res.status(500).json({ error: "Failed to build digest" });
      return;
    }
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "Refresh digest failed");
    res.status(500).json({ error: "Refresh failed" });
  }
});

export default router;
