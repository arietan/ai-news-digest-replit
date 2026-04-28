import { anthropic } from "@workspace/integrations-anthropic-ai";
import { batchProcess } from "@workspace/integrations-anthropic-ai/batch";
import { logger } from "./logger";
import type { HNArticle } from "./hackernews";
import type { ArticleCategoryValue } from "@workspace/db";

export interface ArticleAISummary {
  summary: string;
  keyPoints: string[];
  category: ArticleCategoryValue;
  tags: string[];
  readTimeMinutes: number;
}

const VALID_CATEGORIES: ArticleCategoryValue[] = [
  "research",
  "product",
  "industry",
  "policy",
  "opinion",
  "tools",
  "other",
];

function safeParseJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function clampReadTime(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return 3;
  return Math.min(Math.max(Math.round(n), 1), 20);
}

function normalizeCategory(value: unknown): ArticleCategoryValue {
  const v = String(value ?? "").toLowerCase();
  return VALID_CATEGORIES.includes(v as ArticleCategoryValue)
    ? (v as ArticleCategoryValue)
    : "other";
}

function fallbackSummary(article: HNArticle): ArticleAISummary {
  const snippet = article.rawSnippet?.slice(0, 240) ?? "";
  return {
    summary:
      snippet ||
      `${article.title} — discussed today on ${article.source}. Open the source for the full story.`,
    keyPoints: [
      `Trending on Hacker News with ${article.score} points`,
      `Published by ${article.source}`,
    ],
    category: "other",
    tags: ["AI"],
    readTimeMinutes: 3,
  };
}

export async function summarizeArticle(
  article: HNArticle,
): Promise<ArticleAISummary> {
  const prompt = `You are an editor for an AI news digest. Summarize the following story for a busy technical reader.

Title: ${article.title}
Source: ${article.source}
URL: ${article.url}
Score: ${article.score}, Comments: ${article.commentsCount}
${article.rawSnippet ? `Snippet:\n${article.rawSnippet.slice(0, 1200)}\n` : ""}

Return ONLY a JSON object with this exact shape:
{
  "summary": "2-3 sentence editorial summary that explains why it matters",
  "keyPoints": ["3 to 5 short bullet points, each under 18 words"],
  "category": "one of: research, product, industry, policy, opinion, tools, other",
  "tags": ["2 to 5 short topical tags like 'LLM', 'agents', 'evals'"],
  "readTimeMinutes": estimated_reading_time_integer
}

Be precise, neutral, and technically literate. Do not invent facts you don't know.`;

  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });

    const block = response.content[0];
    const text = block && block.type === "text" ? block.text : "";
    const parsed = safeParseJson(text);

    if (!parsed || typeof parsed !== "object") {
      logger.warn(
        { externalId: article.externalId },
        "Could not parse summary JSON, using fallback",
      );
      return fallbackSummary(article);
    }

    const obj = parsed as Record<string, unknown>;
    const summary =
      typeof obj.summary === "string" && obj.summary.trim().length > 0
        ? obj.summary.trim()
        : fallbackSummary(article).summary;
    const keyPoints = Array.isArray(obj.keyPoints)
      ? obj.keyPoints
          .filter((p): p is string => typeof p === "string")
          .slice(0, 5)
      : [];
    const tags = Array.isArray(obj.tags)
      ? obj.tags.filter((t): t is string => typeof t === "string").slice(0, 5)
      : [];

    return {
      summary,
      keyPoints: keyPoints.length > 0 ? keyPoints : fallbackSummary(article).keyPoints,
      category: normalizeCategory(obj.category),
      tags: tags.length > 0 ? tags : ["AI"],
      readTimeMinutes: clampReadTime(obj.readTimeMinutes),
    };
  } catch (err) {
    logger.warn(
      { err, externalId: article.externalId },
      "Article summarization failed, using fallback",
    );
    return fallbackSummary(article);
  }
}

export async function summarizeArticles(
  articles: HNArticle[],
): Promise<Array<{ article: HNArticle; ai: ArticleAISummary }>> {
  const results = await batchProcess(
    articles,
    async (article) => ({
      article,
      ai: await summarizeArticle(article),
    }),
    { concurrency: 3, retries: 3 },
  );
  return results;
}

export interface DigestEditorial {
  headline: string;
  overview: string;
  themes: Array<{
    title: string;
    description: string;
    articleIds: string[];
  }>;
}

export async function buildDigestEditorial(
  enriched: Array<{
    article: HNArticle;
    ai: ArticleAISummary;
    id: string;
  }>,
): Promise<DigestEditorial> {
  if (enriched.length === 0) {
    return {
      headline: "A quiet day in AI",
      overview:
        "No standout AI stories surfaced today. Check back tomorrow for the next digest.",
      themes: [],
    };
  }

  const articleListing = enriched
    .map(
      (e, i) =>
        `${i + 1}. [id=${e.id}] (${e.ai.category}) ${e.article.title} — ${e.ai.summary}`,
    )
    .join("\n");

  const prompt = `You are the lead editor of an AI news digest. Today's curated stories are listed below. Your job is to write the front-page headline, a short editor's overview, and group the stories into 2-4 themes.

STORIES (with their ids):
${articleListing}

Return ONLY a JSON object with this exact shape:
{
  "headline": "Front-page headline, under 90 characters, evocative but factual",
  "overview": "2-3 sentence editor's overview tying today's stories together",
  "themes": [
    {
      "title": "Short theme title (under 6 words)",
      "description": "One sentence describing this theme",
      "articleIds": ["use the exact ids from above; each article appears in exactly one theme; cover ALL stories"]
    }
  ]
}

Group similar stories together. Use 2-4 themes total. Do not invent ids.`;

  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });
    const block = response.content[0];
    const text = block && block.type === "text" ? block.text : "";
    const parsed = safeParseJson(text);

    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      const validIds = new Set(enriched.map((e) => e.id));
      const themesRaw = Array.isArray(obj.themes) ? obj.themes : [];
      const themes = themesRaw
        .map((t) => {
          if (!t || typeof t !== "object") return null;
          const tt = t as Record<string, unknown>;
          const title = typeof tt.title === "string" ? tt.title : null;
          const description =
            typeof tt.description === "string" ? tt.description : "";
          const ids = Array.isArray(tt.articleIds)
            ? tt.articleIds.filter(
                (id): id is string =>
                  typeof id === "string" && validIds.has(id),
              )
            : [];
          if (!title || ids.length === 0) return null;
          return { title, description, articleIds: ids };
        })
        .filter((t): t is NonNullable<typeof t> => t !== null);

      const seen = new Set<string>();
      for (const t of themes) {
        t.articleIds = t.articleIds.filter((id) => {
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
      }
      const leftovers = enriched
        .map((e) => e.id)
        .filter((id) => !seen.has(id));
      if (leftovers.length > 0) {
        themes.push({
          title: "Also notable",
          description: "Other stories worth a glance today.",
          articleIds: leftovers,
        });
      }

      const headline =
        typeof obj.headline === "string" && obj.headline.trim().length > 0
          ? obj.headline.trim()
          : "Today in AI";
      const overview =
        typeof obj.overview === "string" && obj.overview.trim().length > 0
          ? obj.overview.trim()
          : "A roundup of the most discussed AI stories from the last 24 hours.";

      return {
        headline,
        overview,
        themes:
          themes.length > 0
            ? themes
            : [
                {
                  title: "Today's stories",
                  description: "All curated AI stories.",
                  articleIds: enriched.map((e) => e.id),
                },
              ],
      };
    }
  } catch (err) {
    logger.warn({ err }, "Digest editorial generation failed, using fallback");
  }

  return {
    headline: "Today in AI",
    overview:
      "A roundup of the most discussed AI stories from the last 24 hours.",
    themes: [
      {
        title: "Today's stories",
        description: "All curated AI stories.",
        articleIds: enriched.map((e) => e.id),
      },
    ],
  };
}
