import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  Clock3,
  FileText,
  Files,
  GalleryHorizontalEnd,
  Handshake,
  HelpCircle,
  Home,
  Images,
  Mail,
  Network,
  Newspaper,
  Settings,
  Share2,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";

import type { PermissionModule } from "@/types";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: "applications";
  /** Module de permissions requis pour afficher l'entrée (contrôle serveur). */
  module?: PermissionModule;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    label: "Principal",
    items: [{ label: "Tableau de bord", to: "/admin", icon: Home }],
  },
  {
    label: "Contenus du site",
    items: [
      { label: "Pages", to: "/admin/pages", icon: FileText, module: "content" },
      { label: "Actualités", to: "/admin/actualites", icon: Newspaper, module: "content" },
      { label: "Événements", to: "/admin/evenements", icon: CalendarDays, module: "events" },
      { label: "Galerie média", to: "/admin/galerie", icon: Images, module: "content" },
      { label: "Documents", to: "/admin/documents", icon: Files, module: "content" },
      { label: "FAQ", to: "/admin/faq", icon: HelpCircle, module: "content" },
    ],
  },
  {
    label: "Gestion de l'association",
    items: [
      { label: "Membres", to: "/admin/membres", icon: Users, module: "members" },
      { label: "Demandes d'adhésion", to: "/admin/adhesions", icon: UserPlus, badge: "applications", module: "applications" },
      { label: "Partenaires", to: "/admin/partenaires", icon: Handshake, module: "partners" },
      { label: "Commissions", to: "/admin/commissions", icon: Network, module: "content" },
    ],
  },
  {
    label: "Communication",
    items: [
      { label: "Newsletters", to: "/admin/communication/newsletters", icon: Mail, module: "communication" },
      { label: "Publications réseaux", to: "/admin/communication/reseaux-sociaux", icon: Share2, module: "communication" },
      { label: "Bannières / Sliders", to: "/admin/communication/bannieres", icon: GalleryHorizontalEnd, module: "communication" },
    ],
  },
  {
    label: "Paramètres",
    items: [
      { label: "Utilisateurs & rôles", to: "/admin/utilisateurs", icon: ShieldCheck, module: "settings" },
      { label: "Configuration du site", to: "/admin/configuration", icon: Settings, module: "settings" },
      { label: "Journal d'activités", to: "/admin/journal", icon: Clock3, module: "settings" },
    ],
  },
];

export const routeTitles: Record<string, string> = {
  "/admin": "Tableau de bord",
  "/admin/pages": "Gestion des pages",
  "/admin/actualites": "Actualités",
  "/admin/evenements": "Événements",
  "/admin/galerie": "Galerie média",
  "/admin/documents": "Documents",
  "/admin/faq": "FAQ",
  "/admin/membres": "Membres",
  "/admin/adhesions": "Demandes d'adhésion",
  "/admin/partenaires": "Partenaires",
  "/admin/commissions": "Commissions",
  "/admin/communication": "Communication",
  "/admin/communication/newsletters": "Newsletters",
  "/admin/communication/reseaux-sociaux": "Publications réseaux sociaux",
  "/admin/communication/bannieres": "Bannières et sliders",
  "/admin/utilisateurs": "Utilisateurs et rôles",
  "/admin/configuration": "Configuration du site",
  "/admin/journal": "Journal des activités",
  "/admin/profil": "Mon profil",
};

export function getRouteTitle(pathname: string): string {
  return routeTitles[pathname] ?? "Administration";
}
