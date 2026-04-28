import { 
  useGetTrendingArticles, 
  useGetCategoryBreakdown, 
  useGetTopSources, 
  useGetStatsOverview 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { ArrowUpRight } from "lucide-react";

export function StatsRail() {
  const { data: trending, isLoading: isLoadingTrending } = useGetTrendingArticles({ limit: 5 });
  const { data: categories, isLoading: isLoadingCategories } = useGetCategoryBreakdown();
  const { data: sources, isLoading: isLoadingSources } = useGetTopSources({ limit: 5 });
  const { data: stats, isLoading: isLoadingStats } = useGetStatsOverview();

  // Colors mapping for charts
  const COLORS = {
    research: "hsl(var(--chart-1))",
    product: "hsl(var(--chart-2))",
    industry: "hsl(var(--chart-3))",
    policy: "hsl(var(--chart-4))",
    opinion: "hsl(var(--chart-5))",
    tools: "hsl(var(--chart-1) / 0.5)",
    other: "hsl(var(--chart-2) / 0.5)",
  };

  const chartData = categories?.map(c => ({
    name: c.category.charAt(0).toUpperCase() + c.category.slice(1),
    value: c.count,
    fill: COLORS[c.category as keyof typeof COLORS] || COLORS.other
  })) || [];

  return (
    <div className="space-y-8">
      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-card/50">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-muted-foreground mb-1">Articles Today</p>
            {isLoadingStats ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-3xl font-serif font-bold text-primary">{stats?.articlesToday || 0}</p>
            )}
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="p-4">
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Tracked</p>
            {isLoadingStats ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-3xl font-serif font-bold">{stats?.totalArticles || 0}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trending */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-xl flex items-center gap-2">
            Trending <ArrowUpRight className="h-5 w-5 text-primary" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoadingTrending ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ))
          ) : trending?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No trending articles</p>
          ) : (
            trending?.map((article, i) => (
              <div key={article.id} className="group">
                <Link href={`/article/${article.id}`}>
                  <span className="cursor-pointer block">
                    <h4 className="text-sm font-medium leading-snug group-hover:text-primary transition-colors line-clamp-2 mb-1">
                      <span className="text-muted-foreground/50 mr-2 font-mono">{i + 1}.</span>
                      {article.title}
                    </h4>
                    <p className="text-xs text-muted-foreground pl-6">
                      {article.source} • {article.score} pts
                    </p>
                  </span>
                </Link>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Categories */}
      <Card className="border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="font-serif text-xl">Topics</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingCategories ? (
             <Skeleton className="h-[200px] w-full rounded-full" />
          ) : chartData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No data</p>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '0', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sources */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-xl">Top Sources</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingSources ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : sources?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No source data</p>
          ) : (
            <ul className="space-y-3">
              {sources?.map((source) => (
                <li key={source.source} className="flex justify-between items-center text-sm">
                  <span className="font-medium truncate pr-4">{source.source}</span>
                  <span className="text-muted-foreground whitespace-nowrap bg-muted px-2 py-0.5 rounded text-xs">{source.count} articles</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
