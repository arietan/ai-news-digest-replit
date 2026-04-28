import { logger } from "./logger";

const HN_SEARCH_URL = "https://hn.algolia.com/api/v1/search_by_date";

const AI_QUERIES = [
  "AI",
  "LLM",
  "GPT",
  "Claude",
  "machine learning",
  "neural network",
  "OpenAI",
  "Anthropic",
];

export interface HNArticle {
  externalId: string;
  title: string;
  url: string;
  source: string;
  author: string | null;
  publishedAt: Date;
  score: number;
  commentsCount: number;
  commentsUrl: string | null;
  rawSnippet: string | null;
}

interface HNHit {
  objectID: string;
  title: string | null;
  story_title: string | null;
  url: string | null;
  story_url: string | null;
  author: string | null;
  created_at: string;
  points: number | null;
  num_comments: number | null;
  story_text: string | null;
  comment_text: string | null;
  _tags: string[];
}

interface HNResponse {
  hits: HNHit[];
}

function extractDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return "unknown";
  }
}

function normalizeHit(hit: HNHit): HNArticle | null {
  const title = hit.title ?? hit.story_title;
  const url = hit.url ?? hit.story_url;
  if (!title || !url) return null;

  return {
    externalId: `hn-${hit.objectID}`,
    title,
    url,
    source: extractDomain(url),
    author: hit.author,
    publishedAt: new Date(hit.created_at),
    score: hit.points ?? 0,
    commentsCount: hit.num_comments ?? 0,
    commentsUrl: `https://news.ycombinator.com/item?id=${hit.objectID}`,
    rawSnippet: hit.story_text ?? hit.comment_text ?? null,
  };
}

export async function fetchAINews(opts?: {
  hoursBack?: number;
  perQuery?: number;
}): Promise<HNArticle[]> {
  const hoursBack = opts?.hoursBack ?? 36;
  const perQuery = opts?.perQuery ?? 12;
  const sinceTs = Math.floor((Date.now() - hoursBack * 60 * 60 * 1000) / 1000);

  const seen = new Map<string, HNArticle>();

  for (const query of AI_QUERIES) {
    const url = new URL(HN_SEARCH_URL);
    url.searchParams.set("query", query);
    url.searchParams.set("tags", "story");
    url.searchParams.set("numericFilters", `created_at_i>${sinceTs},points>5`);
    url.searchParams.set("hitsPerPage", String(perQuery));

    try {
      const res = await fetch(url.toString());
      if (!res.ok) {
        logger.warn(
          { query, status: res.status },
          "HN search failed for query",
        );
        continue;
      }
      const data = (await res.json()) as HNResponse;
      for (const hit of data.hits) {
        const article = normalizeHit(hit);
        if (!article) continue;
        const existing = seen.get(article.externalId);
        if (!existing || article.score > existing.score) {
          seen.set(article.externalId, article);
        }
      }
    } catch (err) {
      logger.warn({ err, query }, "HN search error for query");
    }
  }

  // Filter to posts that genuinely look AI-related
  const aiKeywords =
    /\b(ai|artificial intelligence|llm|gpt|claude|gemini|llama|mistral|anthropic|openai|deepmind|machine learning|ml|neural|transformer|deep learning|generative|agentic|rag|fine[\s-]?tun|prompt|inference|embeddings?|copilot|chatgpt|stable diffusion|midjourney|sora|hugging\s?face)\b/i;

  const articles = Array.from(seen.values()).filter((a) =>
    aiKeywords.test(a.title) || (a.rawSnippet && aiKeywords.test(a.rawSnippet)),
  );

  articles.sort((a, b) => b.score - a.score);
  return articles;
}
