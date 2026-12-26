import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, UsersRound } from "lucide-react";
import { useApp } from "@/context/DataContext";
import { InnerPage } from "@/pages/public/InnerPage";

const fieldClass = "h-11 w-full rounded-lg border border-[#E5DDE9] bg-white px-3 text-sm text-[#3B3145] outline-none transition placeholder:text-[#9A8EA2] focus:border-[#7A2C96] focus:ring-2 focus:ring-[#7A2C96]/15";

export function MembersPublicPage() {
  const { members } = useApp();
  const [nameQuery, setNameQuery] = useState("");
  const [functionFilter, setFunctionFilter] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");

  const publicMembers = useMemo(
    () => members.items.filter(
      (member) =>
        member.status === "active" &&
        member.publicProfile === true &&
        !member.email.toLowerCase().endsWith("@example.ci"),
    ),
    [members.items],
  );
  const functions = [...new Set(publicMembers.map((member) => member.function).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const companies = [...new Set(publicMembers.map((member) => member.company).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const cities = [...new Set(publicMembers.map((member) => member.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  const filtered = publicMembers.filter((member) => {
    const name = `${member.firstName} ${member.lastName}`.toLocaleLowerCase("fr");
    return (
      (!nameQuery || name.includes(nameQuery.trim().toLocaleLowerCase("fr"))) &&
      (!functionFilter || member.function === functionFilter) &&
      (!companyFilter || member.company === companyFilter) &&
      (!cityFilter || member.city === cityFilter)
    );
  });

  return (
    <InnerPage
      title="Nos membres"
      intro="Découvrez les professionnelles qui ont choisi de rendre leur profil visible au sein du réseau AFSHCI."
    >
      <section aria-label="Recherche dans l’annuaire" className="rounded-2xl border border-[#ECE5F0] bg-white p-4 shadow-card sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative block">
            <span className="sr-only">Rechercher par nom</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A7A95]" />
            <input className={`${fieldClass} pl-9`} type="search" value={nameQuery} onChange={(event) => setNameQuery(event.target.value)} placeholder="Nom ou prénom" />
          </label>
          <label>
            <span className="sr-only">Filtrer par fonction</span>
            <select className={fieldClass} value={functionFilter} onChange={(event) => setFunctionFilter(event.target.value)}>
              <option value="">Toutes les fonctions</option>
              {functions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrer par établissement</span>
            <select className={fieldClass} value={companyFilter} onChange={(event) => setCompanyFilter(event.target.value)}>
              <option value="">Tous les établissements</option>
              {companies.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrer par ville</span>
            <select className={fieldClass} value={cityFilter} onChange={(event) => setCityFilter(event.target.value)}>
              <option value="">Toutes les villes</option>
              {cities.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>
      </section>

      {filtered.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => (
            <article key={member.id} className="flex h-full flex-col rounded-2xl border border-[#ECE5F0] bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-raised">
              <div className="flex items-center gap-4">
                {member.avatar ? (
                  <img src={member.avatar} alt={`Portrait de ${member.firstName} ${member.lastName}`} loading="lazy" decoding="async" className="h-16 w-16 shrink-0 rounded-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#F4EAF8] text-lg font-bold text-[#6B2189]">
                    {member.firstName.charAt(0)}{member.lastName.charAt(0)}
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="truncate text-[17px] font-bold text-[#341342]">{member.firstName} {member.lastName}</h2>
                  <p className="mt-1 text-[13px] font-medium text-[#7A2C96]">{member.function}</p>
                </div>
              </div>
              <p className="mt-4 flex-1 text-[13px] leading-6 text-[#655A6E]">{member.bio || "Professionnelle membre du réseau AFSHCI."}</p>
              <div className="mt-4 border-t border-[#EEE8F2] pt-3 text-[12px] leading-5 text-[#75697D]">
                <p className="font-semibold text-[#4D4055]">{member.company}</p>
                <p>{member.city}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-[#DCCCE4] bg-white px-6 py-10 text-center">
          <UsersRound className="mx-auto h-9 w-9 text-[#7A2C96]" />
          <h2 className="mt-3 text-lg font-bold text-[#341342]">Aucun profil public pour le moment</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#655A6E]">
            Les fiches de démonstration restent privées. Les profils n’apparaîtront ici qu’après validation des informations et de l’autorisation de publication.
          </p>
          <Link to="/adherer" className="mt-5 inline-flex h-10 items-center rounded-md bg-[#E2B34A] px-4 text-sm font-bold text-[#432808] hover:bg-[#EFC55E]">
            Rejoindre le réseau
          </Link>
        </div>
      )}
      <p className="mt-5 text-center text-xs text-[#75697D]">{filtered.length} profil{filtered.length > 1 ? "s" : ""} public{filtered.length > 1 ? "s" : ""}</p>
    </InnerPage>
  );
}
