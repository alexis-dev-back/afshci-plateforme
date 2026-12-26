import { Link } from "react-router-dom";
import { InnerPage } from "@/pages/public/InnerPage";

export function PrivacyPage() {
  return (
    <InnerPage
      title="Politique de confidentialité"
      intro="Information de confidentialité — site de l’AFSHCI."
    >
      <article className="space-y-7 rounded-2xl bg-white p-6 shadow-card sm:p-8">
        <section>
          <h2 className="text-lg font-bold text-[#341342]">Fonctionnement actuel</h2>
          <p className="mt-2 text-sm leading-7 text-ink-600">
            Les données saisies dans les formulaires (demandes d’adhésion, inscriptions à la newsletter) et les contenus gérés dans l’espace d’administration sont enregistrés dans une base de données sécurisée hébergée pour le compte de l’AFSHCI. Ils sont accessibles aux seuls administrateurs autorisés depuis leur espace de gestion et ne sont plus stockés dans le navigateur.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#341342]">Newsletter</h2>
          <p className="mt-2 text-sm leading-7 text-ink-600">
            Les inscriptions à la newsletter (adresse e-mail ou numéro WhatsApp) sont enregistrées dans la base de données pour recueillir votre consentement et permettre à l’AFSHCI de vous adresser ses actualités. Aucun envoi automatique d’e-mail ou de message WhatsApp n’est effectué à ce jour. Avant l’activation d’un service d’e-mailing ou d’une API WhatsApp Business, le responsable du traitement, les finalités, la durée de conservation et les modalités de désinscription devront être précisés.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#341342]">Vos droits</h2>
          <p className="mt-2 text-sm leading-7 text-ink-600">
            Vous pouvez demander l’accès, la rectification ou la suppression de vos données en vous adressant à l’AFSHCI. Les mentions relatives au responsable de traitement, aux durées de conservation et aux coordonnées de réclamation doivent être complétées et validées par l’AFSHCI. Évitez de saisir des informations sensibles dans les formulaires.
          </p>
        </section>
      </article>
    </InnerPage>
  );
}

export function LegalNoticePage() {
  return (
    <InnerPage
      title="Mentions légales"
      intro="Informations d’édition à compléter et à valider par l’AFSHCI avant la mise en production définitive."
    >
      <article className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-lg font-bold text-[#341342]">Informations à confirmer</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-7 text-ink-600">
          <li>Dénomination juridique complète et forme de l’association.</li>
          <li>Adresse du siège social et numéro d’immatriculation, le cas échéant.</li>
          <li>Nom du directeur ou de la directrice de publication.</li>
          <li>Coordonnées officielles de contact et de réclamation.</li>
          <li>Informations de l’hébergeur et références de la version de production.</li>
        </ul>
        <p className="mt-5 text-sm leading-7 text-ink-600">Ces mentions ne sont pas renseignées ici afin de ne pas publier d’informations juridiques non vérifiées.</p>
      </article>
    </InnerPage>
  );
}

export function SiteMapPage() {
  const links = [
    ["Accueil", "/"],
    ["À propos", "/a-propos"],
    ["Nos membres", "/membres"],
    ["Nos activités", "/activites"],
    ["Actualités", "/actualites"],
    ["Partenaires", "/partenaires"],
    ["Ressources", "/ressources"],
    ["Adhérer", "/adherer"],
    ["Mentions légales", "/mentions-legales"],
    ["Politique de confidentialité", "/politique-confidentialite"],
    ["Plan du site", "/plan-du-site"],
  ];
  return (
    <InnerPage title="Plan du site" intro="Accédez rapidement aux rubriques publiques de l’AFSHCI.">
      <nav aria-label="Plan du site" className="grid gap-3 sm:grid-cols-2">
        {links.map(([label, to]) => (
          <Link key={to} to={to} className="rounded-xl bg-white p-4 font-semibold text-[#6B2189] shadow-card transition hover:-translate-y-0.5 hover:shadow-raised">
            {label}
          </Link>
        ))}
      </nav>
    </InnerPage>
  );
}
