import { Link } from "wouter";
import { Article } from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { CategoryBadge } from "./CategoryBadge";
import { MessageSquare, Clock, ArrowUpRight } from "lucide-react";

interface ArticleCardProps {
  article: Article;
}

export function ArticleCard({ article }: ArticleCardProps) {
  const publishedDate = new Date(article.publishedAt);
  const timeAgo = isNaN(publishedDate.getTime()) ? "" : formatDistanceToNow(publishedDate, { addSuffix: true });

  return (
    <Card className="h-full flex flex-col hover:shadow-md transition-shadow duration-200 border-border/50 bg-card/50">
      <CardHeader className="pb-3 flex-none">
        <div className="flex justify-between items-start mb-2 gap-4">
          <CategoryBadge category={article.category} />
          <div className="flex items-center text-xs text-muted-foreground gap-3">
            {timeAgo && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {timeAgo}</span>}
          </div>
        </div>
        <CardTitle className="font-serif text-xl leading-tight line-clamp-2">
          <Link href={`/article/${article.id}`}>
            <span className="hover:text-primary transition-colors cursor-pointer">{article.title}</span>
          </Link>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="flex-grow">
        <p className="text-muted-foreground text-sm line-clamp-3 mb-4">
          {article.summary}
        </p>
        <div className="flex flex-wrap gap-2">
          {article.tags.slice(0, 3).map(tag => (
            <span key={tag} className="text-xs bg-muted px-2 py-1 rounded-md text-muted-foreground">
              {tag}
            </span>
          ))}
        </div>
      </CardContent>
      
      <CardFooter className="pt-0 flex justify-between items-center text-sm text-muted-foreground border-t border-border/10 mt-4 pb-4 px-6 flex-none">
        <div className="flex items-center gap-2 font-medium text-foreground/80">
          <span>{article.source}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" /> {article.score}
          </span>
          {article.commentsCount > 0 && (
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3 h-3" /> {article.commentsCount}
            </span>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
