import { CalendarDays, MapPin } from "lucide-react";
import { useApp } from "@/context/DataContext";
import type { EventItem } from "@/types";
import { formatDateShort } from "@/lib/format";
import { InnerPage } from "@/pages/public/InnerPage";

const eventLabels: Record<EventItem["status"], string> = {
  upcoming: "À venir",
  ongoing: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
};

function EventCard({ event }: { event: EventItem }) {
  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-card">
      {event.poster ? <img src={event.poster} alt={`Affiche — ${event.title}`} loading="lazy" decoding="async" className="h-48 w-full object-cover" /> : null}
      <div className="p-5">
        <span className="rounded-full bg-[#F4E9FA] px-2.5 py-1 text-[11px] font-bold text-[#6B2189]">{eventLabels[event.status]}</span>
        <h3 className="mt-3 text-[17px] font-bold leading-6 text-[#2A1238]">{event.title}</h3>
        <p className="mt-2 text-[14px] leading-6 text-ink-600">{event.description}</p>
        <div className="mt-4 space-y-2 border-t border-[#ECE7F0] pt-3 text-[13px] text-ink-500">
          <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-[#7A2C96]" /><time dateTime={event.date}>{formatDateShort(event.date)}</time>{event.time ? ` · ${event.time}` : ""}</p>
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-[#7A2C96]" />{[event.location, event.city].filter(Boolean).join(", ")}</p>
        </div>
      </div>
    </article>
  );
}

export function ActivitiesPage() {
  const { events, commissions, pages } = useApp();
  const activitiesPage = pages.items.find(
    (page) => page.slug === "activites" && page.published && !/^page-\d{3}$/.test(page.id),
  );
  const today = new Date().toISOString().slice(0, 10);
  const publicEvents = events.items.filter((event) => event.status !== "cancelled" && !/^evt-\d{3}$/.test(event.id));
  const upcomingEvents = publicEvents
    .filter((event) => (event.status === "upcoming" || event.status === "ongoing") && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const pastEvents = publicEvents
    .filter((event) => event.status === "completed" || event.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));
  const activeCommissions = commissions.items.filter((commission) => commission.status === "active" && !/^com-\d{3}$/.test(commission.id));

  return (
    <InnerPage
      title={activitiesPage?.title || "Nos activités"}
      intro={activitiesPage?.description || "Formations, événements, commissions et rencontres professionnelles pour faire progresser le secteur de l’hospitalité."}
    >
      {activitiesPage?.content ? (
        <p className="mb-7 max-w-3xl whitespace-pre-line text-[14px] leading-7 text-ink-600">{activitiesPage.content}</p>
      ) : null}
      <section id="evenements" aria-labelledby="upcoming-events-title">
        <h2 id="upcoming-events-title" className="mb-4 text-2xl font-bold text-[#341342]">Événements à venir</h2>
        {upcomingEvents.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{upcomingEvents.map((event) => <EventCard key={event.id} event={event} />)}</div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#DCCCE4] bg-white p-5 text-sm leading-6 text-ink-600">Aucun événement à venir n’a encore été validé et publié.</p>
        )}
      </section>
      <section id="evenements-passes" className="mt-10" aria-labelledby="past-events-title">
        <h2 id="past-events-title" className="mb-4 text-2xl font-bold text-[#341342]">Événements passés</h2>
        {pastEvents.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{pastEvents.map((event) => <EventCard key={event.id} event={event} />)}</div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#DCCCE4] bg-white p-5 text-sm leading-6 text-ink-600">Les événements passés apparaîtront ici après validation de leurs informations.</p>
        )}
      </section>
      <section id="commissions" className="mt-10" aria-labelledby="commissions-title">
        <h2 id="commissions-title" className="mb-4 text-2xl font-bold text-[#341342]">Commissions</h2>
        {activeCommissions.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeCommissions.map((commission) => (
              <article key={commission.id} className="rounded-2xl bg-white p-5 shadow-card">
                <h3 className="font-bold text-[#2A1238]">{commission.name}</h3>
                <p className="mt-2 text-[13px] leading-5 text-ink-600">{commission.description}</p>
                <p className="mt-3 text-[12px] font-medium text-[#7A2C96]">Présidence : {commission.president}</p>
              </article>
            ))}
          </div>
        ) : <p className="rounded-xl border border-dashed border-[#DCCCE4] bg-white p-5 text-sm leading-6 text-ink-600">Les informations sur les commissions seront publiées après validation.</p>}
      </section>
    </InnerPage>
  );
}
