import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useApp } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { InnerPage } from "@/pages/public/InnerPage";
import { api } from "@/services/api";

interface ApplicationForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  function: string;
  city: string;
  message: string;
}

const emptyForm: ApplicationForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  company: "",
  function: "",
  city: "",
  message: "",
};

export function JoinPage() {
  const { applications } = useApp();
  const toast = useToast();
  const [form, setForm] = useState<ApplicationForm>(emptyForm);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  function update<K extends keyof ApplicationForm>(key: K, value: ApplicationForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitError("");
    setSubmitting(true);
    try {
      // Le serveur valide les champs, fixe le statut « pending » et horodate la demande.
      const saved = await api.createApplication({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        company: form.company.trim(),
        function: form.function.trim(),
        city: form.city.trim(),
        message: form.message.trim(),
        consent: privacyAccepted,
      });
      applications.replace([saved, ...applications.items]);
      toast.success(
        "Demande envoyée",
        "Votre demande d’adhésion a bien été enregistrée. L’équipe AFSHCI reviendra vers vous.",
      );
      setForm(emptyForm);
      setPrivacyAccepted(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Votre demande n’a pas pu être envoyée. Réessayez.";
      setSubmitError(message);
      toast.error("Envoi impossible", message);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = "mt-1 h-11 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <InnerPage
      title="Adhérer"
      intro="Rejoignez un réseau de professionnelles engagées pour l’excellence de l’hôtellerie ivoirienne."
    >
      <form onSubmit={submit} className="mx-auto max-w-2xl space-y-5 rounded-2xl border-t-[3px] border-[#4B0F5F] bg-white p-6 shadow-card sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-ink-800">
            Prénom *
            <input required autoComplete="given-name" value={form.firstName} onChange={(event) => update("firstName", event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-ink-800">
            Nom *
            <input required autoComplete="family-name" value={form.lastName} onChange={(event) => update("lastName", event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-ink-800">
            E-mail *
            <input required type="email" autoComplete="email" value={form.email} onChange={(event) => update("email", event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-ink-800">
            Téléphone *
            <input required type="tel" autoComplete="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-ink-800">
            Établissement *
            <input required autoComplete="organization" value={form.company} onChange={(event) => update("company", event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-ink-800">
            Fonction *
            <input required value={form.function} onChange={(event) => update("function", event.target.value)} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-ink-800 sm:col-span-2">
            Ville *
            <input required autoComplete="address-level2" value={form.city} onChange={(event) => update("city", event.target.value)} className={fieldClass} />
          </label>
        </div>
        <label className="block text-sm font-medium text-ink-800">
          Présentez brièvement votre démarche
          <textarea value={form.message} onChange={(event) => update("message", event.target.value)} rows={4} className="mt-1 w-full rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100" />
        </label>
        <label className="flex items-start gap-2 text-xs leading-5 text-ink-600">
          <input
            type="checkbox"
            required
            checked={privacyAccepted}
            onChange={(event) => setPrivacyAccepted(event.target.checked)}
            className="mt-1 h-4 w-4 accent-[#6B2189]"
          />
          <span>
            J’accepte que les informations soient utilisées pour traiter ma demande d’adhésion. Consultez la{" "}
            <Link to="/politique-confidentialite" className="font-semibold text-[#6B2189] underline">politique de confidentialité</Link>.
          </span>
        </label>
        <p className="text-xs leading-5 text-ink-500">Les champs marqués d’un astérisque sont obligatoires. Votre demande est transmise de façon sécurisée au secrétariat de l’AFSHCI et conservée le temps de son traitement.</p>
        {submitError ? (
          <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs leading-5 text-red-700">{submitError}</p>
        ) : null}
        <button type="submit" disabled={submitting} className="btn-shine h-12 w-full bg-[#4B0F5F] px-6 text-[14px] font-extrabold uppercase tracking-[0.08em] text-white transition duration-300 hover:bg-[#2A0B3B] active:scale-[0.99] disabled:cursor-wait disabled:opacity-70">
          {submitting ? "Envoi en cours…" : "Envoyer ma demande"}
        </button>
      </form>
    </InnerPage>
  );
}
