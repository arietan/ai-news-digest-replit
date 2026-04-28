import {
  pgTable,
  text,
  integer,
  timestamp,
  jsonb,
  real,
  index,
} from "drizzle-orm/pg-core";

export const articleCategories = [
  "research",
  "product",
  "industry",
  "policy",
  "opinion",
  "tools",
  "other",
] as const;

export type ArticleCategoryValue = (typeof articleCategories)[number];

export const articlesTable = pgTable(
  "articles",
  {
    id: text("id").primaryKey(),
    externalId: text("external_id").notNull().unique(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    source: text("source").notNull(),
    author: text("author"),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    score: integer("score").notNull().default(0),
    commentsCount: integer("comments_count").notNull().default(0),
    commentsUrl: text("comments_url"),
    category: text("category").notNull().default("other"),
    summary: text("summary").notNull(),
    keyPoints: jsonb("key_points").$type<string[]>().notNull().default([]),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    readTimeMinutes: integer("read_time_minutes").notNull().default(3),
    rawSnippet: text("raw_snippet"),
  },
  (table) => ({
    publishedAtIdx: index("articles_published_at_idx").on(table.publishedAt),
    categoryIdx: index("articles_category_idx").on(table.category),
    scoreIdx: index("articles_score_idx").on(table.score),
  }),
);

export type ArticleRow = typeof articlesTable.$inferSelect;
export type NewArticleRow = typeof articlesTable.$inferInsert;
