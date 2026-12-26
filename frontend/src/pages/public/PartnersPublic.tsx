import { ExternalLink } from "lucide-react";
import { useApp } from "@/context/DataContext";
import { InnerPage } from "@/pages/public/InnerPage";

export function PartnersPublicPage() {
  const { partners, pages } = useApp();
  const partnersPage = pages.items.find(
    (page) => page.slug === "partenaires" && page.published && !/^page-\d{3}$/.test(page.id),
  );
  const visiblePartners = partners.items.filter(
    (partner) => partner.active && !/^part-\d{3}$/.test(partner.id),
  );

  return (
    <InnerPage
      title={partnersPage?.title || "Partenaires"}
      intro={partnersPage?.description || "Des collaborations stratégiques avec les établissements, les institutions et les acteurs du tourisme."}
    >
      {partnersPage?.content ? (
        <p className="mb-7 max-w-3xl whitespace-pre-line text-[14px] leading-7 text-ink-600">{partnersPage.content}</p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visiblePartners.map((partner) => (
          <article key={partner.id} className="flex min-h-[190px] flex-col items-center rounded-2xl bg-white p-6 text-center shadow-card">
            {partner.logo ? (
              <img src={partner.logo} alt={`Logo ${partner.name}`} loading="lazy" decoding="async" className="h-14 w-32 object-contain" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F4E9FA] text-lg font-extrabold text-[#6B2189]">
                {partner.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("")}
              </span>
            )}
            <h2 className="mt-4 text-[15px] font-semibold text-[#2A1238]">{partner.name}</h2>
            <p className="mt-2 text-[12px] leading-5 text-ink-500">{partner.description}</p>
            {partner.website ? (
              <a href={partner.website} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-1 pt-4 text-[11px] font-semibold text-[#6B2189] hover:text-[#451258]">
                Visiter le site <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </article>
        ))}
      </div>
      {visiblePartners.length === 0 ? <p className="rounded-xl bg-white p-5 text-sm text-ink-500">Les partenaires seront bientôt présentés ici.</p> : null}
    </InnerPage>
  );
}
