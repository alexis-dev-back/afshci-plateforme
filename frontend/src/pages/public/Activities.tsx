import { useState } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { useApp } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/services/api";
import type { EventItem } from "@/types";
import { formatDateShort } from "@/lib/format";
import { InnerPage } from "@/pages/public/InnerPage";

const eventLabels: Record<EventItem["status"], string> = {
  upcoming: "À venir",
  ongoing: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
};

function EventCard({ event, onRegister, allowRegistration = true }: { event: EventItem; onRegister: (event: EventItem) => void; allowRegistration?: boolean }) {
  const full = event.capacity > 0 && event.registered >= event.capacity;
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
        {allowRegistration ? (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#ECE7F0] pt-3">
            <span className="text-[11px] text-ink-400">{event.capacity > 0 ? `${event.registered} / ${event.capacity} places` : "Inscriptions ouvertes"}</span>
            <Button size="sm" disabled={full} onClick={() => onRegister(event)}>{full ? "Complet" : "S'inscrire"}</Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function ActivitiesPage() {
  const { events, commissions, pages, refreshData } = useApp();
  const toast = useToast();
  const [registering, setRegistering] = useState<EventItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [registration, setRegistration] = useState({ firstName: "", lastName: "", email: "", phone: "" });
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

  async function submitRegistration() {
    if (!registering) return;
    if (!consent) {
      toast.error("Consentement requis", "Veuillez accepter le traitement des données nécessaires à l'inscription.");
      return;
    }
    setSubmitting(true);
    try {
      await api.createEventRegistration({
        eventId: registering.id,
        ...registration,
        consent,
      });
      await refreshData();
      toast.success("Inscription enregistrée", "Votre demande d'inscription à l'événement a bien été reçue.");
      setRegistering(null);
      setRegistration({ firstName: "", lastName: "", email: "", phone: "" });
      setConsent(false);
    } catch (error) {
      toast.error("Inscription impossible", error instanceof ApiError ? error.message : "Le serveur n'a pas pu enregistrer votre inscription.");
    } finally {
      setSubmitting(false);
    }
  }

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
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{upcomingEvents.map((event) => <EventCard key={event.id} event={event} onRegister={setRegistering} />)}</div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#DCCCE4] bg-white p-5 text-sm leading-6 text-ink-600">Aucun événement à venir n’a encore été validé et publié.</p>
        )}
      </section>
      <section id="evenements-passes" className="mt-10" aria-labelledby="past-events-title">
        <h2 id="past-events-title" className="mb-4 text-2xl font-bold text-[#341342]">Événements passés</h2>
        {pastEvents.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{pastEvents.map((event) => <EventCard key={event.id} event={event} onRegister={setRegistering} allowRegistration={false} />)}</div>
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
      <Modal
        open={Boolean(registering)}
        onClose={() => setRegistering(null)}
        title="Inscription à un événement"
        description={registering?.title}
        footer={
          <>
            <Button variant="outline" onClick={() => setRegistering(null)}>Annuler</Button>
            <Button variant="gold" onClick={() => void submitRegistration()} loading={submitting}>Confirmer l'inscription</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Prénom" required value={registration.firstName} onChange={(event) => setRegistration((form) => ({ ...form, firstName: event.target.value }))} />
            <Input label="Nom" required value={registration.lastName} onChange={(event) => setRegistration((form) => ({ ...form, lastName: event.target.value }))} />
          </div>
          <Input label="Adresse e-mail" type="email" required value={registration.email} onChange={(event) => setRegistration((form) => ({ ...form, email: event.target.value }))} />
          <Input label="Téléphone" type="tel" value={registration.phone} onChange={(event) => setRegistration((form) => ({ ...form, phone: event.target.value }))} />
          <label className="flex items-start gap-2 rounded-lg border border-ink-100 bg-ink-50/60 p-3 text-xs leading-5 text-ink-600">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1" />
            J'accepte que les informations fournies soient utilisées par l'AFSHCI pour gérer mon inscription à cet événement et son suivi.
          </label>
          <p className="text-[10px] leading-4 text-ink-400">Aucun paiement ni message automatique n'est déclenché par cette inscription.</p>
        </div>
      </Modal>
    </InnerPage>
  );
}
