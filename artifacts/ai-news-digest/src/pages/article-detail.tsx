import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useGetArticle, getGetArticleQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { format } from "date-fns";
import { CategoryBadge } from "@/components/CategoryBadge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ExternalLink, ArrowLeft, MessageSquare, Clock, AlertCircle } from "lucide-react";

export default function ArticleDetail() {
  const params = useParams();
  const articleId = params.articleId;

  const { data: article, isLoading, isError } = useGetArticle(articleId || "", {
    query: {
      enabled: !!articleId,
      queryKey: getGetArticleQueryKey(articleId || "")
    }
  });

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="max-w-3xl mx-auto space-y-8">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-4/5" />
          <div className="flex gap-4">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="h-[200px] w-full" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-full" />
          </div>
        </div>
      );
    }

    if (isError || !article) {
      return (
        <Alert variant="destructive" className="max-w-2xl mx-auto mt-12">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Article Not Found</AlertTitle>
          <AlertDescription className="mt-2">
            <p>Could not load the article details.</p>
            <Link href="/" className="mt-4 inline-flex items-center text-sm font-medium hover:underline">
              <ArrowLeft className="mr-2 h-4 w-4" /> Return Home
            </Link>
          </AlertDescription>
        </Alert>
      );
    }

    const publishedDate = new Date(article.publishedAt);
    const dateFormatted = isNaN(publishedDate.getTime()) ? "" : format(publishedDate, "MMMM d, yyyy");

    return (
      <article className="max-w-3xl mx-auto bg-card px-6 py-12 md:p-16 border shadow-sm">
        <div className="mb-10">
          <Link href="/">
            <span className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors cursor-pointer mb-8 font-medium">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to digest
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-6">
            <CategoryBadge category={article.category} />
            <span className="text-muted-foreground flex items-center text-sm">
              <Clock className="mr-1 h-3 w-3" /> {article.readTimeMinutes} min read
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-serif font-bold leading-tight text-foreground mb-6">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground border-y py-4 mb-8">
            {article.author && (
              <span className="font-medium text-foreground">By {article.author}</span>
            )}
            <span className="font-medium">{article.source}</span>
            {dateFormatted && <span>{dateFormatted}</span>}
            <div className="ml-auto flex gap-4">
              <span>{article.score} points</span>
              {article.commentsCount > 0 && (
                <span className="flex items-center">
                  <MessageSquare className="mr-1 h-4 w-4" /> {article.commentsCount}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-8">
            {article.tags.map(tag => (
              <span key={tag} className="text-xs bg-muted/50 px-2.5 py-1 text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>

          <div className="prose prose-lg dark:prose-invert max-w-none">
            <p className="lead text-xl text-foreground/90 font-serif leading-relaxed">
              {article.summary}
            </p>
            
            {article.keyPoints && article.keyPoints.length > 0 && (
              <div className="my-10 bg-muted/30 border-l-4 border-primary p-6">
                <h3 className="text-xl font-serif font-bold mb-4 mt-0">Key Points</h3>
                <ul className="space-y-3 mb-0">
                  {article.keyPoints.map((point, i) => (
                    <li key={i} className="text-foreground/80">{point}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-12 flex flex-col sm:flex-row gap-4 pt-8 border-t">
            <Button asChild size="lg" className="font-medium">
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                Read original article <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
            {article.commentsUrl && (
              <Button asChild variant="outline" size="lg">
                <a href={article.commentsUrl} target="_blank" rel="noopener noreferrer">
                  View Discussion <MessageSquare className="ml-2 h-4 w-4" />
                </a>
              </Button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 md:py-12">
        {renderContent()}
      </main>
      <Footer />
    </div>
  );
}
