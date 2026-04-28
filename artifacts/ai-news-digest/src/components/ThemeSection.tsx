import { ArticleCard } from "./ArticleCard";
import { Article, DigestTheme } from "@workspace/api-client-react";
import { motion } from "framer-motion";

interface ThemeSectionProps {
  theme: DigestTheme;
  articles: Article[];
}

export function ThemeSection({ theme, articles }: ThemeSectionProps) {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  if (articles.length === 0) return null;

  return (
    <section className="mb-16">
      <div className="mb-8 border-b pb-4">
        <h2 className="text-3xl font-serif font-bold text-foreground mb-3">{theme.title}</h2>
        <p className="text-muted-foreground text-lg max-w-3xl">{theme.description}</p>
      </div>
      
      <motion.div 
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-100px" }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {articles.map(article => (
          <motion.div key={article.id} variants={item} className="h-full">
            <ArticleCard article={article} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
