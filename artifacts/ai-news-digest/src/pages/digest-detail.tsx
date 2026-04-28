import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ThemeSection } from "@/components/ThemeSection";
import { StatsRail } from "@/components/StatsRail";
import { useGetDigest, getGetDigestQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { useParams, Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, ArrowLeft } from "lucide-react";

export default function DigestDetail() {
  const params = useParams();
  const digestId = params.digestId;

  const { data: digest, isLoading, isError } = useGetDigest(digestId || "", {
    query: {
      enabled: !!digestId,
      queryKey: getGetDigestQueryKey(digestId || "")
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

    if (isError || !digest) {
      return (
        <Alert variant="destructive" className="max-w-2xl mx-auto mt-12">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Digest Not Found</AlertTitle>
          <AlertDescription className="mt-2">
            <p>Could not load the requested digest.</p>
            <Link href="/archive" className="mt-4 inline-flex items-center text-sm font-medium hover:underline">
              <ArrowLeft className="mr-2 h-4 w-4" /> Return to Archive
            </Link>
          </AlertDescription>
        </Alert>
      );
    }

    const digestDate = new Date(digest.date);
    const dateFormatted = isNaN(digestDate.getTime()) ? "" : format(digestDate, "EEEE, MMMM d, yyyy");

    return (
      <>
        <div className="mb-10">
          <Link href="/archive">
            <span className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors cursor-pointer mb-8 font-medium">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back to archive
            </span>
          </Link>
        </div>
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
