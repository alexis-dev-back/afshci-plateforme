"""Vues de l'API AFSHCI.

Sécurité : toutes les vérifications (authentification, session, CSRF, rôles,
permissions par module, validation des données, champs sensibles, journalisation)
sont faites côté serveur. Le front-end ne reçoit que les données et permissions
calculées ici.
"""

from django.contrib.auth import authenticate, login, logout
from django.contrib.sessions.models import Session
from django.db import IntegrityError, transaction
from django.db.models import F, Sum
from django.shortcuts import get_object_or_404
from django.middleware.csrf import get_token
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import PermissionDenied, ValidationError as DRFValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from . import serializers as s
from .authentication import enforce_csrf
from .models import (
    Activity,
    Album,
    Application,
    Banner,
    Commission,
    CotisationPayment,
    DocumentItem,
    EventItem,
    EventRegistration,
    FaqItem,
    MediaItem,
    Member,
    MemberCotisation,
    NewsArticle,
    Newsletter,
    NewsletterSubscriber,
    Partner,
    Role,
    SitePage,
    SiteSettings,
    SocialPost,
    User,
    user_preferences,
)
from .permissions import (
    HasModulePermission,
    normalize_permissions,
    permissions_for_user,
    required_action_for,
)


def get_settings():
    obj = SiteSettings.objects.order_by("id").first()
    if obj is None:
        obj = SiteSettings.objects.create()
    return obj


def full_name(user):
    if user is None:
        return "Site public"
    name = f"{user.firstName} {user.lastName}".strip()
    return name or user.email


def request_data(request):
    """Retourne le corps JSON sous forme de dictionnaire (jamais une liste)."""
    data = request.data
    return data if hasattr(data, "get") else {}


def record_activity(user, action, module, result="success", details=""):
    """Journalise une action côté serveur (l'auteur et la date ne viennent jamais du client)."""
    Activity.objects.create(
        user=full_name(user),
        action=action,
        module=module,
        result=result if result in ("success", "failure") else "success",
        details=str(details or "")[:2000],
        date=timezone.now().isoformat(),
    )


def session_payload(user):
    role = Role.objects.filter(pk=user.roleId).first()
    permissions = normalize_permissions(role.permissions) if role else normalize_permissions({})
    data = s.SessionUserSerializer(user).data
    data["permissions"] = permissions
    data["role"] = (
        {
            "id": role.id,
            "name": role.name,
            "description": role.description,
            "permissions": permissions,
            "locked": role.locked,
        }
        if role
        else None
    )
    data["preferences"] = user_preferences(user)
    return data


def is_super_admin(user):
    return getattr(user, "roleId", "") == "super-admin"


# ---------------------------------------------------------------------------
# Authentification (session Django + cookie HttpOnly, CSRF)
# ---------------------------------------------------------------------------


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request):
        enforce_csrf(request)
        data = request_data(request)
        email = str(data.get("email") or "").strip().lower()
        password = str(data.get("password") or "")
        if not email or not password:
            return Response(
                {"detail": "Renseignez votre adresse e-mail et votre mot de passe."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = authenticate(request, email=email, password=password)
        if user is None:
            return Response(
                {"detail": "Adresse e-mail ou mot de passe incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if user.status != "active" or not user.is_active:
            return Response(
                {"detail": "Ce compte a été désactivé. Contactez le super administrateur de l'association."},
                status=status.HTTP_403_FORBIDDEN,
            )
        now = timezone.now()
        user.lastLogin = now.isoformat()
        user.last_login = now
        user.save(update_fields=["lastLogin", "last_login", "is_active"])
        # Ouvre une session serveur (cookie HttpOnly) et fait tourner le jeton CSRF.
        login(request, user)
        csrf_token = get_token(request)
        record_activity(user, "Connexion à l'interface d'administration", "Connexion")
        return Response({"user": session_payload(user), "csrfToken": csrf_token})


class MeView(APIView):
    """Unique source de vérité de l'état de connexion pour le front-end."""

    permission_classes = [AllowAny]

    def get(self, request):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated or not user.is_active:
            return Response({"detail": "Session expirée ou inexistante."}, status=status.HTTP_401_UNAUTHORIZED)
        # Renouvelle le cookie CSRF pour les prochaines requêtes authentifiées.
        csrf_token = get_token(request)
        return Response({"user": session_payload(user), "csrfToken": csrf_token})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        record_activity(request.user, "Déconnexion de l'interface", "Connexion")
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProfileView(APIView):
    """Mise à jour de son propre profil (identité et préférences de notification)."""

    permission_classes = [IsAuthenticated]

    def patch(self, request):
        serializer = s.ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        record_activity(request.user, "Mise à jour de son profil utilisateur", "Paramètres")
        return Response({"user": session_payload(request.user)})

    def put(self, request):
        return self.patch(request)


class RevokeOtherSessionsView(APIView):
    """Ferme toutes les autres sessions ouvertes pour le compte connecté."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        current_key = getattr(request.session, "session_key", None)
        revoked = 0
        for session in Session.objects.filter(expire_date__gt=timezone.now()):
            try:
                data = session.get_decoded()
            except Exception:  # session corrompue ou illisible : on l'ignore
                continue
            if data.get("_auth_user_id") == str(request.user.pk) and session.session_key != current_key:
                session.delete()
                revoked += 1
        record_activity(request.user, "Révocation des autres sessions", "Connexion")
        return Response({"revoked": revoked})


# ---------------------------------------------------------------------------
# Chargement initial (public ou administrateur)
# ---------------------------------------------------------------------------


def _public_payload():
    members = (
        Member.objects.filter(status="active", publicProfile=True)
        .exclude(email__iendswith="@example.ci")
    )
    return {
        "news": s.NewsArticleSerializer(NewsArticle.objects.filter(status="published"), many=True).data,
        "events": s.EventItemSerializer(EventItem.objects.all(), many=True).data,
        "eventRegistrations": [],
        "cotisations": [],
        "members": s.MemberSerializer(members, many=True).data,
        "partners": s.PartnerSerializer(Partner.objects.filter(active=True), many=True).data,
        "pages": s.SitePageSerializer(SitePage.objects.filter(published=True), many=True).data,
        "faqs": s.FaqItemSerializer(FaqItem.objects.filter(published=True), many=True).data,
        "documents": s.DocumentItemSerializer(DocumentItem.objects.filter(published=True), many=True).data,
        "commissions": s.CommissionSerializer(Commission.objects.all(), many=True).data,
        "banners": s.BannerSerializer(Banner.objects.filter(active=True), many=True).data,
        "settings": s.SiteSettingsSerializer(get_settings()).data,
        "applications": [],
        "newsletters": [],
        "socialPosts": [],
        "users": [],
        "roles": [],
        "activities": [],
        "media": [],
        "albums": [],
    }


def _admin_payload(user):
    """Ne renvoie que les collections que le rôle de l'utilisateur peut consulter."""
    perms = permissions_for_user(user)

    def can(module):
        return perms[module]["view"]

    data = {
        "news": [],
        "events": [],
        "eventRegistrations": [],
        "cotisations": [],
        "members": [],
        "partners": [],
        "pages": [],
        "faqs": [],
        "documents": [],
        "commissions": [],
        "banners": [],
        "applications": [],
        "newsletters": [],
        "socialPosts": [],
        "users": [],
        "roles": [],
        "activities": [],
        "media": [],
        "albums": [],
    }
    if can("content"):
        data["news"] = s.NewsArticleSerializer(NewsArticle.objects.all(), many=True).data
        data["pages"] = s.SitePageSerializer(SitePage.objects.all(), many=True).data
        data["faqs"] = s.FaqItemSerializer(FaqItem.objects.all(), many=True).data
        data["documents"] = s.DocumentItemSerializer(DocumentItem.objects.all(), many=True).data
        data["commissions"] = s.CommissionSerializer(Commission.objects.all(), many=True).data
        data["media"] = s.MediaItemSerializer(MediaItem.objects.all(), many=True).data
        data["albums"] = s.AlbumSerializer(Album.objects.all(), many=True).data
    if can("events"):
        data["events"] = s.EventItemSerializer(EventItem.objects.all(), many=True).data
        registrations = EventRegistration.objects.select_related("event", "member", "registeredBy")
        data["eventRegistrations"] = s.EventRegistrationSerializer(registrations, many=True).data
    if can("members"):
        data["members"] = s.MemberSerializer(Member.objects.all(), many=True).data
        cotisations = MemberCotisation.objects.select_related("member").prefetch_related("payments__recordedBy")
        data["cotisations"] = s.MemberCotisationSerializer(cotisations, many=True).data
    if can("applications"):
        data["applications"] = s.ApplicationSerializer(Application.objects.all(), many=True).data
    if can("partners"):
        data["partners"] = s.PartnerSerializer(Partner.objects.all(), many=True).data
    if can("communication"):
        data["newsletters"] = s.NewsletterSerializer(Newsletter.objects.all(), many=True).data
        data["socialPosts"] = s.SocialPostSerializer(SocialPost.objects.all(), many=True).data
        data["banners"] = s.BannerSerializer(Banner.objects.all(), many=True).data
    if can("settings"):
        data["users"] = s.UserSerializer(User.objects.all(), many=True).data
        data["roles"] = s.RoleSerializer(Role.objects.all(), many=True).data
        data["activities"] = s.ActivitySerializer(Activity.objects.all(), many=True).data
    settings_data = s.SiteSettingsSerializer(get_settings()).data
    settings_data.pop("id", None)
    data["settings"] = settings_data
    return data


class PublicBootstrapView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response(_public_payload())


class AdminBootstrapView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(_admin_payload(request.user))


# ---------------------------------------------------------------------------
# Paramètres du site (singleton)
# ---------------------------------------------------------------------------


class SettingsView(APIView):
    module = "settings"

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated(), HasModulePermission()]

    def required_permission(self, request):
        return "edit"

    def get(self, request):
        return Response(s.SiteSettingsSerializer(get_settings()).data)

    def patch(self, request):
        return self._update(request, partial=True)

    def put(self, request):
        return self._update(request, partial=False)

    def _update(self, request, partial):
        instance = get_settings()
        serializer = s.SiteSettingsSerializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        record_activity(request.user, "Mise à jour des paramètres du site", "Paramètres")
        return Response(serializer.data)


# ---------------------------------------------------------------------------
# Collections (CRUD administrateur, contrôlé par la matrice de permissions)
# ---------------------------------------------------------------------------


class BaseCollectionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, HasModulePermission]
    lookup_value_regex = "[^/]+"
    serializer_class = None
    queryset = None
    module = None
    activity_module = "Paramètres"
    activity_create = None
    activity_update = None
    activity_delete = None
    track_activity = True

    def required_permission(self, request):
        return required_action_for(request, self)

    def _record(self, label):
        if self.track_activity and label:
            record_activity(self.request.user, label, self.activity_module)

    def perform_create(self, serializer):
        serializer.save()
        self._record(self.activity_create)

    def perform_update(self, serializer):
        serializer.save()
        self._record(self.activity_update)

    def perform_destroy(self, instance):
        super().perform_destroy(instance)
        self._record(self.activity_delete)


class PublishAwareMixin:
    """Exige la permission « publish » pour publier un contenu (statut ou booléen)."""

    @staticmethod
    def _is_published_value(data):
        return data.get("status") == "published" or data.get("published") is True

    @staticmethod
    def _instance_is_published(instance):
        return (
            getattr(instance, "status", None) == "published"
            or getattr(instance, "published", False) is True
        )

    def required_permission(self, request):
        action = required_action_for(request, self)
        data = request_data(request)
        if action in ("create", "edit") and self._is_published_value(data):
            if action == "create" or not self._instance_is_published(self.get_object()):
                return "publish"
        return action


class MemberViewSet(BaseCollectionViewSet):
    module = "members"
    queryset = Member.objects.all()
    serializer_class = s.MemberSerializer
    activity_module = "Membres"
    activity_create = "Ajout d'un membre"
    activity_update = "Modification d'un membre"
    activity_delete = "Suppression d'un membre"

    def destroy(self, request, *args, **kwargs):
        member = self.get_object()
        if MemberCotisation.objects.filter(member=member).exists():
            return Response(
                {"detail": "Ce membre possède un historique de cotisations et ne peut pas être supprimé."},
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)


class CotisationViewSet(BaseCollectionViewSet):
    module = "members"
    serializer_class = s.MemberCotisationSerializer
    activity_module = "Membres"
    activity_create = "Création d'une cotisation annuelle"
    activity_update = "Modification d'une cotisation annuelle"
    activity_delete = "Suppression d'une cotisation annuelle"

    def get_queryset(self):
        return (
            MemberCotisation.objects.select_related("member")
            .prefetch_related("payments__recordedBy")
            .all()
        )

    def required_permission(self, request):
        if getattr(self, "action", None) == "payments":
            return "create"
        return required_action_for(request, self)

    def destroy(self, request, *args, **kwargs):
        cotisation = self.get_object()
        if cotisation.payments.exists():
            return Response(
                {"detail": "Cette cotisation possède des règlements et ne peut pas être supprimée."},
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"], url_path="payments")
    def payments(self, request, pk=None):
        enforce_csrf(request)
        selected = self.get_object()
        try:
            with transaction.atomic():
                cotisation = get_object_or_404(
                    MemberCotisation.objects.select_for_update(),
                    pk=selected.pk,
                )
                if cotisation.waived:
                    raise DRFValidationError({"detail": "Une cotisation exonérée ne peut pas recevoir de règlement."})
                serializer = s.CotisationPaymentSerializer(data=request_data(request))
                serializer.is_valid(raise_exception=True)
                paid = cotisation.payments.aggregate(total=Sum("amount"))["total"] or 0
                if serializer.validated_data["amount"] > cotisation.amountDue - paid:
                    raise DRFValidationError({"amount": "Le règlement dépasse le solde de la cotisation."})
                serializer.save(cotisation=cotisation, recordedBy=request.user)
                record_activity(
                    request.user,
                    "Enregistrement d'un règlement de cotisation",
                    "Membres",
                    details=f"Cotisation {cotisation.year} — {cotisation.member}",
                )
        except IntegrityError as exc:
            raise DRFValidationError({"detail": "Le règlement n'a pas pu être enregistré."}) from exc

        refreshed = self.get_queryset().get(pk=selected.pk)
        return Response(s.MemberCotisationSerializer(refreshed).data, status=status.HTTP_201_CREATED)


class NewsViewSet(PublishAwareMixin, BaseCollectionViewSet):
    module = "content"
    queryset = NewsArticle.objects.all()
    serializer_class = s.NewsArticleSerializer
    activity_module = "Contenus"
    activity_update = "Modification d'une actualité"
    activity_delete = "Suppression d'une actualité"

    def perform_create(self, serializer):
        serializer.save()
        if serializer.validated_data.get("status") == "published":
            self._record("Publication d'une actualité")
        else:
            self._record("Création d'une actualité")

    def perform_update(self, serializer):
        was_published = serializer.instance.status == "published"
        serializer.save()
        now_published = serializer.instance.status == "published"
        if now_published and not was_published:
            self._record("Publication d'une actualité")
        else:
            self._record(self.activity_update)


class EventViewSet(BaseCollectionViewSet):
    module = "events"
    queryset = EventItem.objects.all()
    serializer_class = s.EventItemSerializer
    activity_module = "Événements"
    activity_create = "Ajout d'un événement"
    activity_update = "Modification d'un événement"
    activity_delete = "Suppression d'un événement"

    def perform_create(self, serializer):
        serializer.save(createdAt=timezone.now().isoformat(), registered=0)
        self._record(self.activity_create)

    def destroy(self, request, *args, **kwargs):
        event = self.get_object()
        if EventRegistration.objects.filter(event=event).exists():
            return Response(
                {"detail": "Cet événement possède un historique d'inscriptions et ne peut pas être supprimé."},
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)


class EventRegistrationViewSet(BaseCollectionViewSet):
    module = "events"
    serializer_class = s.EventRegistrationSerializer
    activity_module = "Événements"
    activity_update = "Mise à jour d'une inscription à un événement"
    activity_delete = "Suppression d'une inscription à un événement"
    throttle_scope = "event_registration"

    def get_queryset(self):
        return EventRegistration.objects.select_related("event", "member", "registeredBy").all()

    def get_permissions(self):
        if getattr(self, "action", None) == "create":
            return [AllowAny()]
        return super().get_permissions()

    def get_throttles(self):
        return [ScopedRateThrottle()] if getattr(self, "action", None) == "create" else []

    def create(self, request, *args, **kwargs):
        enforce_csrf(request)
        serializer = s.PublicEventRegistrationSerializer(
            data=request_data(request),
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)
        event_id = serializer.validated_data["event"].pk
        try:
            with transaction.atomic():
                event = get_object_or_404(EventItem.objects.select_for_update(), pk=event_id)
                if event.status not in ("upcoming", "ongoing") or not event.date or event.date < timezone.localdate().isoformat():
                    raise DRFValidationError({"eventId": "Les inscriptions à cet événement sont fermées."})
                email = serializer.validated_data["email"]
                if EventRegistration.objects.filter(
                    event=event,
                    email__iexact=email,
                    status__in=("registered", "attended"),
                ).exists():
                    raise DRFValidationError({"email": "Cette adresse est déjà inscrite à cet événement."})
                if event.capacity > 0 and event.registered >= event.capacity:
                    raise DRFValidationError({"eventId": "Cet événement a atteint sa capacité maximale."})
                registration = serializer.save(event=event)
                EventItem.objects.filter(pk=event.pk).update(registered=F("registered") + 1)
                record_activity(
                    request.user,
                    "Nouvelle inscription à un événement",
                    "Événements",
                    details=f"{event.title} — nouvelle inscription reçue",
                )
        except IntegrityError as exc:
            raise DRFValidationError({"email": "Cette adresse est déjà inscrite à cet événement."}) from exc
        # Réponse minimale : ne révèle pas si l'e-mail fourni correspond à un
        # compte membre ni l'identifiant interne de cette personne.
        return Response(
            {
                "id": registration.id,
                "eventId": registration.event_id,
                "eventTitle": registration.event.title,
                "status": registration.status,
                "createdAt": registration.createdAt,
            },
            status=status.HTTP_201_CREATED,
        )

    def perform_update(self, serializer):
        with transaction.atomic():
            registration = EventRegistration.objects.select_for_update().select_related("event").get(
                pk=serializer.instance.pk
            )
            event = EventItem.objects.select_for_update().get(pk=registration.event_id)
            was_active = registration.status in ("registered", "attended")
            new_status = serializer.validated_data.get("status", registration.status)
            will_be_active = new_status in ("registered", "attended")
            if will_be_active and not was_active:
                if event.capacity > 0 and event.registered >= event.capacity:
                    raise DRFValidationError({"status": "La capacité maximale de cet événement est atteinte."})
                EventItem.objects.filter(pk=event.pk).update(registered=F("registered") + 1)
            elif was_active and not will_be_active:
                EventItem.objects.filter(pk=event.pk).update(registered=F("registered") - 1)
            serializer.instance = registration
            serializer.save()
            self._record(self.activity_update)

    def perform_destroy(self, instance):
        with transaction.atomic():
            registration = EventRegistration.objects.select_for_update().get(pk=instance.pk)
            if registration.status in ("registered", "attended"):
                EventItem.objects.filter(pk=registration.event_id).update(registered=F("registered") - 1)
            super().perform_destroy(registration)
            self._record(self.activity_delete)


class ApplicationViewSet(BaseCollectionViewSet):
    module = "applications"
    queryset = Application.objects.all()
    serializer_class = s.ApplicationSerializer
    activity_module = "Adhésions"
    activity_delete = "Suppression d'une demande d'adhésion"

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return super().get_permissions()

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.action == "create" else []

    throttle_scope = "application"

    def required_permission(self, request):
        action = required_action_for(request, self)
        if action == "edit":
            data = request_data(request)
            new_status = data.get("status")
            if new_status in ("approved", "rejected") and self.get_object().status != new_status:
                return "approve"
        return action

    def create(self, request, *args, **kwargs):
        # Formulaire public : toujours une nouvelle demande au statut « pending ».
        enforce_csrf(request)
        serializer = s.PublicApplicationSerializer(data=request_data(request))
        serializer.is_valid(raise_exception=True)
        serializer.save()
        record_activity(request.user, "Nouvelle demande d'adhésion", "Adhésions")
        output = s.ApplicationSerializer(serializer.instance).data
        return Response(output, status=status.HTTP_201_CREATED)

    def perform_update(self, serializer):
        instance = serializer.instance
        previous_status = instance.status
        new_status = serializer.validated_data.get("status", previous_status)
        if new_status != previous_status and new_status in ("approved", "rejected", "info", "pending"):
            if new_status == "pending":
                serializer.save(processedAt="", processedBy="")
            else:
                serializer.save(
                    processedAt=timezone.now().isoformat(),
                    processedBy=full_name(self.request.user),
                )
        else:
            serializer.save()
        if new_status != previous_status:
            if new_status == "approved":
                self._record("Demande d'adhésion approuvée")
            elif new_status == "rejected":
                self._record("Demande d'adhésion refusée")
            elif new_status == "info":
                self._record("Demande d'informations complémentaires")
            else:
                self._record("Demande d'adhésion remise en attente")
        else:
            self._record("Modification d'une demande d'adhésion")


class PartnerViewSet(BaseCollectionViewSet):
    module = "partners"
    queryset = Partner.objects.all()
    serializer_class = s.PartnerSerializer
    activity_module = "Partenaires"
    activity_create = "Ajout d'un partenaire"
    activity_update = "Modification d'un partenaire"
    activity_delete = "Suppression d'un partenaire"


class AlbumViewSet(BaseCollectionViewSet):
    module = "content"
    queryset = Album.objects.all()
    serializer_class = s.AlbumSerializer
    activity_module = "Médias"
    activity_create = "Ajout d'un album"
    activity_update = "Modification d'un album"
    activity_delete = "Suppression d'un album"


class MediaViewSet(BaseCollectionViewSet):
    module = "content"
    queryset = MediaItem.objects.all()
    serializer_class = s.MediaItemSerializer
    activity_module = "Médias"
    activity_create = "Ajout d'un média"
    activity_update = "Modification d'un média"
    activity_delete = "Suppression d'un média"


class SitePageViewSet(PublishAwareMixin, BaseCollectionViewSet):
    module = "content"
    queryset = SitePage.objects.all()
    serializer_class = s.SitePageSerializer
    activity_module = "Contenus"
    activity_create = "Création d'une page"
    activity_update = "Modification d'une page"
    activity_delete = "Suppression d'une page"


class NewsletterViewSet(BaseCollectionViewSet):
    module = "communication"
    queryset = Newsletter.objects.all()
    serializer_class = s.NewsletterSerializer
    activity_module = "Communication"
    activity_create = "Création d'une newsletter"
    activity_update = "Modification d'une newsletter"
    activity_delete = "Suppression d'une newsletter"


class SocialPostViewSet(BaseCollectionViewSet):
    module = "communication"
    queryset = SocialPost.objects.all()
    serializer_class = s.SocialPostSerializer
    activity_module = "Communication"
    activity_create = "Création d'une publication réseaux sociaux"
    activity_update = "Modification d'une publication réseaux sociaux"
    activity_delete = "Suppression d'une publication réseaux sociaux"


class BannerViewSet(BaseCollectionViewSet):
    module = "communication"
    queryset = Banner.objects.all()
    serializer_class = s.BannerSerializer
    activity_module = "Communication"
    activity_create = "Création d'une bannière"
    activity_update = "Modification d'une bannière"
    activity_delete = "Suppression d'une bannière"


class NewsletterSubscriberViewSet(BaseCollectionViewSet):
    module = "communication"
    queryset = NewsletterSubscriber.objects.all()
    serializer_class = s.NewsletterSubscriberSerializer
    activity_module = "Communication"
    activity_update = "Modification d'une inscription newsletter"
    activity_delete = "Suppression d'une inscription newsletter"
    throttle_scope = "subscription"

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return super().get_permissions()

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.action == "create" else []

    def create(self, request, *args, **kwargs):
        # Seule l'inscription publique est ouverte ; le serveur fixe les champs sensibles.
        enforce_csrf(request)
        data = request_data(request)
        payload = {
            "channel": data.get("channel") or "email",
            "email": data.get("email") or "",
            "phone": data.get("phone") or "",
            "consent": data.get("consent") is True,
            "source": str(data.get("source") or "site")[:64],
        }
        serializer = self.get_serializer(data=payload)
        serializer.is_valid(raise_exception=True)
        serializer.save(createdAt=timezone.now().isoformat())
        record_activity(request.user, "Nouvelle inscription à la newsletter", "Communication")
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RoleViewSet(BaseCollectionViewSet):
    module = "settings"
    queryset = Role.objects.all()
    serializer_class = s.RoleSerializer
    activity_module = "Paramètres"
    activity_create = "Création d'un rôle"
    activity_update = "Modification d'un rôle"
    activity_delete = "Suppression d'un rôle"

    def required_permission(self, request):
        action = required_action_for(request, self)
        if action in ("create", "edit", "delete") and not is_super_admin(request.user):
            raise PermissionDenied("Seul un super administrateur peut gérer les rôles et leurs permissions.")
        return action

    def update(self, request, *args, **kwargs):
        role = self.get_object()
        if role.locked:
            return Response(
                {"detail": "Ce rôle système est verrouillé et ne peut pas être modifié."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        role = self.get_object()
        if role.locked:
            return Response(
                {"detail": "Ce rôle système est verrouillé et ne peut pas être supprimé."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if User.objects.filter(roleId=role.id).exists():
            return Response(
                {"detail": "Ce rôle est attribué à au moins un utilisateur et ne peut pas être supprimé."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


class ActivityViewSet(BaseCollectionViewSet):
    module = "settings"
    queryset = Activity.objects.all()
    serializer_class = s.ActivitySerializer
    activity_module = "Paramètres"
    track_activity = False
    # Le journal est produit uniquement par le serveur ; le client ne peut pas
    # créer, modifier ni supprimer des entrées d'audit.
    http_method_names = ["get", "head", "options"]

    def required_permission(self, request):
        return required_action_for(request, self)


class FaqViewSet(PublishAwareMixin, BaseCollectionViewSet):
    module = "content"
    queryset = FaqItem.objects.all()
    serializer_class = s.FaqItemSerializer
    activity_module = "Contenus"
    activity_create = "Création d'une question FAQ"
    activity_update = "Modification d'une question FAQ"
    activity_delete = "Suppression d'une question FAQ"


class DocumentViewSet(PublishAwareMixin, BaseCollectionViewSet):
    module = "content"
    queryset = DocumentItem.objects.all()
    serializer_class = s.DocumentItemSerializer
    activity_module = "Contenus"
    activity_create = "Ajout d'un document"
    activity_update = "Modification d'un document"
    activity_delete = "Suppression d'un document"


class CommissionViewSet(BaseCollectionViewSet):
    module = "content"
    queryset = Commission.objects.all()
    serializer_class = s.CommissionSerializer
    activity_module = "Contenus"
    activity_create = "Création d'une commission"
    activity_update = "Modification d'une commission"
    activity_delete = "Suppression d'une commission"


def _has_other_active_super_admin(target):
    return (
        User.objects.filter(roleId="super-admin", status="active", is_active=True)
        .exclude(pk=target.pk)
        .exists()
    )


class UserViewSet(BaseCollectionViewSet):
    module = "settings"
    queryset = User.objects.all()
    serializer_class = s.UserSerializer
    activity_module = "Paramètres"
    activity_create = "Création d'un compte utilisateur"
    activity_update = "Modification d'un compte utilisateur"
    activity_delete = "Suppression d'un compte utilisateur"

    def get_queryset(self):
        return User.objects.all().order_by("id")

    def perform_update(self, serializer):
        target = serializer.instance
        actor = self.request.user
        new_role = serializer.validated_data.get("roleId", target.roleId)
        new_status = serializer.validated_data.get("status", target.status)

        if target.pk == actor.pk:
            if new_role != target.roleId:
                raise DRFValidationError({"roleId": "Vous ne pouvez pas modifier votre propre rôle."})
            if new_status != "active":
                raise DRFValidationError({"status": "Vous ne pouvez pas désactiver votre propre compte."})
        if not is_super_admin(actor):
            if target.roleId == "super-admin":
                raise PermissionDenied("Seul un super administrateur peut modifier ce compte.")
            if new_role == "super-admin":
                raise PermissionDenied("Seul un super administrateur peut attribuer ce rôle.")
        is_removing_super_admin = target.roleId == "super-admin" and (
            new_role != "super-admin" or new_status != "active"
        )
        if is_removing_super_admin and not _has_other_active_super_admin(target):
            raise DRFValidationError(
                {"detail": "Le dernier super administrateur actif ne peut pas être retiré ou désactivé."}
            )
        serializer.save()
        self._record(self.activity_update)

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        actor = request.user
        if target.pk == actor.pk:
            return Response(
                {"detail": "Vous ne pouvez pas supprimer votre propre compte."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not is_super_admin(actor) and target.roleId == "super-admin":
            raise PermissionDenied("Seul un super administrateur peut supprimer ce compte.")
        if target.roleId == "super-admin" and target.status == "active" and not _has_other_active_super_admin(target):
            return Response(
                {"detail": "Le dernier super administrateur actif ne peut pas être supprimé."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


@api_view(["GET"])
@permission_classes([AllowAny])
def csrf_view(request):
    """Pose (ou renouvelle) le cookie CSRF nécessaire aux requêtes mutantes."""
    csrf_token = get_token(request)
    return Response({"status": "ok", "csrfToken": csrf_token})
