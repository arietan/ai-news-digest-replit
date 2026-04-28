import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useRefreshDigest, getGetTodayDigestQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { RefreshCw } from "lucide-react";

export function Header() {
  const [location] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const refreshMutation = useRefreshDigest({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTodayDigestQueryKey() });
        toast({
          title: "Digest Refreshed",
          description: "We've pulled the latest AI news for you.",
        });
      },
      onError: () => {
        toast({
          title: "Refresh Failed",
          description: "Could not refresh the digest. Please try again.",
          variant: "destructive",
        });
      }
    }
  });

  const isHome = location === "/";

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center space-x-2">
            <span className="font-serif text-2xl font-bold tracking-tight text-primary">The AI Daily</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link href="/">
              <span className={`transition-colors hover:text-foreground/80 ${location === "/" ? "text-foreground" : "text-foreground/60"}`}>
                Today
              </span>
            </Link>
            <Link href="/archive">
              <span className={`transition-colors hover:text-foreground/80 ${location === "/archive" ? "text-foreground" : "text-foreground/60"}`}>
                Archive
              </span>
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          {isHome && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => refreshMutation.mutate()}
              disabled={refreshMutation.isPending}
              className="hidden sm:flex"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${refreshMutation.isPending ? "animate-spin" : ""}`} />
              {refreshMutation.isPending ? "Refreshing..." : "Refresh"}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
