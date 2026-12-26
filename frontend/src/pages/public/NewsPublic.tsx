import { useMemo, useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import { slugify } from "@/lib/slug";
import { useSearchParams } from "react-router-dom";
import { useApp } from "@/context/DataContext";
import { formatDateShort } from "@/lib/format";
import { InnerPage } from "@/pages/public/InnerPage";

export function NewsPublicPage() {
  const { news } = useApp();
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim().toLocaleLowerCase("fr");
  const [category, setCategory] = useState("");
  const categories = [...new Set(news.items.filter((item) => item.status === "published" && !/^news-\d{3}$/.test(item.id)).map((item) => item.category))].sort((a, b) => a.localeCompare(b, "fr"));
  const articles = useMemo(
    () =>
      news.items
        .filter((article) => article.status === "published" && !/^news-\d{3}$/.test(article.id))
        .filter(
          (article) =>
            (!query || `${article.title} ${article.summary} ${article.category}`.toLocaleLowerCase("fr").includes(query)) &&
            (!category || article.category === category),
        )
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    [news.items, query, category],
  );

  return (
    <InnerPage
      title="Actualités"
      intro="Suivez la vie de l’association, les formations et les tendances du secteur hôtelier."
    >
      {categories.length > 0 ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-500">Filtrer les publications par rubrique</p>
          <label>
            <span className="sr-only">Catégorie des actualités</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 min-w-[220px] rounded-lg border border-[#E5DDE9] bg-white px-3 text-sm text-[#3B3145] focus:border-[#7A2C96] focus:ring-2 focus:ring-[#7A2C96]/15">
              <option value="">Toutes les rubriques</option>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>
      ) : null}
      {articles.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((item) => (
            <article key={item.id} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-raised">
              {item.cover ? <img src={item.cover} alt={item.title} loading="lazy" decoding="async" className="h-48 w-full object-cover" /> : null}
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[12px] font-semibold uppercase tracking-wide text-[#6B2189]">{item.category}</p>
                <h2 className="mt-2 text-[18px] font-bold leading-[1.3] text-[#2A1238]">{item.title}</h2>
                <p className="mt-2 flex-1 text-[14px] leading-[22px] text-ink-600">{item.summary}</p>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#ECE7F0] pt-3 text-[13px] text-ink-500">
                  <time className="flex items-center gap-2" dateTime={item.publishedAt}>
                    <CalendarDays className="h-4 w-4" /> {formatDateShort(item.publishedAt)}
                  </time>
                  <Link to={`/actualites/${slugify(item.title)}-${item.id}`} className="inline-flex shrink-0 items-center gap-1 font-bold text-[#6B2189] hover:underline">
                    Lire <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-8 text-center shadow-card">
          <h2 className="font-bold text-[#2A1238]">Aucune actualité trouvée</h2>
          <p className="mt-2 text-sm text-ink-500">Essayez une autre recherche ou revenez bientôt.</p>
        </div>
      )}
    </InnerPage>
  );
}
