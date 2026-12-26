export interface PublicNavLink {
  label: string;
  to: string;
  children?: { label: string; to: string }[];
}

export const publicNav: PublicNavLink[] = [
  { label: "Accueil", to: "/" },
  {
    label: "À propos",
    to: "/a-propos",
    children: [
      { label: "Notre mission", to: "/a-propos" },
      { label: "Gouvernance", to: "/a-propos#gouvernance" },
      { label: "Mot de la présidente", to: "/a-propos#presidente" },
    ],
  },
  { label: "Nos membres", to: "/membres" },
  {
    label: "Nos activités",
    to: "/activites",
    children: [
      { label: "Formations", to: "/activites#formations" },
      { label: "Événements", to: "/activites#evenements" },
      { label: "Commissions", to: "/activites#commissions" },
    ],
  },
  { label: "Actualités", to: "/actualites" },
  { label: "Partenaires", to: "/partenaires" },
  { label: "Ressources", to: "/ressources" },
];
