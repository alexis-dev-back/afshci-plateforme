import type {
  Activity,
  Album,
  Application,
  Banner,
  Commission,
  DocumentItem,
  EventItem,
  FaqItem,
  MediaItem,
  Member,
  NewsArticle,
  Newsletter,
  Partner,
  PermissionAction,
  PermissionMap,
  PermissionModule,
  Role,
  SitePage,
  SiteSettings,
  SocialPost,
  User,
  VisitPoint,
} from "@/types";

const now = new Date();

function dateTimeAgo(daysAgo: number, hours = 10, minutes = 15): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function dateIn(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function dateAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

function dateTimeIn(days: number, hours = 9): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hours, 0, 0, 0);
  return date.toISOString();
}

function slugName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

export const TODAY_ISO = now.toISOString();

export const IMAGES = {
  formation: "/images/actualite-formation.jpg",
  networking: "/images/actualite-networking.jpg",
  gala: "/images/actualite-gala.jpg",
  partenariat: "/images/actualite-partenariat.jpg",
  hotellerie: "/images/actualite-hotellerie.jpg",
  leadership: "/images/actualite-leadership.jpg",
  institution: "/images/actualite-institution.jpg",
  conference: "/images/evenement-conference.jpg",
  eventGala: "/images/evenement-gala.jpg",
  eventFormation: "/images/evenement-formation.jpg",
  gastronomie: "/images/evenement-gastronomie.jpg",
  eventHotel: "/images/evenement-hotel.jpg",
  equipe: "/images/page-equipe.jpg",
  gouvernance: "/images/page-gouvernance.jpg",
  banniere: "/images/banniere-accueil.jpg",
  lobby: "/images/media-lobby.jpg",
  restaurant: "/images/media-restaurant.jpg",
  salle: "/images/media-salle.jpg",
} as const;

const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short" });
const visitValues = [980, 1120, 1040, 1290, 1180, 1440, 1360, 1620, 1780, 1540, 1690, 1830];

export const seedVisits: VisitPoint[] = visitValues.map((value, index) => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - (visitValues.length - 1 - index));
  return {
    label: monthFormatter.format(date).replace(".", ""),
    value,
    };
});

export const seedTopPages = [
  { label: "Accueil", value: 6420, percentage: 34 },
  { label: "Actualités", value: 3980, percentage: 21 },
  { label: "Événements", value: 2760, percentage: 15 },
  { label: "Devenir membre", value: 1940, percentage: 10 },
  { label: "Contact", value: 1250, percentage: 7 },
];

const audienceValues = [
  420, 455, 485, 465, 505, 790, 775, 745, 795, 835, 760, 705, 675, 695, 930, 905,
  890, 985, 1045, 1015, 1065, 1105, 1145, 1125, 1185, 1245, 1310, 1425, 1570, 1700,
];

export const seedAudience: VisitPoint[] = audienceValues.map((value, index) => ({
  label: `${index + 1} nov.`,
  value,
}));

export const seedVisitSummary = {
  visits: 3542,
  trend: 18,
};

function emptyPermissions(): PermissionMap {
  const createModule = (): Record<PermissionAction, boolean> => ({
    view: false,
    create: false,
    edit: false,
    delete: false,
    publish: false,
    approve: false,
  });
  return {
    content: createModule(),
    events: createModule(),
    members: createModule(),
    applications: createModule(),
    partners: createModule(),
    communication: createModule(),
    settings: createModule(),
  };
}

function grant(modules: PermissionModule[], actions: PermissionAction[]): PermissionMap {
  const permissions = emptyPermissions();
  modules.forEach((module) => {
    actions.forEach((action) => {
      permissions[module][action] = true;
    });
  });
  return permissions;
}

function fullPermissions(): PermissionMap {
  return grant(
    ["content", "events", "members", "applications", "partners", "communication", "settings"],
    ["view", "create", "edit", "delete", "publish", "approve"],
  );
}

export const seedRoles: Role[] = [
  {
    id: "super-admin",
    name: "Super administrateur",
    description:
      "Accès complet à toutes les fonctionnalités, à la gestion des accès et à la configuration du site.",
    permissions: fullPermissions(),
    locked: true,
  },
  {
    id: "admin",
    name: "Administrateur",
    description:
      "Gère les contenus et l'ensemble de l'association, sans modification des rôles système.",
    permissions: grant(
      ["content", "events", "members", "applications", "partners", "communication", "settings"],
      ["view", "create", "edit", "publish", "approve"],
    ),
  },
  {
    id: "communication",
    name: "Responsable communication",
    description:
      "Pilote les actualités, les newsletters, les réseaux sociaux et la visibilité du site.",
    permissions: {
      ...emptyPermissions(),
      content: { view: true, create: true, edit: true, delete: true, publish: true, approve: false },
      events: { view: true, create: false, edit: false, delete: false, publish: true, approve: false },
      members: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
      applications: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
      communication: { view: true, create: true, edit: true, delete: true, publish: true, approve: false },
    },
  },
  {
    id: "members",
    name: "Responsable des membres",
    description:
      "Assure le suivi des adhérents et le traitement des demandes d'adhésion.",
    permissions: {
      ...emptyPermissions(),
      content: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
      events: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
      members: { view: true, create: true, edit: true, delete: false, publish: false, approve: true },
      applications: { view: true, create: true, edit: true, delete: false, publish: false, approve: true },
      communication: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
    },
  },
  {
    id: "events",
    name: "Responsable des événements",
    description:
      "Crée et organise les événements, suit les inscriptions et coordonne les supports.",
    permissions: {
      ...emptyPermissions(),
      content: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
      events: { view: true, create: true, edit: true, delete: true, publish: true, approve: true },
      members: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
      applications: { view: false, create: false, edit: false, delete: false, publish: false, approve: false },
      partners: { view: true, create: false, edit: false, delete: false, publish: false, approve: false },
      communication: { view: true, create: true, edit: true, delete: false, publish: false, approve: false },
    },
  },
];

export const seedUsers: User[] = [
  {
    id: "usr-001",
    firstName: "Admin",
    lastName: "AFSHCI",
    email: "admin@afshci.ci",
    phone: "+225 07 07 45 12 89",
    roleId: "admin",
    status: "active",
    lastLogin: dateTimeAgo(0, 8, 42),
    createdAt: "2018-03-12",
    jobTitle: "Administrateur",
    avatar: "/images/avatar-admin.jpg",
  },
  {
    id: "usr-002",
    firstName: "Jean-Marc",
    lastName: "Adou",
    email: "administration@afshci.ci",
    phone: "+225 05 05 23 67 11",
    roleId: "admin",
    status: "active",
    lastLogin: dateTimeAgo(1, 17, 20),
    createdAt: "2019-01-15",
    jobTitle: "Responsable administratif",
  },
  {
    id: "usr-003",
    firstName: "Clarisse",
    lastName: "N'Guessan",
    email: "communication@afshci.ci",
    phone: "+225 01 01 78 45 32",
    roleId: "communication",
    status: "active",
    lastLogin: dateTimeAgo(0, 9, 5),
    createdAt: "2020-02-20",
    jobTitle: "Responsable communication",
  },
  {
    id: "usr-004",
    firstName: "Fatou",
    lastName: "Diarra",
    email: "membres@afshci.ci",
    phone: "+225 07 08 55 90 14",
    roleId: "members",
    status: "active",
    lastLogin: dateTimeAgo(2, 11, 45),
    createdAt: "2020-05-11",
    jobTitle: "Responsable des membres",
  },
  {
    id: "usr-005",
    firstName: "Yves",
    lastName: "Koffi",
    email: "evenements@afshci.ci",
    phone: "+225 05 06 32 18 77",
    roleId: "events",
    status: "active",
    lastLogin: dateTimeAgo(3, 15, 10),
    createdAt: "2021-09-08",
    jobTitle: "Responsable événementiel",
  },
  {
    id: "usr-006",
    firstName: "Mariam",
    lastName: "Touré",
    email: "m.toure@afshci.ci",
    phone: "+225 01 07 12 44 09",
    roleId: "communication",
    status: "inactive",
    lastLogin: dateTimeAgo(94, 10, 0),
    createdAt: "2021-04-19",
    jobTitle: "Chargée de publication",
  },
];

interface MemberRow {
  firstName: string;
  lastName: string;
  job: string;
  company: string;
  phone: string;
  joinDate: string;
  status: "active" | "inactive";
  type: Member["membershipType"];
  city: string;
  bio?: string;
}

const memberRows: MemberRow[] = [
  { firstName: "Aminata", lastName: "Koné", job: "Directrice générale", company: "Hôtel Baobab Plateau", phone: "+225 07 07 12 34 56", joinDate: "2018-03-12", status: "active", type: "Membre fondatrice", city: "Abidjan", bio: "Hôtelière depuis plus de vingt ans, Aminata a cofondé l'AFSHCI pour fédérer les femmes du secteur et faire entendre leur voix auprès des institutions." },
  { firstName: "Aïcha", lastName: "Bamba", job: "Directrice commerciale", company: "Lagune Bleue Hôtel", phone: "+225 05 05 98 76 12", joinDate: "2018-03-12", status: "active", type: "Membre fondatrice", city: "Abidjan", bio: "Spécialiste du développement commercial, Aïcha accompagne les jeunes hôtelières dans la structuration de leur réseau professionnel." },
  { firstName: "Mariam", lastName: "Ouattara", job: "Responsable formation", company: "École Hôtelière de Cocody", phone: "+225 01 02 45 67 89", joinDate: "2019-06-04", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Fatou", lastName: "Diarra", job: "Responsable RH", company: "Groupe Hôtelier Ivoire", phone: "+225 07 08 55 90 14", joinDate: "2019-11-18", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Clarisse", lastName: "N'Guessan", job: "Directrice communication", company: "Ivoire Événements", phone: "+225 01 01 78 45 32", joinDate: "2020-02-20", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Aya", lastName: "Kouassi", job: "Revenue Manager", company: "Hôtel Les Jardins d'Abidjan", phone: "+225 07 07 03 22 91", joinDate: "2020-07-09", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Naïma", lastName: "Sylla", job: "Chef de réception", company: "Hôtel Baobab Plateau", phone: "+225 05 04 61 28 73", joinDate: "2020-09-15", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Adja", lastName: "Touré", job: "Gouvernante générale", company: "Résidence Akwaba", phone: "+225 01 03 44 27 60", joinDate: "2021-01-22", status: "active", type: "Membre active", city: "Grand-Bassam" },
  { firstName: "Sarah", lastName: "N'Guessan", job: "Spa Manager", company: "Lagune Bleue Hôtel", phone: "+225 07 09 31 58 22", joinDate: "2021-03-05", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Grâce", lastName: "Yao", job: "Assistante de direction", company: "Groupe Hôtelier Ivoire", phone: "+225 05 07 82 39 44", joinDate: "2021-05-17", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Fatoumata", lastName: "Coulibaly", job: "Chef de cuisine", company: "Hôtel Le Baobab", phone: "+225 01 08 15 66 70", joinDate: "2021-08-30", status: "active", type: "Membre active", city: "Bouaké" },
  { firstName: "Bintou", lastName: "Fofana", job: "Responsable événementiel", company: "Pavillon d'Ivoire", phone: "+225 07 05 27 14 38", joinDate: "2021-10-11", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Hélène", lastName: "Aka", job: "Directrice d'exploitation", company: "Hôtel Les Palmiers", phone: "+225 05 03 76 45 09", joinDate: "2022-01-14", status: "active", type: "Membre active", city: "Assinie" },
  { firstName: "Kadidja", lastName: "Sanogo", job: "Responsable achats", company: "Résidence Lagune", phone: "+225 01 06 40 93 51", joinDate: "2022-02-28", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Ramatou", lastName: "Diallo", job: "Consultante tourisme", company: "Delmas Conseil", phone: "+225 07 04 53 88 27", joinDate: "2022-04-19", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Prisca", lastName: "Kouamé", job: "Chef de projet", company: "Agence Ivoire Événements", phone: "+225 05 02 36 72 64", joinDate: "2022-06-08", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Estelle", lastName: "Assi", job: "Responsable qualité", company: "Hôtel Ivoire Suites", phone: "+225 01 05 18 62 03", joinDate: "2022-09-12", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Léa", lastName: "Zadi", job: "Directrice adjointe", company: "Maison d'hôtes Kôrô", phone: "+225 07 01 94 37 82", joinDate: "2023-01-23", status: "active", type: "Membre active", city: "Yamoussoukro" },
  { firstName: "Safiatou", lastName: "Bah", job: "Manager restaurant", company: "Hôtel Baobab Plateau", phone: "+225 05 08 69 25 40", joinDate: "2023-03-06", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Affoué", lastName: "Kouassi", job: "Responsable marketing", company: "Lagune Bleue Hôtel", phone: "+225 01 04 77 53 18", joinDate: "2023-05-15", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Yasmine", lastName: "Doumbia", job: "Chef pâtissière", company: "Hôtel Ivoire Suites", phone: "+225 07 02 31 60 57", joinDate: "2023-08-21", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Assata", lastName: "Diomandé", job: "Propriétaire", company: "Résidence Les Flamboyants", phone: "+225 05 01 46 92 33", joinDate: "2023-11-02", status: "active", type: "Membre bienfaitrice", city: "Grand-Bassam" },
  { firstName: "Awa", lastName: "Cissé", job: "Spécialiste événementiel", company: "Palais des Congrès", phone: "+225 01 09 25 73 48", joinDate: "2024-02-12", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Mariame", lastName: "Traoré", job: "Directrice financière", company: "Groupe Hôtelier Ivoire", phone: "+225 07 06 44 21 59", joinDate: "2024-05-27", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Grace", lastName: "Koffi", job: "Responsable hébergement", company: "Hôtel Les Palmiers", phone: "+225 05 09 18 34 75", joinDate: "2024-09-09", status: "active", type: "Membre active", city: "San-Pédro" },
  { firstName: "Akissi", lastName: "N'Dri", job: "Coordinatrice formation", company: "École Hôtelière de Cocody", phone: "+225 01 02 84 56 20", joinDate: "2025-01-20", status: "active", type: "Membre active", city: "Abidjan" },
  { firstName: "Fatou", lastName: "Sanogo", job: "Assistante RH", company: "Résidence Akwaba", phone: "+225 07 03 59 12 68", joinDate: "2025-03-04", status: "inactive", type: "Membre active", city: "Abidjan" },
  { firstName: "Adja", lastName: "Bamba", job: "Chef de réception", company: "Hôtel Les Jardins d'Abidjan", phone: "+225 05 02 61 48 90", joinDate: "2022-07-19", status: "inactive", type: "Membre active", city: "Abidjan" },
  { firstName: "Mariam", lastName: "Fofana", job: "Ancienne directrice d'hôtel", company: "Hôtellerie ivoirienne", phone: "+225 01 07 37 92 05", joinDate: "2019-10-10", status: "inactive", type: "Membre honoraire", city: "Abidjan" },
  { firstName: "Chantal", lastName: "Aka", job: "Conseillère en tourisme", company: "Cabinet Aka & Associés", phone: "+225 07 01 28 64 17", joinDate: "2020-12-01", status: "active", type: "Membre honoraire", city: "Abidjan" },
];

const extraFirstNames = [
  "Adjoua",
  "Ahou",
  "Ange",
  "Aurélie",
  "Bénédicte",
  "Carine",
  "Céline",
  "Djeneba",
  "Edwige",
  "Élise",
  "Fanta",
  "Georgette",
  "Hannah",
  "Inès",
  "Jacqueline",
  "Kady",
  "Léonie",
  "Mireille",
  "Nadège",
  "Nelly",
  "Olga",
  "Rebecca",
  "Salimata",
  "Sylvie",
  "Tatiana",
  "Yolande",
];

const extraLastNames = [
  "Aka",
  "Bamba",
  "Brou",
  "Cissé",
  "Dago",
  "Diallo",
  "Dosso",
  "Ehouman",
  "Fofana",
  "Gnahoré",
  "Kacou",
  "Koffi",
  "Konan",
  "Kouadio",
  "Kouamé",
  "N'Guessan",
  "N'Dri",
  "Ouattara",
  "Sanogo",
  "Soro",
  "Tanoh",
  "Yao",
  "Zadi",
  "Zamblé",
  "Assi",
  "Loba",
];

const extraCompanies = [
  "Hôtel Baobab Plateau",
  "Lagune Bleue Hôtel",
  "Hôtel Les Jardins d'Abidjan",
  "Résidence Akwaba",
  "Groupe Hôtelier Ivoire",
  "Hôtel Ivoire Suites",
  "Hôtel Les Palmiers",
  "Pavillon d'Ivoire",
  "Maison d'hôtes Kôrô",
  "Résidence Les Flamboyants",
  "Hôtel Le Baobab",
  "École Hôtelière de Cocody",
];

const extraJobs = [
  "Directrice d'exploitation",
  "Responsable hébergement",
  "Chef de réception",
  "Gouvernante générale",
  "Responsable restauration",
  "Chef de cuisine",
  "Revenue Manager",
  "Responsable événementiel",
  "Assistante de direction",
  "Responsable qualité",
  "Chargée de communication",
  "Consultante tourisme",
];

const extraCities = [
  "Abidjan",
  "Abidjan",
  "Abidjan",
  "Yamoussoukro",
  "Grand-Bassam",
  "Bouaké",
  "Assinie",
  "San-Pédro",
];

const extraMemberRows: MemberRow[] = Array.from({ length: 94 }, (_, index) => {
  const firstName = extraFirstNames[index % extraFirstNames.length];
  const lastName =
    extraLastNames[Math.floor(index / extraFirstNames.length) % extraLastNames.length];
  const recent = index < 8;
  return {
    firstName,
    lastName,
    job: extraJobs[index % extraJobs.length],
    company: extraCompanies[index % extraCompanies.length],
    phone: `+225 07 0${Math.floor(index / 20)} ${String(20 + (index % 70)).padStart(2, "0")} ${String(10 + (index % 80)).padStart(2, "0")} ${String(30 + (index % 60)).padStart(2, "0")}`,
    joinDate: recent ? dateAgo(index + 1) : dateAgo(95 + (index - 8) * 23),
    status: index % 23 === 0 ? "inactive" : "active",
    type: index > 84 ? "Membre bienfaitrice" : "Membre active",
    city: extraCities[index % extraCities.length],
  };
});

const allMemberRows = [...memberRows, ...extraMemberRows];

export const seedMembers: Member[] = allMemberRows.map((row, index) => ({
  id: `mem-${String(index + 1).padStart(3, "0")}`,
  firstName: row.firstName,
  lastName: row.lastName,
  function: row.job,
  company: row.company,
  phone: row.phone,
  email: `${slugName(row.firstName)}.${slugName(row.lastName)}${index >= memberRows.length ? index + 1 : ""}@example.ci`,
  joinDate: row.joinDate,
  status: row.status,
  membershipType: row.type,
  city: row.city,
  bio:
    row.bio ??
    `${row.firstName} évolue dans le secteur de l'hospitalité depuis plusieurs années. Membre de l'AFSHCI, elle s'engage pour la valorisation des métiers et la place des femmes dans le tourisme ivoirien.`,
}));

export const seedNews: NewsArticle[] = [
  {
    id: "news-001",
    title: "Gala d'excellence 2026 : célébrons les femmes de l'hospitalité",
    summary:
      "La grande soirée annuelle de l'AFSHCI revient pour honorer les parcours remarquables et soutenir la relève du secteur hôtelier ivoirien.",
    content:
      "Le Gala d'excellence AFSHCI 2026 se tiendra le mois prochain à Abidjan, en présence de responsables institutionnels, de partenaires et de professionnels de l'hôtellerie. Cette soirée mettra à l'honneur les femmes dont l'engagement contribue chaque jour à la qualité et au rayonnement de l'accueil ivoirien.\n\nAu programme : remise des distinctions AFSHCI, témoignages de parcours, dîner de gala et temps de networking. Une partie des recettes soutiendra le programme de bourses destiné aux étudiantes des écoles hôtelières.\n\nLes réservations sont ouvertes aux membres, aux entreprises partenaires et à leurs invités. Les places étant limitées, nous invitons les personnes intéressées à confirmer leur participation auprès du secrétariat.",
    cover: "/images/site/news-reflexion-congres.png",
    category: "Événement",
    author: "Clarisse N'Guessan",
    status: "published",
    publishedAt: dateTimeAgo(2, 9, 30),
    createdAt: dateTimeAgo(4, 14, 20),
    views: 1245,
  },
  {
    id: "news-002",
    title: "Leadership au féminin : retour sur l'atelier de renforcement des capacités",
    summary:
      "Vingt-cinq membres ont participé à une journée dédiée à la prise de parole, à la négociation et à la conduite du changement.",
    content:
      "L'atelier Leadership au féminin, organisé par la commission Formation & Carrières, a réuni vingt-cinq membres dans un format participatif et concret. Animée par des coachs spécialisés dans les métiers de l'hospitalité, la journée a permis de travailler la posture professionnelle, la prise de parole en public et la négociation.\n\nLes participantes ont également échangé sur les freins rencontrés dans leur parcours et sur les leviers permettant de les dépasser. Plusieurs outils pratiques ont été partagés pour structurer un plan de progression individuel.\n\nFace au succès de cette session, une seconde édition sera proposée au premier trimestre. Les informations seront communiquées prochainement à l'ensemble des membres.",
    cover: "/images/site/news-lecture-amforht.png",
    category: "Formation",
    author: "Mariam Ouattara",
    status: "published",
    publishedAt: dateTimeAgo(6, 11, 0),
    createdAt: dateTimeAgo(7, 9, 0),
    views: 876,
  },
  {
    id: "news-003",
    title: "Nouveau partenariat avec le Groupe Hôtelier Ivoire",
    summary:
      "Cet accord renforce l'accompagnement des membres en matière de formation, de mobilité interne et de développement professionnel.",
    content:
      "L'AFSHCI et le Groupe Hôtelier Ivoire ont signé un partenariat destiné à soutenir le développement des compétences des femmes du secteur. L'accord prévoit plusieurs actions concrètes : accès à des formations internes, immersion professionnelle, mentorat et participation à des rencontres métiers.\n\nCe partenariat s'inscrit dans la volonté commune des deux organisations de rendre les carrières hôtelières plus attractives et plus inclusives. Il permettra également de mieux identifier les besoins des équipes et d'y répondre par des programmes adaptés.\n\nLes premières actions seront déployées dès le début de l'année prochaine. Les membres intéressés pourront candidater à travers leur espace adhérent.",
    cover: "/images/site/news-signature-abidjan.png",
    category: "Partenariat",
    author: "Awa Kouassi",
    status: "published",
    publishedAt: dateTimeAgo(10, 16, 10),
    createdAt: dateTimeAgo(12, 10, 0),
    views: 643,
  },
  {
    id: "news-004",
    title: "Appel à candidatures : programme Mentor'Elles 2027",
    summary:
      "Le programme de mentorat de l'AFSHCI ouvre une nouvelle promotion pour les professionnelles en début de parcours.",
    content:
      "Mentor'Elles est un programme de mentorat de neuf mois qui met en relation des femmes expérimentées du secteur avec de jeunes professionnelles ou étudiantes en fin de formation. L'objectif : accompagner la construction d'un projet professionnel, renforcer la confiance et faciliter l'accès aux bonnes opportunités.\n\nLa promotion 2027 accueillera vingt mentorées et vingt mentors. Les candidatures sont ouvertes jusqu'à la fin du mois. Le programme comprend des rencontres mensuelles individuelles, ateliers collectifs et temps forts de réseau.\n\nLes dossiers de candidature sont disponibles auprès de la commission Formation & Carrières et sur simple demande par courriel.",
    cover: "/images/site/news-reunion-tourisme.png",
    category: "Vie de l'association",
    author: "Fatou Diarra",
    status: "published",
    publishedAt: dateTimeAgo(12, 8, 0),
    createdAt: dateTimeAgo(13, 8, 45),
    views: 512,
  },
  {
    id: "news-005",
    title: "Les métiers de la restauration recrutent : notre plaidoyer",
    summary:
      "L'AFSHCI plaide pour une meilleure reconnaissance des métiers de la salle et de la cuisine auprès des pouvoirs publics.",
    content:
      "Notre association a participé à une réunion de concertation consacrée à l'emploi dans le secteur de l'hôtellerie et de la restauration. À cette occasion, l'AFSHCI a présenté plusieurs propositions pour améliorer l'attractivité des métiers et sécuriser les parcours professionnels.\n\nNous avons notamment insisté sur la formation continue, la reconnaissance des compétences, l'égalité d'accès aux postes de responsabilité et la nécessité de mieux accompagner les femmes dans la conciliation entre vie professionnelle et vie personnelle.\n\nL'AFSHCI reste disponible pour contribuer aux groupes de travail et poursuivre le dialogue avec les autorités compétentes.",
    cover: IMAGES.gastronomie,
    category: "Communiqué",
    author: "Clarisse N'Guessan",
    status: "published",
    publishedAt: dateTimeAgo(18, 10, 30),
    createdAt: dateTimeAgo(19, 15, 0),
    views: 934,
  },
  {
    id: "news-006",
    title: "Portrait de Aïcha Bamba, une carrière au service de l'excellence",
    summary:
      "De la réception d'un petit hôtel du Plateau à la direction commerciale d'un établissement cinq étoiles : parcours d'une bâtisseuse.",
    content:
      "Aïcha Bamba a débuté sa carrière comme réceptionniste dans un établissement familial du Plateau. Vingt ans plus tard, elle dirige le développement commercial de l'un des hôtels les plus réputés du pays.\n\nDans cet entretien, elle revient sur les étapes marquantes de son parcours, l'importance du mentorat et la façon dont son engagement à l'AFSHCI lui a permis de trouver un réseau de soutien. Elle évoque aussi les défis persistants du secteur : fidélisation des talents, service client, digitalisation.\n\nSon conseil aux jeunes professionnelles : « Se former sans cesse, rester curieuse et ne jamais hésiter à demander de l'aide. Le collectif fait la force. »",
    cover: IMAGES.leadership,
    category: "Portrait",
    author: "Clarisse N'Guessan",
    status: "published",
    publishedAt: dateTimeAgo(34, 9, 0),
    createdAt: dateTimeAgo(35, 11, 30),
    views: 1108,
  },
  {
    id: "news-007",
    title: "Assemblée générale ordinaire : les décisions clés",
    summary:
      "Les membres ont adopté le rapport d'activités, les comptes annuels et le plan d'action pour l'exercice à venir.",
    content:
      "L'assemblée générale ordinaire de l'AFSHCI s'est tenue en présence de ses membres. Après présentation du rapport moral et du rapport financier, les participantes ont validé les orientations stratégiques proposées par le conseil d'administration.\n\nLe plan d'action s'articule autour de quatre priorités : le renforcement des compétences, la visibilité des femmes du secteur, le développement des partenariats et l'accompagnement des nouvelles membres.\n\nLe bureau remercie l'ensemble des participants pour la qualité des échanges et leur engagement dans la vie de l'association.",
    cover: IMAGES.conference,
    category: "Vie de l'association",
    author: "Awa Kouassi",
    status: "published",
    publishedAt: dateTimeAgo(40, 12, 0),
    createdAt: dateTimeAgo(42, 9, 0),
    views: 705,
  },
  {
    id: "news-008",
    title: "Programme de formation continue : les inscriptions sont ouvertes",
    summary:
      "Trois parcours sont proposés aux membres : management de proximité, expérience client et gestion hôtelière.",
    content:
      "La commission Formation & Carrières lance son programme de formation continue. Trois parcours sont proposés sur l'année : management de proximité, excellence de l'expérience client et fondamentaux de la gestion hôtelière.\n\nLes formations sont conçues pour des professionnelles en activité et se déroulent sur deux jours, en présentiel, à Abidjan. Elles associent apports théoriques, cas pratiques et échanges d'expérience.\n\nLes membres de l'AFSHCI bénéficient d'un tarif préférentiel. Les inscriptions sont ouvertes jusqu'à quinze jours avant chaque session.",
    cover: IMAGES.formation,
    category: "Formation",
    author: "Mariam Ouattara",
    status: "published",
    publishedAt: dateTimeAgo(35, 14, 0),
    createdAt: dateTimeAgo(36, 10, 15),
    views: 438,
  },
  {
    id: "news-009",
    title: "Cérémonie de remise des bourses AFSHCI 2026",
    summary:
      "Dix étudiantes en écoles hôtelières recevront un soutien financier et un accompagnement par un mentor de l'association.",
    content:
      "La cérémonie de remise des bourses AFSHCI s'est déroulée en présence des lauréates, de leurs familles et de nos partenaires. Dix étudiantes engagées dans des formations hôtelières ont été sélectionnées sur dossier et entretien.\n\nAu-delà du soutien financier, chaque lauréate sera accompagnée pendant un an par une marraine issue du réseau AFSHCI. Cet accompagnement vise à faciliter leur entrée dans le monde professionnel et à renforcer leur confiance.\n\nFélicitations à toutes les lauréates et merci aux partenaires qui rendent ce programme possible.",
    cover: IMAGES.eventGala,
    category: "Événement",
    author: "Clarisse N'Guessan",
    status: "published",
    publishedAt: dateTimeAgo(48, 18, 0),
    createdAt: dateTimeAgo(49, 9, 50),
    views: 987,
  },
  {
    id: "news-010",
    title: "Bilan de la Journée de l'hospitalité ivoirienne",
    summary:
      "Une journée placée sous le signe de la transmission et de la découverte des métiers, avec plus de 200 visiteurs.",
    content:
      "La Journée de l'hospitalité ivoirienne, organisée par l'AFSHCI, a accueilli plus de deux cents visiteurs, dont de nombreux jeunes en quête d'orientation. Ateliers, démonstrations et échanges avec les professionnelles ont rythmé la journée.\n\nLes retours sont très encourageants : neuf visiteurs sur dix ont déclaré avoir découvert de nouvelles opportunités professionnelles. Plusieurs établissements ont également exprimé leur intérêt pour accueillir des stagiaires issus de cet événement.\n\nMerci à toutes les bénévoles, aux établissements partenaires et aux écoles qui ont contribué à la réussite de cette édition.",
    cover: IMAGES.eventHotel,
    category: "Événement",
    author: "Yves Koffi",
    status: "published",
    publishedAt: dateTimeAgo(60, 17, 0),
    createdAt: dateTimeAgo(61, 8, 0),
    views: 623,
  },
  {
    id: "news-011",
    title: "Communiqué : renforcement du dispositif d'accompagnement des membres",
    summary:
      "Un nouveau service d'orientation professionnelle sera progressivement déployé à partir du mois prochain.",
    content:
      "L'AFSHCI renforce son accompagnement en proposant un service d'orientation professionnelle destiné aux membres souhaitant évoluer dans le secteur. Ce dispositif comprend un entretien individuel, un diagnostic de parcours et des recommandations personnalisées.\n\nCe service sera expérimenté avec un premier groupe de membres avant d'être généralisé. Les modalités d'inscription seront communiquées prochainement.",
    cover: IMAGES.institution,
    category: "Communiqué",
    author: "Awa Kouassi",
    status: "draft",
    publishedAt: dateTimeIn(2, 9).slice(0, 10),
    createdAt: dateTimeAgo(1, 16, 30),
    views: 0,
  },
  {
    id: "news-012",
    title: "Nos membres à l'honneur dans le classement national",
    summary:
      "Plusieurs établissements dirigés par des membres de l'association figurent parmi les meilleures adresses du pays.",
    content:
      "Nous saluons les membres dont les établissements ont été distingués dans le dernier classement national de l'hôtellerie. Cette reconnaissance illustre la qualité de leur travail et la place croissante des femmes aux postes de direction.\n\nCes distinctions sont aussi une invitation à poursuivre nos efforts collectifs pour une hospitalité ivoirienne exemplaire.",
    cover: IMAGES.hotellerie,
    category: "Vie de l'association",
    author: "Clarisse N'Guessan",
    status: "draft",
    publishedAt: dateTimeIn(5, 10).slice(0, 10),
    createdAt: dateTimeAgo(3, 11, 0),
    views: 0,
  },
  {
    id: "news-013",
    title: "Partenariat avec l'École Hôtelière de Cocody : former la relève",
    summary:
      "Une convention prévoit des stages, des masterclasses et un accompagnement à l'insertion pour les étudiantes.",
    content:
      "L'AFSHCI et l'École Hôtelière de Cocody ont formalisé un partenariat autour de trois axes : l'immersion professionnelle, le partage d'expertise et l'accompagnement à l'insertion des jeunes diplômées.\n\nDes masterclasses animées par nos membres seront organisées tout au long de l'année. Les étudiantes pourront également bénéficier du réseau des adhérentes pour trouver des stages et des premières opportunités.\n\nCe partenariat traduit notre conviction que la transmission est au cœur de l'avenir du secteur.",
    cover: IMAGES.partenariat,
    category: "Partenariat",
    author: "Awa Kouassi",
    status: "published",
    publishedAt: dateTimeAgo(75, 10, 0),
    createdAt: dateTimeAgo(76, 9, 0),
    views: 821,
  },
  {
    id: "news-014",
    title: "Retour sur la rencontre des partenaires 2026",
    summary:
      "Institutions, entreprises et écoles se sont réunies pour dresser le bilan des actions menées et préparer 2027.",
    content:
      "La rencontre annuelle des partenaires de l'AFSHCI a réuni les organisations qui soutiennent les programmes de l'association. Ensemble, les participants ont partagé les résultats des actions conduites cette année et identifié les priorités pour la suite.\n\nTrois axes ont été retenus : le développement du mentorat, la formation continue des membres et la valorisation des métiers auprès des jeunes publics. Des groupes de travail seront mis en place dès le début de l'année prochaine.\n\nL'AFSHCI remercie chaleureusement ses partenaires pour leur confiance et leur engagement.",
    cover: IMAGES.partenariat,
    category: "Partenariat",
    author: "Awa Kouassi",
    status: "published",
    publishedAt: dateTimeAgo(44, 10, 0),
    createdAt: dateTimeAgo(45, 9, 0),
    views: 612,
  },
  {
    id: "news-015",
    title: "Cinq clés pour réussir sa prise de parole en public",
    summary:
      "Nos intervenantes partagent leurs conseils pour gagner en aisance lors des réunions, entretiens et prises de parole.",
    content:
      "La prise de parole est une compétence clé pour faire avancer ses idées et valoriser son expertise. Lors de nos ateliers, plusieurs principes simples sont revenus avec insistance : préparer un message clair, connaître son auditoire, travailler sa respiration et accepter le trac comme une énergie.\n\nNos membres insistent aussi sur l'importance de la pratique. S'entraîner à voix haute, se filmer ou répéter devant une collègue permet de gagner rapidement en confiance.\n\nLa commission Formation & Carrières proposera une nouvelle session dédiée à la communication professionnelle au prochain trimestre.",
    cover: IMAGES.leadership,
    category: "Formation",
    author: "Mariam Ouattara",
    status: "published",
    publishedAt: dateTimeAgo(52, 8, 30),
    createdAt: dateTimeAgo(53, 9, 0),
    views: 741,
  },
  {
    id: "news-016",
    title: "Mentor'Elles : les binômes de la promotion 2026 à l'honneur",
    summary:
      "Vingt mentorées ont achevé leur parcours d'accompagnement et présenté leurs projets devant le réseau.",
    content:
      "La promotion 2026 du programme Mentor'Elles s'est clôturée par une rencontre de restitution. Les mentorées ont présenté leur projet professionnel et partagé les avancées réalisées au cours des neuf mois d'accompagnement.\n\nLes témoignages ont souligné la valeur des échanges entre pairs, la disponibilité des marraines et l'utilité des outils transmis. Plusieurs participantes ont déjà obtenu une évolution de poste ou une nouvelle opportunité.\n\nLes candidatures pour la promotion 2027 seront ouvertes prochainement.",
    cover: IMAGES.formation,
    category: "Vie de l'association",
    author: "Fatou Diarra",
    status: "published",
    publishedAt: dateTimeAgo(60, 14, 0),
    createdAt: dateTimeAgo(61, 9, 0),
    views: 508,
  },
  {
    id: "news-017",
    title: "L'hospitalité ivoirienne mise à l'honneur à l'international",
    summary:
      "Plusieurs établissements dirigés par des membres de l'AFSHCI ont participé à un salon professionnel international.",
    content:
      "Des membres de l'AFSHCI ont représenté l'hospitalité ivoirienne lors d'un salon professionnel international. L'occasion de présenter la qualité de l'accueil, la richesse des savoir-faire et les talents qui font la réputation du secteur.\n\nLes échanges ont également permis d'identifier de nouvelles pistes de coopération en matière de formation et de mobilité professionnelle.\n\nCette visibilité internationale conforte notre engagement en faveur de la valorisation des femmes de l'hôtellerie et de la restauration.",
    cover: IMAGES.hotellerie,
    category: "Vie de l'association",
    author: "Clarisse N'Guessan",
    status: "published",
    publishedAt: dateTimeAgo(68, 11, 30),
    createdAt: dateTimeAgo(69, 9, 0),
    views: 864,
  },
  {
    id: "news-018",
    title: "Bilan du programme de bourses AFSHCI",
    summary:
      "Dix étudiantes accompagnées, un taux de réussite encourageant et de nouveaux partenaires mobilisés.",
    content:
      "Le programme de bourses de l'AFSHCI accompagne chaque année des étudiantes en formation hôtelière. Pour cette édition, dix lauréates ont bénéficié d'un soutien financier et d'un accompagnement individuel.\n\nLes résultats sont encourageants : toutes les bénéficiaires ont validé leur année et plusieurs ont déjà trouvé un stage dans un établissement partenaire.\n\nMerci aux marraines, aux écoles et aux partenaires qui rendent ce programme possible.",
    cover: IMAGES.eventGala,
    category: "Formation",
    author: "Awa Kouassi",
    status: "published",
    publishedAt: dateTimeAgo(76, 16, 0),
    createdAt: dateTimeAgo(77, 9, 0),
    views: 596,
  },
];

export const seedEvents: EventItem[] = [
  {
    id: "evt-001",
    title: "Forum de l'Innovation et de la Transformation Numérique du Tourisme",
    description:
      "Une journée de conférences et d'ateliers consacrée aux usages du numérique, à l'innovation de service et aux nouveaux métiers du tourisme.",
    poster: IMAGES.eventHotel,
    date: dateIn(12),
    time: "09:00",
    location: "Hôtel Palace",
    city: "Yamoussoukro",
    status: "upcoming",
    capacity: 220,
    registered: 168,
    createdAt: dateTimeAgo(18),
  },
  {
    id: "evt-002",
    title: "Assemblée Générale Annuelle",
    description:
      "Présentation des rapports d'activité et financier, validation des orientations et échanges avec l'ensemble des membres.",
    poster: IMAGES.equipe,
    date: dateIn(51),
    time: "09:00",
    location: "Abidjan",
    city: "Abidjan",
    status: "upcoming",
    capacity: 160,
    registered: 112,
    createdAt: dateTimeAgo(9),
  },
  {
    id: "evt-101",
    title: "Masterclass — Leadership dans l’hôtellerie",
    description:
      "Une session pratique dédiée au leadership féminin, à la gestion d’équipe et à la prise de décision.",
    poster: IMAGES.eventFormation,
    date: dateIn(24),
    time: "10:00",
    location: "Institut des métiers du tourisme",
    city: "Abidjan",
    status: "upcoming",
    capacity: 80,
    registered: 54,
    createdAt: dateTimeAgo(14),
  },
  {
    id: "evt-102",
    title: "Petit-déjeuner networking — Femmes de l’hôtellerie",
    description:
      "Un temps de rencontre informel pour échanger entre professionnelles et développer son réseau.",
    poster: IMAGES.networking,
    date: dateIn(35),
    time: "07:30",
    location: "Hôtel Baobab Plateau",
    city: "Abidjan",
    status: "upcoming",
    capacity: 60,
    registered: 42,
    createdAt: dateTimeAgo(11),
  },
  {
    id: "evt-103",
    title: "Atelier — Digitalisation des services hôteliers",
    description:
      "Découverte des outils numériques pour améliorer l’expérience client et la performance opérationnelle.",
    poster: IMAGES.conference,
    date: dateIn(42),
    time: "09:30",
    location: "Espace Akwaba, Cocody",
    city: "Abidjan",
    status: "upcoming",
    capacity: 50,
    registered: 36,
    createdAt: dateTimeAgo(8),
  },
  {
    id: "evt-104",
    title: "Forum métiers de l’hospitalité",
    description:
      "Rencontre entre établissements, écoles et professionnelles autour des carrières du secteur.",
    poster: IMAGES.eventHotel,
    date: dateIn(58),
    time: "10:00",
    location: "Palais des Congrès",
    city: "Abidjan",
    status: "upcoming",
    capacity: 250,
    registered: 184,
    createdAt: dateTimeAgo(6),
  },
  {
    id: "evt-105",
    title: "Rencontre partenariats & développement durable",
    description:
      "Échanges autour des partenariats responsables et des nouvelles pratiques durables dans le tourisme.",
    poster: IMAGES.eventHotel,
    date: dateIn(68),
    time: "14:00",
    location: "Centre de conférences S’CARP",
    city: "Abidjan",
    status: "upcoming",
    capacity: 100,
    registered: 65,
    createdAt: dateTimeAgo(4),
  },
  {
    id: "evt-106",
    title: "Gala de l’excellence hôtelière",
    description:
      "Soirée de reconnaissance des parcours remarquables des femmes du secteur hôtelier ivoirien.",
    poster: IMAGES.gala,
    date: dateIn(75),
    time: "18:30",
    location: "Hôtel Ivoire",
    city: "Abidjan",
    status: "upcoming",
    capacity: 300,
    registered: 219,
    createdAt: dateTimeAgo(3),
  },
  {
    id: "evt-009",
    title: "Séminaire des responsables RH",

    description:
      "Une matinée d'échanges autour de la fidélisation des talents et de l'égalité professionnelle dans l'hôtellerie.",
    poster: IMAGES.conference,
    date: dateIn(-2),
    time: "09:00",
    location: "Siège de l'AFSHCI",
    city: "Abidjan",
    status: "completed",
    capacity: 40,
    registered: 37,
    createdAt: dateTimeAgo(24),
  },
  {
    id: "evt-004",
    title: "Petit-déjeuner networking — Femmes de l'hôtellerie",
    description:
      "Un temps de rencontre informel pour échanger entre membres, partager les actualités professionnelles et développer son réseau.",
    poster: IMAGES.networking,
    date: dateIn(-12),
    time: "07:30",
    location: "Hôtel Baobab Plateau",
    city: "Abidjan",
    status: "completed",
    capacity: 40,
    registered: 38,
    createdAt: dateTimeAgo(32),
  },
  {
    id: "evt-005",
    title: "Atelier Leadership & posture professionnelle",
    description:
      "Atelier intensif sur la prise de parole, la négociation et la conduite de projet, animé par des expertes du secteur.",
    poster: IMAGES.eventFormation,
    date: dateIn(-26),
    time: "09:00",
    location: "Espace Akwaba, Cocody",
    city: "Abidjan",
    status: "completed",
    capacity: 30,
    registered: 28,
    createdAt: dateTimeAgo(48),
  },
  {
    id: "evt-006",
    title: "Forum métiers de l'hospitalité",
    description:
      "Rencontre entre établissements, écoles et candidats autour des opportunités de carrière du secteur.",
    poster: IMAGES.eventHotel,
    date: dateIn(-41),
    time: "10:00",
    location: "Palais des Congrès",
    city: "Abidjan",
    status: "completed",
    capacity: 250,
    registered: 214,
    createdAt: dateTimeAgo(70),
  },
];

export const seedApplications: Application[] = [
  {
    id: "app-001",
    firstName: "Akissi",
    lastName: "Kouadio",
    email: "akissi.kouadio@example.ci",
    phone: "+225 07 08 12 34 56",
    company: "Résidence Akwaba",
    function: "Assistante de direction",
    city: "Abidjan",
    message:
      "Je souhaite rejoindre l'AFSHCI pour échanger avec d'autres professionnelles et participer aux formations proposées.",
    submittedAt: dateTimeAgo(0, 7, 42),
    status: "pending",
  },
  {
    id: "app-002",
    firstName: "Awa",
    lastName: "Fofana",
    email: "awa.fofana@example.ci",
    phone: "+225 05 04 87 65 43",
    company: "Hôtel Les Jardins d'Abidjan",
    function: "Chef de cuisine",
    city: "Abidjan",
    message:
      "Cheffe de cuisine depuis six ans, je souhaite contribuer aux actions de valorisation des métiers et développer mon réseau.",
    submittedAt: dateTimeAgo(1, 14, 10),
    status: "pending",
  },
  {
    id: "app-003",
    firstName: "Nadège",
    lastName: "Konan",
    email: "nadege.konan@example.ci",
    phone: "+225 01 02 45 78 90",
    company: "Ivoire Événements",
    function: "Responsable événementiel",
    city: "Abidjan",
    message:
      "Je travaille dans l'organisation d'événements hôteliers et je serais ravie de mettre mon expérience au service de la commission Événements.",
    submittedAt: dateTimeAgo(3, 9, 25),
    status: "pending",
  },
  {
    id: "app-004",
    firstName: "Tenin",
    lastName: "Bamba",
    email: "tenin.bamba@example.ci",
    phone: "+225 07 06 33 22 11",
    company: "Maison d'hôtes Kôrô",
    function: "Propriétaire",
    city: "Yamoussoukro",
    message:
      "Je dirige une maison d'hôtes et je cherche à me former sur la gestion et la qualité de service.",
    submittedAt: dateTimeAgo(5, 16, 0),
    status: "pending",
  },
  {
    id: "app-005",
    firstName: "Grâce",
    lastName: "N'Dri",
    email: "grace.ndri@example.ci",
    phone: "+225 05 09 77 66 55",
    company: "Lagune Bleue Hôtel",
    function: "Spa Manager",
    city: "Abidjan",
    message:
      "Je souhaite adhérer à l'association pour participer aux rencontres et aux formations de la commission Formation.",
    submittedAt: dateTimeAgo(7, 10, 30),
    status: "info",
    note: "Merci de nous transmettre une attestation d'emploi récente.",
  },
  {
    id: "app-006",
    firstName: "Sonia",
    lastName: "Bamba",
    email: "sonia.bamba@example.ci",
    phone: "+225 01 03 55 44 33",
    company: "Hôtel Les Palmiers",
    function: "Responsable hébergement",
    city: "Assinie",
    message:
      "Je souhaite rejoindre l'AFSHCI et m'impliquer dans les actions de mentorat.",
    submittedAt: dateTimeAgo(14, 11, 15),
    status: "approved",
    processedAt: dateTimeAgo(12, 15, 0),
    processedBy: "Fatou Diarra",
    note: "Dossier complet. Membre ajoutée au registre.",
  },
  {
    id: "app-007",
    firstName: "Estelle",
    lastName: "Boni",
    email: "estelle.boni@example.ci",
    phone: "+225 07 02 99 88 77",
    company: "Indépendante",
    function: "Consultante",
    city: "Abidjan",
    message: "Demande d'adhésion.",
    submittedAt: dateTimeAgo(20, 13, 45),
    status: "rejected",
    processedAt: dateTimeAgo(18, 10, 20),
    processedBy: "Fatou Diarra",
    note: "Activité professionnelle hors du périmètre de l'association.",
  },
];

export const seedPartners: Partner[] = [
  {
    id: "part-001",
    name: "Ministère du Tourisme et des Loisirs",
    description:
      "Partenaire institutionnel de l'association pour la promotion des métiers du tourisme et de l'hospitalité.",
    email: "contact@tourisme.gouv.ci",
    phone: "+225 27 20 25 10 00",
    website: "https://tourisme.gouv.ci",
    category: "Institution",
    active: true,
    createdAt: dateTimeAgo(400),
  },
  {
    id: "part-002",
    name: "Groupe Hôtelier Ivoire",
    description:
      "Groupe hôtelier national engagé aux côtés de l'AFSHCI pour la formation et l'évolution professionnelle des femmes.",
    email: "partenariats@ghi.ci",
    phone: "+225 27 22 49 80 10",
    website: "https://ghi.ci",
    category: "Hospitalité",
    active: true,
    createdAt: dateTimeAgo(320),
  },
  {
    id: "part-003",
    name: "École Hôtelière de Cocody",
    description:
      "Établissement de formation partenaire, impliqué dans le programme Mentor'Elles et les bourses d'études.",
    email: "direction@ehc.ci",
    phone: "+225 27 22 44 55 66",
    website: "https://ehc.ci",
    category: "Formation",
    active: true,
    createdAt: dateTimeAgo(300),
  },
  {
    id: "part-004",
    name: "Fondation Akwaba",
    description:
      "Fonds de dotation qui soutient les programmes d'insertion et de mentorat des jeunes femmes.",
    email: "contact@fondation-akwaba.ci",
    phone: "+225 27 20 30 40 50",
    website: "https://fondation-akwaba.ci",
    category: "Mécénat",
    active: true,
    createdAt: dateTimeAgo(260),
  },
  {
    id: "part-005",
    name: "Lagune Bleue Hôtel",
    description:
      "Établissement hôte des rencontres professionnelles et partenaire des petits-déjeuners networking.",
    email: "events@lagunebleue.ci",
    phone: "+225 27 21 76 54 32",
    website: "https://lagunebleue.ci",
    category: "Hospitalité",
    active: true,
    createdAt: dateTimeAgo(210),
  },
  {
    id: "part-006",
    name: "Ivoire Événements",
    description:
      "Agence événementielle accompagnant l'association dans l'organisation de ses temps forts.",
    email: "bonjour@ivoire-evenements.ci",
    phone: "+225 27 22 33 44 55",
    website: "https://ivoire-evenements.ci",
    category: "Événementiel",
    active: true,
    createdAt: dateTimeAgo(180),
  },
  {
    id: "part-007",
    name: "Banque de l'Union Côtière",
    description:
      "Partenaire financier des programmes de bourses et d'accompagnement à l'entrepreneuriat des membres.",
    email: "fondation@buc.ci",
    phone: "+225 27 20 31 41 51",
    website: "https://buc.ci",
    category: "Finance",
    active: true,
    createdAt: dateTimeAgo(120),
  },
  {
    id: "part-008",
    name: "Delmas Conseil",
    description:
      "Cabinet de conseil en stratégie touristique, partenaire des travaux de prospective de l'association.",
    email: "contact@delmas-conseil.ci",
    phone: "+225 27 22 10 20 30",
    website: "https://delmas-conseil.ci",
    category: "Conseil",
    active: false,
    createdAt: dateTimeAgo(90),
  },
  {
    id: "part-009",
    name: "Office Ivoirien du Tourisme",
    description:
      "Partenaire public mobilisé sur la promotion de la destination et la valorisation des métiers de l'accueil.",
    email: "partenariats@tourisme.ci",
    phone: "+225 27 20 25 12 00",
    website: "https://tourisme.ci",
    category: "Institution",
    active: true,
    createdAt: dateTimeAgo(75),
  },
  {
    id: "part-010",
    name: "Hôtel Palace Yamoussoukro",
    description:
      "Établissement hôte du Forum de l'Innovation et partenaire des rencontres professionnelles du centre du pays.",
    email: "direction@hotelpalace.ci",
    phone: "+225 27 30 64 20 20",
    website: "https://hotelpalace.ci",
    category: "Hospitalité",
    active: true,
    createdAt: dateTimeAgo(62),
  },
  {
    id: "part-011",
    name: "Média Hospitality Africa",
    description:
      "Média spécialisé dans l'hospitalité africaine, partenaire de la visibilité des actions et des portraits de l'AFSHCI.",
    email: "redaction@hospitalityafrica.ci",
    phone: "+225 27 22 18 40 10",
    website: "https://hospitalityafrica.ci",
    category: "Média",
    active: true,
    createdAt: dateTimeAgo(48),
  },
  {
    id: "part-012",
    name: "Institut Supérieur de Tourisme",
    description:
      "Établissement de formation partenaire des bourses et du programme de mentorat destiné aux étudiantes.",
    email: "contact@ist-tourisme.ci",
    phone: "+225 27 22 36 72 18",
    website: "https://ist-tourisme.ci",
    category: "Formation",
    active: false,
    createdAt: dateTimeAgo(36),
  },
];

export const seedAlbums: Album[] = [
  { id: "alb-001", name: "Événements", description: "Galas, cérémonies et temps forts de l'association.", cover: IMAGES.gala, createdAt: dateTimeAgo(200) },
  { id: "alb-002", name: "Formations", description: "Ateliers, masterclasses et sessions de renforcement des capacités.", cover: IMAGES.formation, createdAt: dateTimeAgo(160) },
  { id: "alb-003", name: "Institutionnel", description: "Rencontres institutionnelles et vie de l'association.", cover: IMAGES.institution, createdAt: dateTimeAgo(140) },
  { id: "alb-004", name: "Hospitalité", description: "Portraits d'établissements et savoir-faire du secteur.", cover: IMAGES.hotellerie, createdAt: dateTimeAgo(90) },
];

export const seedMedia: MediaItem[] = [
  { id: "med-001", name: "Gala d'excellence — salle", type: "image", url: IMAGES.eventGala, albumId: "alb-001", description: "Salle du gala avant l'ouverture des portes.", size: "1,8 Mo", createdAt: dateTimeAgo(2) },
  { id: "med-002", name: "Atelier leadership", type: "image", url: IMAGES.formation, albumId: "alb-002", description: "Session de travail avec les membres de la commission Formation.", size: "2,1 Mo", createdAt: dateTimeAgo(6) },
  { id: "med-003", name: "Réception de l'hôtel", type: "image", url: IMAGES.lobby, albumId: "alb-004", description: "Espace d'accueil partenaire à Abidjan.", size: "1,4 Mo", createdAt: dateTimeAgo(9) },
  { id: "med-004", name: "Table gastronomique", type: "image", url: IMAGES.restaurant, albumId: "alb-004", description: "Art de la table et service à la française.", size: "1,2 Mo", createdAt: dateTimeAgo(12) },
  { id: "med-005", name: "Remise des bourses — temps fort", type: "video", url: "https://videos.afshci.demo/bourses-2026.mp4", poster: IMAGES.eventGala, albumId: "alb-001", description: "Séquence vidéo de la cérémonie de remise des bourses 2026 (démo).", size: "24,3 Mo", createdAt: dateTimeAgo(18) },
  { id: "med-006", name: "Assemblée générale", type: "image", url: IMAGES.conference, albumId: "alb-003", description: "Vue de la salle lors de l'assemblée générale.", size: "1,9 Mo", createdAt: dateTimeAgo(30) },
  { id: "med-007", name: "Interview de la présidente", type: "video", url: "https://videos.afshci.demo/interview-presidente.mp4", poster: IMAGES.leadership, albumId: "alb-003", description: "Entretien de la présidente sur les priorités de l'association (démo).", size: "18,7 Mo", createdAt: dateTimeAgo(36) },
  { id: "med-008", name: "Équipe en réunion", type: "image", url: IMAGES.equipe, albumId: "alb-003", description: "Travail de la commission Communication.", size: "1,7 Mo", createdAt: dateTimeAgo(42) },
  { id: "med-009", name: "Salle de conférence", type: "image", url: IMAGES.salle, albumId: "alb-001", description: "Configuration de la salle pour le gala annuel.", size: "2,4 Mo", createdAt: dateTimeAgo(50) },
  { id: "med-010", name: "Hôtel et piscine", type: "image", url: IMAGES.hotellerie, albumId: "alb-004", description: "Extérieur d'un établissement partenaire.", size: "2,0 Mo", createdAt: dateTimeAgo(65) },
  { id: "med-011", name: "Rencontre networking", type: "image", url: IMAGES.networking, albumId: "alb-001", description: "Petit-déjeuner des membres à Abidjan.", size: "1,5 Mo", createdAt: dateTimeAgo(72) },
  { id: "med-012", name: "Bâtiment institutionnel", type: "image", url: IMAGES.institution, albumId: "alb-003", description: "Locaux de l'association à Cocody.", size: "1,1 Mo", createdAt: dateTimeAgo(90) },
];

export const seedPages: SitePage[] = [
  {
    id: "page-001",
    slug: "accueil",
    title: "Accueil",
    description:
      "Les femmes de l'hospitalité ivoirienne, ensemble pour un secteur plus inclusif et plus fort.",
    content:
      "L'Association des Femmes du Secteur Hôtelier de Côte d'Ivoire fédère les professionnelles de l'hôtellerie, de la restauration et du tourisme. Elle valorise leurs parcours, renforce leurs compétences et porte leur voix auprès des institutions et des entreprises.\n\nDepuis sa création, l'AFSHCI agit pour une meilleure représentation des femmes aux postes de responsabilité, pour la transmission des savoir-faire et pour l'attractivité des métiers de l'hospitalité.\n\nRejoignez un réseau engagé, bienveillant et tourné vers l'excellence.",
    image: IMAGES.banniere,
    published: true,
    updatedAt: dateTimeAgo(2),
  },
  {
    id: "page-002",
    slug: "presentation",
    title: "Présentation de l'association",
    description:
      "Une association née de la volonté de rassembler les femmes du secteur hôtelier autour de valeurs communes.",
    content:
      "Créée par un groupe de professionnelles de l'hôtellerie, l'AFSHCI est aujourd'hui un lieu de rencontre, d'entraide et de progression pour les femmes qui font vivre l'hospitalité ivoirienne, de la réception à la direction générale.\n\nNotre association se veut un espace ouvert à toutes les générations : fondatrices, cadres confirmées, jeunes diplômées et étudiantes. Cette diversité est notre richesse et le moteur de nos actions.\n\nNous croyons en une profession qui reconnaît les talents, favorise l'égalité des chances et place l'humain au cœur de chaque expérience.",
    image: IMAGES.equipe,
    published: true,
    updatedAt: dateTimeAgo(6),
  },
  {
    id: "page-003",
    slug: "gouvernance",
    title: "Gouvernance",
    description:
      "Le conseil d'administration et les commissions qui font vivre le projet associatif au quotidien.",
    content:
      "L'AFSHCI est dirigée par un conseil d'administration composé de membres élues lors de l'assemblée générale. Le bureau exécutif assure la mise en œuvre des orientations stratégiques et la coordination des activités.\n\nQuatre commissions permanentes structurent notre action : Événements, Formation & Carrières, Adhésions & Accueil, Communication & Partenariats. Chaque commission est pilotée par une présidente et réunit des membres bénévoles.\n\nLa gouvernance de l'association repose sur des principes de transparence, de collégialité et de redevabilité. Les rapports d'activités et comptes annuels sont présentés chaque année en assemblée générale.",
    image: IMAGES.gouvernance,
    published: true,
    updatedAt: dateTimeAgo(12),
  },
  {
    id: "page-004",
    slug: "missions",
    title: "Nos missions",
    description:
      "Valoriser, former, connecter et représenter : quatre engagements au service des femmes de l'hospitalité.",
    content:
      "Valoriser : faire connaître les parcours et les réussites des femmes du secteur à travers des portraits, des distinctions et des prises de parole publiques.\n\nFormer : proposer des formations accessibles et exigeantes pour renforcer les compétences techniques, managériales et entrepreneuriales de nos membres.\n\nConnecter : créer des espaces de rencontre et de mentorat entre professionnelles, entreprises partenaires et écoles hôtelières.\n\nReprésenter : porter les préoccupations des femmes de l'hospitalité auprès des institutions, des organisations professionnelles et des médias.",
    image: IMAGES.leadership,
    published: true,
    updatedAt: dateTimeAgo(15),
  },
  {
    id: "page-005",
    slug: "activites",
    title: "Nos activités",
    description:
      "Rencontres, formations, événements et programmes de mentorat tout au long de l'année.",
    content:
      "L'AFSHCI propose un calendrier annuel de rencontres professionnelles : petits-déjeuners networking, ateliers thématiques, masterclasses, assemblées générales et gala d'excellence.\n\nLe programme Mentor'Elles met en relation des professionnelles expérimentées et de jeunes femmes en début de carrière pour un accompagnement de neuf mois. Il est complété par des bourses d'études destinées aux étudiantes des écoles hôtelières.\n\nRetrouvez les prochaines dates dans notre agenda et inscrivez-vous directement en ligne.",
    image: IMAGES.gala,
    published: true,
    updatedAt: dateTimeAgo(4),
  },
  {
    id: "page-006",
    slug: "partenaires",
    title: "Nos partenaires",
    description:
      "Institutions, entreprises et écoles qui s'engagent aux côtés de l'AFSHCI.",
    content:
      "Les partenaires de l'AFSHCI partagent notre conviction : la diversité et la qualité des talents sont des leviers essentiels pour l'avenir de l'hospitalité ivoirienne.\n\nNos partenariats prennent différentes formes : soutien financier aux programmes de bourses, mise à disposition de salles et d'établissements, formation, mentorat, visibilité et participation aux groupes de travail.\n\nVous souhaitez rejoindre nos partenaires ? Écrivez-nous à partenariats@afshci.ci pour échanger sur les modalités de collaboration.",
    image: IMAGES.partenariat,
    published: true,
    updatedAt: dateTimeAgo(20),
  },
  {
    id: "page-007",
    slug: "contact",
    title: "Contact",
    description:
      "Une question, un projet, une envie de rejoindre l'association ? Écrivez-nous.",
    content:
      "Siège social : Cocody, Riviera 3, Abidjan, Côte d'Ivoire.\n\nTéléphone : +225 27 22 49 80 00.\n\nCourriel : contact@afshci.ci.\n\nHoraires d'accueil : du lundi au vendredi, de 8 h 30 à 17 h 00. Notre équipe vous répond sous deux jours ouvrés.",
    image: IMAGES.institution,
    published: true,
    updatedAt: dateTimeAgo(10),
  },
];

export const seedNewsletters: Newsletter[] = [
  {
    id: "nl-001",
    subject: "AFSHCI Infos #24 — Les temps forts du mois",
    preheader: "Gala, formation leadership et nouvelles membres : l'actualité de l'association.",
    content:
      "Chères membres,\n\nLe mois a été riche en rencontres et en projets. Retrouvez dans cette édition le calendrier du Gala d'excellence, le retour sur l'atelier leadership et les prochains rendez-vous de la commission Formation.\n\nBien chaleureusement,\nL'équipe AFSHCI",
    audience: "Tous les membres",
    channels: ["email", "whatsapp"],
    status: "sent",
    sentAt: dateTimeAgo(18, 9, 0),
    recipients: 214,
    openRate: 62.4,
    createdAt: dateTimeAgo(21),
  },
  {
    id: "nl-002",
    subject: "Gala d'excellence 2026 : réservez votre table",
    preheader: "Une soirée pour célébrer les femmes de l'hospitalité ivoirienne.",
    content:
      "Chères membres,\n\nNous avons le plaisir de vous convier au Gala d'excellence AFSHCI 2026. Une soirée de reconnaissance, de partage et de mobilisation pour les bourses d'études.\n\nInformations pratiques et réservations : contact@afshci.ci.\n\nAu plaisir de vous y retrouver.",
    audience: "Tous les membres",
    channels: ["whatsapp"],
    status: "scheduled",
    scheduledAt: dateTimeIn(6, 9),
    recipients: 232,
    createdAt: dateTimeAgo(2),
  },
  {
    id: "nl-003",
    subject: "Programme Mentor'Elles : appel à candidatures 2027",
    preheader: "Devenez mentor ou mentorée de la nouvelle promotion.",
    content:
      "Chères membres,\n\nLe programme Mentor'Elles ouvre sa nouvelle promotion. Nous recherchons vingt mentors et vingt mentorées pour un accompagnement de neuf mois.\n\nLes candidatures sont ouvertes jusqu'au 30 du mois. Écrivez à formation@afshci.ci pour recevoir le dossier.",
    audience: "Membres actives",
    channels: ["email"],
    status: "sent",
    sentAt: dateTimeAgo(35, 8, 30),
    recipients: 198,
    openRate: 58.1,
    createdAt: dateTimeAgo(38),
  },
  {
    id: "nl-004",
    subject: "Bienvenue aux nouvelles membres",
    preheader: "Un message d'accueil et les premières clés pour profiter du réseau.",
    content:
      "Bonjour et bienvenue à l'AFSHCI,\n\nNous sommes ravis de vous compter parmi nous. Vous trouverez dans ce message les informations utiles pour participer à vos premières activités et rejoindre une commission.\n\nÀ très bientôt.",
    audience: "Nouvelles membres",
    channels: ["email", "whatsapp"],
    status: "draft",
    recipients: 12,
    createdAt: dateTimeAgo(1),
  },
  {
    id: "nl-005",
    subject: "Spécial partenaires — Perspectives 2027",
    preheader: "Les projets de l'association et les opportunités de collaboration.",
    content:
      "Chers partenaires,\n\nL'année 2026 s'achève avec de belles réussites collectives. Nous vous présentons nos priorités pour 2027 et les différentes façons de poursuivre notre collaboration.\n\nMerci pour votre confiance.",
    audience: "Partenaires",
    channels: ["email"],
    status: "draft",
    recipients: 8,
    createdAt: dateTimeAgo(4),
  },
];

export const seedSocialPosts: SocialPost[] = [
  {
    id: "post-001",
    platform: "linkedin",
    content:
      "📣 Gala d'excellence AFSHCI 2026. Une soirée pour honorer les femmes qui font l'hospitalité ivoirienne. Réservations ouvertes auprès du secrétariat. #AFSHCI #Hospitalité #LeadershipAuFéminin",
    status: "scheduled",
    scheduledAt: dateTimeIn(2, 10),
    createdAt: dateTimeAgo(1),
  },
  {
    id: "post-002",
    platform: "linkedin",
    content:
      "Retour en images sur l'atelier Leadership & posture professionnelle. 25 membres réunies pour une journée d'échanges, d'apprentissage et de confiance en soi. Merci à toutes les participantes ! #Formation #FemmesEnHôtellerie",
    status: "published",
    publishedAt: dateTimeAgo(5, 14, 30),
    createdAt: dateTimeAgo(6),
    likes: 84,
  },
  {
    id: "post-003",
    platform: "facebook",
    content:
      "Vous êtes une femme passionnée par l'hôtellerie, la restauration ou le tourisme ? Rejoignez l'AFSHCI et participez à une communauté engageante et bienveillante. Dossier d'adhésion disponible sur afshci.ci.",
    status: "scheduled",
    scheduledAt: dateTimeIn(1, 11),
    createdAt: dateTimeAgo(2),
  },
  {
    id: "post-004",
    platform: "facebook",
    content:
      "Coulisses du Gala : installation de la salle, préparation des distinctions et répétition du protocole. J-26 avant la grande soirée !",
    status: "draft",
    createdAt: dateTimeAgo(0, 10),
  },
  {
    id: "post-005",
    platform: "linkedin",
    content:
      "L'AFSHCI et le Groupe Hôtelier Ivoire signent un partenariat pour la formation et la mobilité professionnelle des femmes du secteur. Une étape importante pour construire une industrie plus inclusive. #Partenariat #Inclusion",
    status: "published",
    publishedAt: dateTimeAgo(10, 9, 0),
    createdAt: dateTimeAgo(11),
    likes: 126,
  },
];

export const seedBanners: Banner[] = [
  {
    id: "ban-001",
    title: "Promouvoir le leadership féminin et l’excellence dans le secteur hôtelier en Côte d’Ivoire",
    subtitle: "Un réseau de professionnelles engagées pour un tourisme ivoirien compétitif, inclusif et innovant.",
    image: "/images/site/hero-woman.jpg",
    link: "/a-propos",
    position: "Accueil — hero",
    active: true,
    startDate: dateAgo(12),
    endDate: dateIn(26),
  },
  {
    id: "ban-002",
    title: "Rejoignez l'AFSHCI",
    subtitle: "Un réseau, des opportunités, une communauté.",
    image: IMAGES.networking,
    link: "/devenir-membre",
    position: "Bandeau actualités",
    active: true,
    startDate: dateAgo(45),
    endDate: dateIn(120),
  },
  {
    id: "ban-003",
    title: "Programme Mentor'Elles 2027",
    subtitle: "Candidatez avant la fin du mois.",
    image: IMAGES.leadership,
    link: "/mentor-elles",
    position: "Accueil — hero",
    active: false,
    startDate: dateIn(20),
    endDate: dateIn(80),
  },
];

export const seedCommissions: Commission[] = [
  {
    id: "com-001",
    name: "Événements",
    description:
      "Conçoit et coordonne les temps forts de l'association : gala, forums, rencontres networking.",
    president: "Aïcha Bamba",
    membersCount: 8,
    status: "active",
    color: "brand",
  },
  {
    id: "com-002",
    name: "Formation & Carrières",
    description:
      "Élabore le plan de formation, le programme de mentorat et les actions d'accompagnement professionnel.",
    president: "Mariam Ouattara",
    membersCount: 6,
    status: "active",
    color: "gold",
  },
  {
    id: "com-003",
    name: "Adhésions & Accueil",
    description:
      "Traite les demandes d'adhésion, accueille les nouvelles membres et suit la vie du registre.",
    president: "Fatou Diarra",
    membersCount: 5,
    status: "active",
    color: "emerald",
  },
  {
    id: "com-004",
    name: "Communication & Partenariats",
    description:
      "Développe la visibilité de l'association, les relations partenaires et la communication éditoriale.",
    president: "Clarisse N'Guessan",
    membersCount: 7,
    status: "active",
    color: "sky",
  },
];

export const seedFaqs: FaqItem[] = [
  {
    id: "faq-001",
    question: "Comment devenir membre de l'AFSHCI ?",
    answer:
      "Toute femme professionnelle du secteur hôtelier, de la restauration ou du tourisme peut adresser une demande d'adhésion via le formulaire en ligne. Le dossier est examiné par la commission Adhésions & Accueil, qui vous contacte sous dix jours ouvrés.",
    category: "Adhésion",
    published: true,
    order: 1,
    updatedAt: dateTimeAgo(12),
  },
  {
    id: "faq-002",
    question: "Quels sont les avantages de l'adhésion ?",
    answer:
      "Les membres bénéficient d'un accès prioritaire aux formations et événements, de tarifs préférentiels, d'un accompagnement professionnel et d'un réseau actif de professionnelles du secteur.",
    category: "Adhésion",
    published: true,
    order: 2,
    updatedAt: dateTimeAgo(12),
  },
  {
    id: "faq-003",
    question: "Comment renouveler mon adhésion ?",
    answer:
      "Le renouvellement s'effectue chaque année à la date anniversaire de votre adhésion. Un message vous est adressé avec les modalités de paiement et le formulaire actualisé.",
    category: "Membre",
    published: true,
    order: 3,
    updatedAt: dateTimeAgo(35),
  },
  {
    id: "faq-004",
    question: "Quels sont les délais de traitement d'une demande ?",
    answer:
      "Les demandes sont traitées dans un délai moyen de dix jours ouvrés. Si des pièces complémentaires sont nécessaires, la commission vous contacte par courriel ou téléphone.",
    category: "Adhésion",
    published: true,
    order: 4,
    updatedAt: dateTimeAgo(20),
  },
  {
    id: "faq-005",
    question: "Puis-je proposer un événement ou un atelier ?",
    answer:
      "Oui. Les membres peuvent soumettre une proposition à la commission Événements. Le projet est étudié en fonction de son intérêt pour le réseau et du calendrier annuel.",
    category: "Événements",
    published: true,
    order: 5,
    updatedAt: dateTimeAgo(18),
  },
  {
    id: "faq-006",
    question: "Comment devenir partenaire de l'association ?",
    answer:
      "Écrivez à partenariats@afshci.ci en précisant votre organisation et le type de collaboration envisagé. Un rendez-vous vous sera proposé pour définir ensemble les modalités du partenariat.",
    category: "Partenariat",
    published: true,
    order: 6,
    updatedAt: dateTimeAgo(40),
  },
  {
    id: "faq-007",
    question: "Où puis-je trouver les documents officiels ?",
    answer:
      "Les statuts, le règlement intérieur et les rapports annuels sont disponibles dans l'espace Documents du site. Les membres disposent également d'un accès depuis leur espace personnel.",
    category: "Documents",
    published: true,
    order: 7,
    updatedAt: dateTimeAgo(28),
  },
  {
    id: "faq-008",
    question: "Comment contacter l'association ?",
    answer:
      "Notre équipe est joignable par téléphone au +225 27 22 49 80 00 et par courriel à contact@afshci.ci, du lundi au vendredi, de 8 h 30 à 17 h 00.",
    category: "Contact",
    published: false,
    order: 8,
    updatedAt: dateTimeAgo(7),
  },
];

export const seedDocuments: DocumentItem[] = [
  { id: "doc-001", name: "Statuts de l'AFSHCI", category: "Documents officiels", type: "PDF", size: "1,2 Mo", published: true, createdAt: dateAgo(365), downloads: 342 },
  { id: "doc-002", name: "Règlement intérieur", category: "Documents officiels", type: "PDF", size: "860 Ko", published: true, createdAt: dateAgo(340), downloads: 287 },
  { id: "doc-003", name: "Guide d'adhésion 2027", category: "Adhésion", type: "PDF", size: "2,4 Mo", published: true, createdAt: dateAgo(40), downloads: 164 },
  { id: "doc-004", name: "Formulaire d'adhésion 2027", category: "Adhésion", type: "DOCX", size: "145 Ko", published: true, createdAt: dateAgo(32), downloads: 203 },
  { id: "doc-005", name: "Rapport d'activités 2025", category: "Rapports", type: "PDF", size: "4,8 Mo", published: true, createdAt: dateAgo(180), downloads: 98 },
  { id: "doc-006", name: "Plan de formation 2027", category: "Formation", type: "XLSX", size: "96 Ko", published: true, createdAt: dateAgo(15), downloads: 57 },
  { id: "doc-007", name: "Kit partenaires 2027", category: "Partenariats", type: "PDF", size: "3,1 Mo", published: false, createdAt: dateAgo(4), downloads: 0 },
  { id: "doc-008", name: "Charte des membres", category: "Documents officiels", type: "PDF", size: "620 Ko", published: true, createdAt: dateAgo(120), downloads: 121 },
];

export const seedActivities: Activity[] = [
  { id: "act-000", user: "Marie K.", action: "Nouvelle demande d'adhésion", module: "Adhésions", date: minutesAgo(12), result: "success" },
  { id: "act-000b", user: "Clarisse N'Guessan", action: "Actualité publiée", module: "Contenus", date: minutesAgo(60), result: "success", details: "« L'AFSHCI au cœur de l'innovation touristique »" },
  { id: "act-000c", user: "Yves Koffi", action: "Événement mis à jour", module: "Événements", date: minutesAgo(180), result: "success", details: "Forum de l'Innovation" },
  { id: "act-000d", user: "Fatou Diarra", action: "Nouveau membre ajouté", module: "Membres", date: minutesAgo(300), result: "success", details: "Hôtel Résidence Eden" },
  { id: "act-001", user: "Awa Kouassi", action: "Connexion à l'interface d'administration", module: "Connexion", date: dateTimeAgo(0, 8, 42), result: "success" },
  { id: "act-002", user: "Clarisse N'Guessan", action: "Publication de l'actualité « Gala d'excellence 2026 »", module: "Contenus", date: dateTimeAgo(2, 9, 36), result: "success" },
  { id: "act-003", user: "Fatou Diarra", action: "Traitement de la demande d'adhésion de Sonia Bamba", module: "Adhésions", date: dateTimeAgo(2, 15, 4), result: "success" },
  { id: "act-004", user: "Yves Koffi", action: "Création de l'événement « Gala d'excellence AFSHCI 2026 »", module: "Événements", date: dateTimeAgo(2, 11, 12), result: "success" },
  { id: "act-005", user: "Awa Kouassi", action: "Modification de la page « Gouvernance »", module: "Contenus", date: dateTimeAgo(3, 16, 25), result: "success" },
  { id: "act-006", user: "Clarisse N'Guessan", action: "Programmation d'une publication LinkedIn", module: "Communication", date: dateTimeAgo(3, 14, 8), result: "success" },
  { id: "act-007", user: "Jean-Marc Adou", action: "Ajout du partenaire « Banque de l'Union Côtière »", module: "Partenaires", date: dateTimeAgo(4, 10, 45), result: "success" },
  { id: "act-008", user: "Fatou Diarra", action: "Ajout de la membre Akissi N'Dri", module: "Membres", date: dateTimeAgo(5, 9, 15), result: "success" },
  { id: "act-009", user: "Clarisse N'Guessan", action: "Import de 6 médias dans l'album Événements", module: "Médias", date: dateTimeAgo(5, 17, 32), result: "success" },
  { id: "act-010", user: "Yves Koffi", action: "Échec de publication — image de couverture trop volumineuse", module: "Médias", date: dateTimeAgo(6, 12, 5), result: "failure" },
  { id: "act-011", user: "Awa Kouassi", action: "Modification des paramètres SEO du site", module: "Paramètres", date: dateTimeAgo(7, 11, 20), result: "success" },
  { id: "act-012", user: "Clarisse N'Guessan", action: "Envoi de la newsletter « AFSHCI Infos #24 »", module: "Communication", date: dateTimeAgo(18, 9, 2), result: "success" },
  { id: "act-013", user: "Fatou Diarra", action: "Rejet de la demande d'adhésion d'Estelle Boni", module: "Adhésions", date: dateTimeAgo(18, 10, 24), result: "success" },
  { id: "act-014", user: "Mariam Touré", action: "Tentative de connexion échouée — compte désactivé", module: "Connexion", date: dateTimeAgo(19, 8, 15), result: "failure" },
  { id: "act-015", user: "Yves Koffi", action: "Mise à jour du statut de l'événement Forum métiers", module: "Événements", date: dateTimeAgo(20, 18, 40), result: "success" },
  { id: "act-016", user: "Jean-Marc Adou", action: "Export de la liste des membres", module: "Membres", date: dateTimeAgo(22, 10, 5), result: "success" },
  { id: "act-017", user: "Awa Kouassi", action: "Mise à jour des permissions du rôle Responsable communication", module: "Paramètres", date: dateTimeAgo(25, 15, 50), result: "success" },
  { id: "act-018", user: "Clarisse N'Guessan", action: "Création du brouillon « Nos membres à l'honneur »", module: "Contenus", date: dateTimeAgo(3, 11, 2), result: "success" },
  { id: "act-019", user: "Fatou Diarra", action: "Demande d'informations complémentaires à Grâce N'Dri", module: "Adhésions", date: dateTimeAgo(8, 9, 40), result: "success" },
  { id: "act-020", user: "Yves Koffi", action: "Annulation de la Journée portes ouvertes", module: "Événements", date: dateTimeAgo(9, 16, 12), result: "success" },
];

export const seedSettings: SiteSettings = {
  name: "Association des Femmes du Secteur Hôtelier de Côte d'Ivoire",
  shortName: "AFSHCI",
  tagline: "Les femmes de l'hospitalité ivoirienne, ensemble.",
  logo: "",
  email: "contact@afshci.ci",
  phone: "+225 27 22 49 80 00",
  address: "Cocody, Riviera 3, rue des Jardins",
  city: "Abidjan, Côte d'Ivoire",
  facebook: "https://www.facebook.com/afshci",
  linkedin: "https://www.linkedin.com/company/afshci",
  instagram: "https://www.instagram.com/afshci",
  footerText:
    "L'AFSHCI œuvre pour la valorisation, la formation et la représentation des femmes du secteur hôtelier en Côte d'Ivoire.",
  seoTitle: "AFSHCI — Femmes du secteur hôtelier de Côte d'Ivoire",
  seoDescription:
    "L'Association des Femmes du Secteur Hôtelier de Côte d'Ivoire fédère, forme et valorise les professionnelles de l'hôtellerie, de la restauration et du tourisme.",
  seoKeywords:
    "AFSHCI, femmes hôtellerie, Côte d'Ivoire, tourisme, restauration, association professionnelle, Abidjan",
  maintenance: false,
};

export const demoAccounts = [
  { email: "admin@afshci.ci", role: "Administrateur", name: "Admin AFSHCI" },
  { email: "communication@afshci.ci", role: "Responsable communication", name: "Clarisse N'Guessan" },
  { email: "membres@afshci.ci", role: "Responsable des membres", name: "Fatou Diarra" },
];

export const DEMO_PASSWORD = "afshci2026";
