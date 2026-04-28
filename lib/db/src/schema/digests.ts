import {
  pgTable,
  text,
  timestamp,
  jsonb,
  date,
  integer,
} from "drizzle-orm/pg-core";

export type DigestThemeRow = {
  title: string;
  description: string;
  articleIds: string[];
};

export const digestsTable = pgTable("digests", {
  id: text("id").primaryKey(),
  date: date("date").notNull().unique(),
  headline: text("headline").notNull(),
  overview: text("overview").notNull(),
  themes: jsonb("themes").$type<DigestThemeRow[]>().notNull().default([]),
  articleIds: jsonb("article_ids").$type<string[]>().notNull().default([]),
  topCategory: text("top_category").notNull().default("other"),
  articleCount: integer("article_count").notNull().default(0),
  generatedAt: timestamp("generated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type DigestRow = typeof digestsTable.$inferSelect;
export type NewDigestRow = typeof digestsTable.$inferInsert;
