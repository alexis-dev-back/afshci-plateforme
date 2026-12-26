import { FileText } from "lucide-react";
import { useApp } from "@/context/DataContext";
import { InnerPage } from "@/pages/public/InnerPage";

export function ResourcesPage() {
  const { documents, faqs } = useApp();
  const publicDocuments = documents.items.filter(
    (document) => document.published && !/^doc-\d{3}$/.test(document.id),
  );
  const publicFaqs = faqs.items
    .filter((faq) => faq.published && !/^faq-\d{3}$/.test(faq.id))
    .sort((a, b) => a.order - b.order);

  return (
    <InnerPage
      title="Ressources"
      intro="Documents, rapports et réponses utiles pour les membres et les professionnelles du secteur."
    >
      <section>
        <h2 className="mb-4 text-xl font-bold text-[#6B2189]">Documents</h2>
        {publicDocuments.length ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {publicDocuments.map((document) => (
              <article key={document.id} className="flex items-start gap-3 rounded-2xl bg-white p-5 shadow-card">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4E9FA] text-[#6B2189]"><FileText className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-[14px] font-semibold text-[#2A1238]">{document.name}</h3>
                  <p className="mt-1 text-[11px] text-ink-500">{document.category} · {document.type} · {document.size}</p>
                  <p className="mt-1 text-[11px] text-ink-400">{document.downloads} téléchargements</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-white p-5 text-sm text-ink-500">Aucun document public n’est disponible pour le moment.</p>
        )}
      </section>
      <section id="faq" className="mt-10">
        <h2 className="mb-4 text-xl font-bold text-[#6B2189]">Questions fréquentes</h2>
        {publicFaqs.length ? (
          <div className="space-y-3">
            {publicFaqs.map((faq) => (
              <details key={faq.id} className="group rounded-xl bg-white p-5 shadow-card">
                <summary className="cursor-pointer list-none pr-6 text-[14px] font-semibold text-[#2A1238] marker:hidden">
                  {faq.question}
                </summary>
                <p className="mt-3 whitespace-pre-line text-[13px] leading-6 text-ink-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-white p-5 text-sm text-ink-500">Les réponses aux questions courantes seront ajoutées ici.</p>
        )}
      </section>
    </InnerPage>
  );
}
