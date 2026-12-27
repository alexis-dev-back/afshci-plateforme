import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { PublicLayout } from "@/components/public/PublicLayout";
import { useAuth } from "@/context/AuthContext";
import { HomePage } from "@/pages/public/Home";
import { NotFoundPage } from "@/pages/NotFound";

const AdminLayout = lazy(() => import("@/components/layout/AdminLayout").then((m) => ({ default: m.AdminLayout })));
const LoginPage = lazy(() => import("@/pages/Login").then((m) => ({ default: m.LoginPage })));
const DashboardPage = lazy(() => import("@/pages/Dashboard").then((m) => ({ default: m.DashboardPage })));
const PagesContentPage = lazy(() => import("@/pages/PagesContent").then((m) => ({ default: m.PagesContentPage })));
const NewsPage = lazy(() => import("@/pages/News").then((m) => ({ default: m.NewsPage })));
const EventsPage = lazy(() => import("@/pages/Events").then((m) => ({ default: m.EventsPage })));
const MediaPage = lazy(() => import("@/pages/Media").then((m) => ({ default: m.MediaPage })));
const DocumentsPage = lazy(() => import("@/pages/Documents").then((m) => ({ default: m.DocumentsPage })));
const FaqPage = lazy(() => import("@/pages/Faq").then((m) => ({ default: m.FaqPage })));
const MembersPage = lazy(() => import("@/pages/Members").then((m) => ({ default: m.MembersPage })));
const CotisationsPage = lazy(() => import("@/pages/Cotisations").then((m) => ({ default: m.CotisationsPage })));
const EventRegistrationsPage = lazy(() => import("@/pages/EventRegistrations").then((m) => ({ default: m.EventRegistrationsPage })));
const ApplicationsPage = lazy(() => import("@/pages/Applications").then((m) => ({ default: m.ApplicationsPage })));
const PartnersPage = lazy(() => import("@/pages/Partners").then((m) => ({ default: m.PartnersPage })));
const CommissionsPage = lazy(() => import("@/pages/Commissions").then((m) => ({ default: m.CommissionsPage })));
const CommunicationPage = lazy(() => import("@/pages/Communication").then((m) => ({ default: m.CommunicationPage })));
const UsersRolesPage = lazy(() => import("@/pages/UsersRoles").then((m) => ({ default: m.UsersRolesPage })));
const SettingsPage = lazy(() => import("@/pages/Settings").then((m) => ({ default: m.SettingsPage })));
const ActivityLogPage = lazy(() => import("@/pages/ActivityLog").then((m) => ({ default: m.ActivityLogPage })));
const ProfilePage = lazy(() => import("@/pages/Profile").then((m) => ({ default: m.ProfilePage })));
const AboutPage = lazy(() => import("@/pages/public/About").then((m) => ({ default: m.AboutPage })));
const MembersPublicPage = lazy(() => import("@/pages/public/MembersPublic").then((m) => ({ default: m.MembersPublicPage })));
const ActivitiesPage = lazy(() => import("@/pages/public/Activities").then((m) => ({ default: m.ActivitiesPage })));
const NewsPublicPage = lazy(() => import("@/pages/public/NewsPublic").then((m) => ({ default: m.NewsPublicPage })));
const NewsArticlePage = lazy(() => import("@/pages/public/NewsArticle").then((m) => ({ default: m.NewsArticlePage })));
const PartnersPublicPage = lazy(() => import("@/pages/public/PartnersPublic").then((m) => ({ default: m.PartnersPublicPage })));
const ResourcesPage = lazy(() => import("@/pages/public/Resources").then((m) => ({ default: m.ResourcesPage })));
const JoinPage = lazy(() => import("@/pages/public/Join").then((m) => ({ default: m.JoinPage })));
const LegalNoticePage = lazy(() => import("@/pages/public/LegalPages").then((m) => ({ default: m.LegalNoticePage })));
const PrivacyPage = lazy(() => import("@/pages/public/LegalPages").then((m) => ({ default: m.PrivacyPage })));
const SiteMapPage = lazy(() => import("@/pages/public/LegalPages").then((m) => ({ default: m.SiteMapPage })));

function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // Tant que le serveur n'a pas confirmé la session (/auth/me/), on n'affiche
  // ni l'administration ni la page de connexion.
  if (loading) {
    return (
      <div role="status" className="flex min-h-[100dvh] items-center justify-center bg-canvas px-5 text-sm font-medium text-[#6B2189]">
        Vérification de la session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <Outlet />;
}

export function App() {
  return (
    <Suspense fallback={<div role="status" className="min-h-[40vh] bg-white px-5 py-16 text-center text-sm font-medium text-[#6B2189]">Chargement de la page…</div>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/a-propos" element={<AboutPage />} />
          <Route path="/membres" element={<MembersPublicPage />} />
          <Route path="/activites" element={<ActivitiesPage />} />
          <Route path="/actualites" element={<NewsPublicPage />} />
          <Route path="/actualites/:slug" element={<NewsArticlePage />} />
          <Route path="/partenaires" element={<PartnersPublicPage />} />
          <Route path="/ressources" element={<ResourcesPage />} />
          <Route path="/adherer" element={<JoinPage />} />
          <Route path="/mentions-legales" element={<LegalNoticePage />} />
          <Route path="/politique-confidentialite" element={<PrivacyPage />} />
          <Route path="/plan-du-site" element={<SiteMapPage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="pages" element={<PagesContentPage />} />
            <Route path="actualites" element={<NewsPage />} />
            <Route path="evenements" element={<EventsPage />} />
            <Route path="inscriptions-evenements" element={<EventRegistrationsPage />} />
            <Route path="galerie" element={<MediaPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="membres" element={<MembersPage />} />
            <Route path="cotisations" element={<CotisationsPage />} />
            <Route path="adhesions" element={<ApplicationsPage />} />
            <Route path="partenaires" element={<PartnersPage />} />
            <Route path="commissions" element={<CommissionsPage />} />
            <Route path="communication" element={<Navigate to="/admin/communication/newsletters" replace />} />
            <Route path="communication/newsletters" element={<CommunicationPage section="newsletters" />} />
            <Route path="communication/reseaux-sociaux" element={<CommunicationPage section="social" />} />
            <Route path="communication/bannieres" element={<CommunicationPage section="banners" />} />
            <Route path="utilisateurs" element={<UsersRolesPage />} />
            <Route path="configuration" element={<SettingsPage />} />
            <Route path="journal" element={<ActivityLogPage />} />
            <Route path="profil" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
