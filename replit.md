# AI News Digest

Daily AI news digest web app. Pulls AI stories from Hacker News (Algolia API), summarizes each one with Claude Haiku, then groups them into themed sections with an editorial overview written by Claude Sonnet.

## Architecture

- **Frontend** (`artifacts/ai-news-digest`): React + Vite + Tailwind. Wouter routing. TanStack Query via generated `@workspace/api-client-react` hooks. Editorial design — Playfair Display serif, Inter sans, vermilion accent on warm cream.
- **API server** (`artifacts/api-server`): Express 5 + Drizzle. Routes for digests, articles, stats. Uses Anthropic via Replit AI Integrations (no user API key needed).
- **Database** (`lib/db`): PostgreSQL with two tables — `articles` (deduplicated, summarized news items) and `digests` (one per day, with themes + ordered article ids).
- **Shared libs**: `@workspace/api-spec` (OpenAPI), `@workspace/api-zod` (validators), `@workspace/api-client-react` (generated React Query hooks), `@workspace/integrations-anthropic-ai` (Anthropic client + batch utils).

## Pages

- `/` — Today's digest with themed sections, trending sidebar, stats, refresh button
- `/article/:articleId` — Full article view with AI summary, key points, source link
- `/archive` — Past digests grouped by month
- `/digest/:digestId` — A specific past digest

## API endpoints

- `GET /api/digests/today` — Latest digest with articles
- `GET /api/digests` — List recent digests
- `GET /api/digests/:id` — Specific digest with articles
- `POST /api/digests/refresh` — Fetch + summarize new stories, build today's digest
- `GET /api/articles` — Filterable article list (category, search)
- `GET /api/articles/trending` — Top scored articles in last 7 days
- `GET /api/articles/:id` — Single article
- `GET /api/stats/overview` — Counts, averages, last refresh time
- `GET /api/stats/categories` — Article counts per category
- `GET /api/stats/sources` — Top sources by article count

## Key files

- `artifacts/api-server/src/lib/hackernews.ts` — Algolia HN search across AI keywords
- `artifacts/api-server/src/lib/summarizer.ts` — Per-article summarization (Claude Haiku) + editorial composition (Claude Sonnet)
- `artifacts/api-server/src/lib/digest-builder.ts` — Orchestrates fetch → summarize → upsert → editorial → store
- `lib/db/src/schema/articles.ts` — Drizzle schemas for `articles` and `digests`
