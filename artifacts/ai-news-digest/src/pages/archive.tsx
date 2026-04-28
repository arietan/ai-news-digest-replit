import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useListDigests, useListArticles } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CategoryBadge } from "@/components/CategoryBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Calendar, FileText } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";

export default function Archive() {
  const { data: digests, isLoading: isLoadingDigests, isError: isErrorDigests } = useListDigests({ limit: 30 });
  const { data: articles, isLoading: isLoadingArticles } = useListArticles({ limit: 12 });

  const renderDigests = () => {
    if (isLoadingDigests) {
      return (
        <div className="space-y-6">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      );
    }

    if (isErrorDigests) {
      return (
        <Alert variant="destructive" className="max-w-2xl mt-12">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Could not load the archive.</AlertDescription>
        </Alert>
      );
    }

    if (!digests || digests.length === 0) {
      return (
        <div className="py-24 text-center border rounded-lg bg-card/50">
          <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-serif font-bold text-foreground">No digests found</h2>
          <p className="text-muted-foreground mt-2">The archive is currently empty.</p>
        </div>
      );
    }

    // Group digests by month/year
    const grouped = digests.reduce((acc, digest) => {
      const date = new Date(digest.date);
      const monthYear = isNaN(date.getTime()) ? "Unknown" : format(date, "MMMM yyyy");
      if (!acc[monthYear]) acc[monthYear] = [];
      acc[monthYear].push(digest);
      return acc;
    }, {} as Record<string, typeof digests>);

    return (
      <div className="space-y-12">
        {Object.entries(grouped).map(([monthYear, items]) => (
          <section key={monthYear}>
            <h3 className="text-2xl font-serif font-bold mb-6 pb-2 border-b">{monthYear}</h3>
            <div className="space-y-4">
              {items.map(digest => {
                const dDate = new Date(digest.date);
                const dayStr = isNaN(dDate.getTime()) ? "" : format(dDate, "MMM d");
                
                return (
                  <Link key={digest.id} href={`/digest/${digest.id}`}>
                    <Card className="hover:shadow-md transition-shadow cursor-pointer border-border/50 group bg-card/50">
                      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-primary mb-2 flex items-center">
                            <Calendar className="w-4 h-4 mr-2" />
                            {dayStr}
                          </p>
                          <CardTitle className="font-serif text-2xl group-hover:text-primary transition-colors">
                            {digest.headline}
                          </CardTitle>
                        </div>
                        <div className="shrink-0 flex flex-col items-end gap-2">
                           <CategoryBadge category={digest.topCategory} />
                           <span className="text-xs text-muted-foreground font-medium bg-muted px-2 py-1 rounded">
                             {digest.articleCount} articles
                           </span>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-muted-foreground line-clamp-2">{digest.overview}</p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    );
  };

  const renderRecentArticles = () => {
    if (isLoadingArticles) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      );
    }

    if (!articles || articles.length === 0) return null;

    return (
      <div className="mt-20">
        <h2 className="text-3xl font-serif font-bold mb-8 flex items-center gap-3 border-b pb-4">
          <FileText className="h-6 w-6 text-primary" />
          Recent Articles
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {articles.map(article => (
            <div key={article.id} className="h-full">
              <ArticleCard article={article} />
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-12 md:py-16 max-w-5xl">
        <div className="mb-12">
          <h1 className="text-5xl font-serif font-black mb-4">Archive</h1>
          <p className="text-xl text-muted-foreground">Past editions of The AI Daily</p>
        </div>
        
        {renderDigests()}
        
        {renderRecentArticles()}
      </main>
      <Footer />
    </div>
  );
}
