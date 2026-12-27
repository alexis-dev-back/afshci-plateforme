from django.http import JsonResponse
from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("members", views.MemberViewSet, basename="members")
router.register("cotisations", views.CotisationViewSet, basename="cotisations")
router.register("news", views.NewsViewSet, basename="news")
router.register("events", views.EventViewSet, basename="events")
router.register("event-registrations", views.EventRegistrationViewSet, basename="event-registrations")
router.register("applications", views.ApplicationViewSet, basename="applications")
router.register("partners", views.PartnerViewSet, basename="partners")
router.register("albums", views.AlbumViewSet, basename="albums")
router.register("media", views.MediaViewSet, basename="media")
router.register("pages", views.SitePageViewSet, basename="pages")
router.register("newsletters", views.NewsletterViewSet, basename="newsletters")
router.register(
    "newsletter-subscriptions",
    views.NewsletterSubscriberViewSet,
    basename="newsletter-subscriptions",
)
router.register("social-posts", views.SocialPostViewSet, basename="social-posts")
router.register("banners", views.BannerViewSet, basename="banners")
router.register("roles", views.RoleViewSet, basename="roles")
router.register("activities", views.ActivityViewSet, basename="activities")
router.register("faqs", views.FaqViewSet, basename="faqs")
router.register("documents", views.DocumentViewSet, basename="documents")
router.register("commissions", views.CommissionViewSet, basename="commissions")
router.register("users", views.UserViewSet, basename="users")


def health(_request):
    return JsonResponse({"status": "ok", "service": "AFSHCI API"})


urlpatterns = [
    path("health/", health),
    path("auth/csrf/", views.csrf_view, name="auth-csrf"),
    path("auth/login/", views.LoginView.as_view(), name="auth-login"),
    path("auth/me/", views.MeView.as_view(), name="auth-me"),
    path("auth/logout/", views.LogoutView.as_view(), name="auth-logout"),
    path("auth/profile/", views.ProfileView.as_view(), name="auth-profile"),
    path(
        "auth/sessions/revoke-others/",
        views.RevokeOtherSessionsView.as_view(),
        name="auth-revoke-others",
    ),
    path("bootstrap/public/", views.PublicBootstrapView.as_view(), name="bootstrap-public"),
    path("bootstrap/admin/", views.AdminBootstrapView.as_view(), name="bootstrap-admin"),
    path("settings/", views.SettingsView.as_view(), name="settings"),
    path("", include(router.urls)),
]
