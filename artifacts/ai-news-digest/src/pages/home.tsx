import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ThemeSection } from "@/components/ThemeSection";
import { StatsRail } from "@/components/StatsRail";
import { useGetTodayDigest, useRefreshDigest, getGetTodayDigestQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { RefreshCw, AlertCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function Home() {
  const { data: digest, isLoading, isError, error, refetch } = useGetTodayDigest();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const refreshMutation = useRefreshDigest({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTodayDigestQueryKey() });
        toast({
          title: "Digest Refreshed",
          description: "Successfully fetched latest articles.",
        });
      },
      onError: () => {
        toast({
          title: "Refresh Failed",
          description: "Could not refresh digest.",
          variant: "destructive",
        });
      }
    }
  });

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="space-y-12">
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-16 w-3/4" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="space-y-8">
            <Skeleton className="h-8 w-64" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </div>
      );
    }

    if (isError) {
      return (
        <Alert variant="destructive" className="max-w-2xl mx-auto mt-12">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error loading digest</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-4 items-start">
            <p>{error instanceof Error ? error.message : "An unknown error occurred"}</p>
            <Button variant="outline" onClick={() => refetch()} size="sm">Try Again</Button>
          </AlertDescription>
        </Alert>
      );
    }

    if (!digest || digest.articles.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-24 text-center px-4">
          <div className="bg-muted p-6 rounded-full mb-6">
            <RefreshCw className="h-12 w-12 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-serif font-bold mb-2">No Digest Today Yet</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            We haven't compiled today's AI news digest yet. Click refresh to generate it now.
          </p>
          <Button 
            size="lg" 
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            {refreshMutation.isPending ? "Generating Digest..." : "Generate Today's Digest"}
          </Button>
        </div>
      );
    }

    const digestDate = new Date(digest.date);
    const dateFormatted = isNaN(digestDate.getTime()) ? "" : format(digestDate, "EEEE, MMMM d, yyyy");

    return (
      <>
        <div className="mb-16 border-b pb-12">
          <p className="text-primary font-bold uppercase tracking-widest text-sm mb-4">
            {dateFormatted}
          </p>
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-serif font-black leading-[1.1] tracking-tight mb-8 text-foreground">
            {digest.headline}
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed max-w-4xl font-serif">
            {digest.overview}
          </p>
        </div>

        <div className="space-y-16">
          {digest.themes.map(theme => {
            const themeArticles = digest.articles.filter(a => theme.articleIds.includes(a.id));
            return (
              <ThemeSection key={theme.title} theme={theme} articles={themeArticles} />
            );
          })}
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col lg:flex-row gap-12">
        <div className="flex-grow lg:w-2/3 lg:pr-8">
          {renderContent()}
        </div>
        <aside className="lg:w-1/3 lg:max-w-md lg:border-l lg:pl-12 shrink-0">
          <StatsRail />
        </aside>
      </main>
      <Footer />
    </div>
  );
}
