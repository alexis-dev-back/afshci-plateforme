import { useApp } from "@/context/DataContext";
import { InnerPage } from "@/pages/public/InnerPage";

function PageContent({ content }: { content: string }) {
  return (
    <div className="mt-3 space-y-4 text-justify text-[15px] leading-7 text-ink-600">
      {content.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>)}
    </div>
  );
}

export function AboutPage() {
  const { pages } = useApp();
  const verifiedPages = pages.items.filter((page) => page.published && !/^page-\d{3}$/.test(page.id));
  const presentation = verifiedPages.find((page) => page.slug === "presentation");
  const governance = verifiedPages.find((page) => page.slug === "gouvernance");
  const missions = verifiedPages.find((page) => page.slug === "missions");
  const president = verifiedPages.find((page) => page.slug === "mot-de-la-presidente");
  const hasContent = Boolean(presentation || governance || missions || president);

  return (
    <InnerPage
      title={presentation?.title || "À propos de l’AFSHCI"}
      intro={presentation?.description || "L’Association des Femmes du Secteur Hôtelier de Côte d’Ivoire œuvre à fédérer et valoriser les professionnelles de l’hospitalité."}
    >
      {hasContent ? (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {presentation ? (
            <article className="rounded-2xl bg-white p-6 shadow-card lg:col-span-2">
              {presentation.image ? <img src={presentation.image} alt="Illustration de la présentation de l’AFSHCI" loading="lazy" className="mb-6 max-h-[420px] w-full rounded-xl object-cover" /> : null}
              <h2 className="text-2xl font-bold text-[#341342]">Présentation</h2>
              <PageContent content={presentation.content} />
            </article>
          ) : null}
          {missions ? (
            <article className="rounded-2xl bg-white p-6 shadow-card">
              <h2 className="text-xl font-bold text-[#6B2189]">{missions.title}</h2>
              <PageContent content={missions.content} />
            </article>
          ) : null}
          {governance ? (
            <article id="gouvernance" className="rounded-2xl bg-white p-6 shadow-card">
              <h2 className="text-xl font-bold text-[#6B2189]">{governance.title}</h2>
              <PageContent content={governance.content} />
            </article>
          ) : null}
          {president ? (
            <article id="presidente" className="rounded-2xl bg-white p-6 shadow-card lg:col-span-2">
              {president.image ? <img src={president.image} alt="Portrait officiel de la présidente de l’AFSHCI" loading="lazy" className="mb-5 h-32 w-32 rounded-full object-cover" /> : null}
              <h2 className="text-xl font-bold text-[#6B2189]">Mot de la présidente</h2>
              <PageContent content={president.content} />
            </article>
          ) : null}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#DCCCE4] bg-white p-7 sm:p-9">
          <h2 className="text-xl font-bold text-[#341342]">Notre histoire, notre mission et notre gouvernance</h2>
          <p className="mt-3 max-w-3xl text-[15px] leading-7 text-ink-600">
            Ces contenus seront publiés ici dès validation par l’association. Les textes et identités présents dans les données de démonstration ne sont pas présentés comme des informations officielles.
          </p>
          <ul className="mt-5 grid gap-3 text-sm text-ink-700 sm:grid-cols-2">
            <li className="rounded-lg bg-[#F8F4FA] p-4">Historique et repères institutionnels</li>
            <li className="rounded-lg bg-[#F8F4FA] p-4">Mission, vision et valeurs approuvées</li>
            <li className="rounded-lg bg-[#F8F4FA] p-4">Composition officielle de la gouvernance</li>
            <li className="rounded-lg bg-[#F8F4FA] p-4">Mot et portrait officiel de la présidente</li>
          </ul>
        </div>
      )}
    </InnerPage>
  );
}
