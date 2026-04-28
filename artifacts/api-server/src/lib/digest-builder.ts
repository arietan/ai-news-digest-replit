import { randomUUID } from "node:crypto";
import { db } from "@workspace/db";
import {
  articlesTable,
  digestsTable,
  type ArticleCategoryValue,
} from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { fetchAINews, type HNArticle } from "./hackernews";
import {
  summarizeArticles,
  buildDigestEditorial,
  type ArticleAISummary,
} from "./summarizer";
import { logger } from "./logger";

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

async function upsertArticle(args: {
  article: HNArticle;
  ai: ArticleAISummary;
}): Promise<string> {
  const { article, ai } = args;
  const existing = await db
    .select({ id: articlesTable.id })
    .from(articlesTable)
    .where(eq(articlesTable.externalId, article.externalId))
    .limit(1);

  if (existing.length > 0) {
    const id = existing[0]!.id;
    await db
      .update(articlesTable)
      .set({
        score: article.score,
        commentsCount: article.commentsCount,
        summary: ai.summary,
        keyPoints: ai.keyPoints,
        category: ai.category,
        tags: ai.tags,
        readTimeMinutes: ai.readTimeMinutes,
      })
      .where(eq(articlesTable.id, id));
    return id;
  }

  const id = randomUUID();
  await db.insert(articlesTable).values({
    id,
    externalId: article.externalId,
    title: article.title,
    url: article.url,
    source: article.source,
    author: article.author,
    publishedAt: article.publishedAt,
    score: article.score,
    commentsCount: article.commentsCount,
    commentsUrl: article.commentsUrl,
    category: ai.category,
    summary: ai.summary,
    keyPoints: ai.keyPoints,
    tags: ai.tags,
    readTimeMinutes: ai.readTimeMinutes,
    rawSnippet: article.rawSnippet,
  });
  return id;
}

function topCategoryFromArticles(
  enriched: Array<{ ai: ArticleAISummary }>,
): ArticleCategoryValue {
  const counts = new Map<ArticleCategoryValue, number>();
  for (const e of enriched) {
    counts.set(e.ai.category, (counts.get(e.ai.category) ?? 0) + 1);
  }
  let best: ArticleCategoryValue = "other";
  let bestCount = -1;
  for (const [cat, count] of counts.entries()) {
    if (count > bestCount) {
      best = cat;
      bestCount = count;
    }
  }
  return best;
}

export async function buildAndStoreDigest(opts?: {
  maxArticles?: number;
}): Promise<string> {
  const maxArticles = opts?.maxArticles ?? 12;
  logger.info("Fetching AI news");
  const fetched = await fetchAINews({ hoursBack: 36 });
  if (fetched.length === 0) {
    logger.warn("No AI news returned from source");
  }
  const top = fetched.slice(0, maxArticles);
  logger.info({ count: top.length }, "Summarizing articles");
  const summarized = await summarizeArticles(top);

  const enriched: Array<{
    article: HNArticle;
    ai: ArticleAISummary;
    id: string;
  }> = [];
  for (const item of summarized) {
    const id = await upsertArticle(item);
    enriched.push({ ...item, id });
  }

  logger.info("Building editorial");
  const editorial = await buildDigestEditorial(enriched);

  const date = todayDateString();
  const existing = await db
    .select({ id: digestsTable.id })
    .from(digestsTable)
    .where(eq(digestsTable.date, date))
    .limit(1);

  const digestId = existing.length > 0 ? existing[0]!.id : randomUUID();
  const topCategory = topCategoryFromArticles(enriched);
  const articleIds = enriched.map((e) => e.id);

  if (existing.length > 0) {
    await db
      .update(digestsTable)
      .set({
        headline: editorial.headline,
        overview: editorial.overview,
        themes: editorial.themes,
        articleIds,
        topCategory,
        articleCount: articleIds.length,
        generatedAt: new Date(),
      })
      .where(eq(digestsTable.id, digestId));
  } else {
    await db.insert(digestsTable).values({
      id: digestId,
      date,
      headline: editorial.headline,
      overview: editorial.overview,
      themes: editorial.themes,
      articleIds,
      topCategory,
      articleCount: articleIds.length,
    });
  }

  logger.info({ digestId, articleCount: articleIds.length }, "Digest stored");
  return digestId;
}

export async function ensureTodayDigestExists(): Promise<string | null> {
  const date = todayDateString();
  const existing = await db
    .select({ id: digestsTable.id })
    .from(digestsTable)
    .where(eq(digestsTable.date, date))
    .limit(1);
  if (existing.length > 0) return existing[0]!.id;

  // Try most recent digest if any
  const recent = await db
    .select({ id: digestsTable.id })
    .from(digestsTable)
    .orderBy(sql`${digestsTable.date} desc`)
    .limit(1);
  return recent.length > 0 ? recent[0]!.id : null;
}
