import { ArrowLeft, CalendarDays, UserRound } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Seo } from "@/components/public/Seo";
import { useApp } from "@/context/DataContext";
import { formatDateShort } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { InnerPage } from "@/pages/public/InnerPage";

export function NewsArticlePage() {
  const { slug = "" } = useParams();
  const { news } = useApp();
  const article = news.items.find(
    (item) => item.status === "published" && !/^news-\d{3}$/.test(item.id) && `${slugify(item.title)}-${item.id}` === slug,
  );

  if (!article) {
    return (
      <InnerPage title="Actualité introuvable" intro="Cette publication n’existe pas ou n’est pas disponible publiquement.">
        <Link to="/actualites" className="inline-flex items-center gap-2 font-semibold text-[#6B2189] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Retour aux actualités
        </Link>
      </InnerPage>
    );
  }

  return (
    <article className="bg-[#F7F4F8]">
      <Seo title={article.title} description={article.summary} image={article.cover} type="article" />
      <header className="bg-[#6B2189] py-10 text-white sm:py-14">
        <div className="mx-auto max-w-[920px] px-5 lg:px-6">
          <Link to="/actualites" className="inline-flex items-center gap-2 text-sm font-semibold text-white/85 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Toutes les actualités
          </Link>
          <p className="mt-7 text-xs font-bold uppercase tracking-[0.14em] text-[#F1C45A]">{article.category}</p>
          <h1 className="mt-3 text-balance text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">{article.title}</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-white/85">{article.summary}</p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80">
            <time className="inline-flex items-center gap-2" dateTime={article.publishedAt}>
              <CalendarDays className="h-4 w-4 text-[#F1C45A]" /> {formatDateShort(article.publishedAt)}
            </time>
            {article.author ? <span className="inline-flex items-center gap-2"><UserRound className="h-4 w-4 text-[#F1C45A]" /> {article.author}</span> : null}
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[920px] px-5 py-8 sm:py-12 lg:px-6">
        <div className="overflow-hidden rounded-2xl bg-white shadow-card">
          {article.cover ? <img src={article.cover} alt={article.title} className="max-h-[520px] w-full object-cover" /> : null}
          <div className="px-5 py-7 sm:px-10 sm:py-10">
            <div className="space-y-5 text-[15px] leading-8 text-[#4D465C] sm:text-base">
              {article.content.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}
            </div>
            <Link to="/actualites" className="mt-9 inline-flex items-center gap-2 text-sm font-bold text-[#6B2189] hover:underline">
              <ArrowLeft className="h-4 w-4" /> Revenir aux actualités
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
