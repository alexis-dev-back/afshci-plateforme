from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import serializers as s
from .models import (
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
    NewsletterSubscriber,
    Partner,
    Role,
    SitePage,
    SiteSettings,
    SocialPost,
    User,
)


def get_settings():
    obj = SiteSettings.objects.order_by("id").first()
    if obj is None:
        obj = SiteSettings.objects.create()
    return obj


def session_payload(user):
    return s.SessionUserSerializer(user).data


# ---------------------------------------------------------------------------
# Authentification
# ---------------------------------------------------------------------------


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        email = str(request.data.get("email") or "").strip().lower()
        password = str(request.data.get("password") or "")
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
        if user.status == "inactive" or not user.is_active:
            return Response(
                {"detail": "Ce compte a été désactivé. Contactez le super administrateur de l'association."},
                status=status.HTTP_403_FORBIDDEN,
            )
        now = timezone.now()
        user.lastLogin = now.isoformat()
        user.last_login = now
        user.save(update_fields=["lastLogin", "last_login", "is_active"])
        token, _created = Token.objects.get_or_create(user=user)
        return Response({"token": token.key, "user": session_payload(user)})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": session_payload(request.user)})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        token = request.auth
        if isinstance(token, Token):
            token.delete()
        else:
            Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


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


def _admin_payload():
    settings_data = s.SiteSettingsSerializer(get_settings()).data
    settings_data.pop("id", None)
    return {
        "news": s.NewsArticleSerializer(NewsArticle.objects.all(), many=True).data,
        "events": s.EventItemSerializer(EventItem.objects.all(), many=True).data,
        "members": s.MemberSerializer(Member.objects.all(), many=True).data,
        "partners": s.PartnerSerializer(Partner.objects.all(), many=True).data,
        "pages": s.SitePageSerializer(SitePage.objects.all(), many=True).data,
        "faqs": s.FaqItemSerializer(FaqItem.objects.all(), many=True).data,
        "documents": s.DocumentItemSerializer(DocumentItem.objects.all(), many=True).data,
        "commissions": s.CommissionSerializer(Commission.objects.all(), many=True).data,
        "banners": s.BannerSerializer(Banner.objects.all(), many=True).data,
        "applications": s.ApplicationSerializer(Application.objects.all(), many=True).data,
        "newsletters": s.NewsletterSerializer(Newsletter.objects.all(), many=True).data,
        "socialPosts": s.SocialPostSerializer(SocialPost.objects.all(), many=True).data,
        "users": s.UserSerializer(User.objects.all(), many=True).data,
        "roles": s.RoleSerializer(Role.objects.all(), many=True).data,
        "activities": s.ActivitySerializer(Activity.objects.all(), many=True).data,
        "media": s.MediaItemSerializer(MediaItem.objects.all(), many=True).data,
        "albums": s.AlbumSerializer(Album.objects.all(), many=True).data,
        "settings": settings_data,
    }


class PublicBootstrapView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response(_public_payload())


class AdminBootstrapView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(_admin_payload())


# ---------------------------------------------------------------------------
# Paramètres du site (singleton)
# ---------------------------------------------------------------------------


class SettingsView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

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
        return Response(serializer.data)


# ---------------------------------------------------------------------------
# Collections (CRUD administrateur)
# ---------------------------------------------------------------------------


class BaseCollectionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    lookup_value_regex = "[^/]+"
    serializer_class = None
    queryset = None


class MemberViewSet(BaseCollectionViewSet):
    queryset = Member.objects.all()
    serializer_class = s.MemberSerializer


class NewsViewSet(BaseCollectionViewSet):
    queryset = NewsArticle.objects.all()
    serializer_class = s.NewsArticleSerializer


class EventViewSet(BaseCollectionViewSet):
    queryset = EventItem.objects.all()
    serializer_class = s.EventItemSerializer


class ApplicationViewSet(BaseCollectionViewSet):
    queryset = Application.objects.all()
    serializer_class = s.ApplicationSerializer

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return [IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        # Le formulaire public ne peut créer qu'une demande au statut « pending ».
        serializer = s.PublicApplicationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        output = s.ApplicationSerializer(serializer.instance).data
        return Response(output, status=status.HTTP_201_CREATED)


class PartnerViewSet(BaseCollectionViewSet):
    queryset = Partner.objects.all()
    serializer_class = s.PartnerSerializer


class AlbumViewSet(BaseCollectionViewSet):
    queryset = Album.objects.all()
    serializer_class = s.AlbumSerializer


class MediaViewSet(BaseCollectionViewSet):
    queryset = MediaItem.objects.all()
    serializer_class = s.MediaItemSerializer


class SitePageViewSet(BaseCollectionViewSet):
    queryset = SitePage.objects.all()
    serializer_class = s.SitePageSerializer


class NewsletterViewSet(BaseCollectionViewSet):
    queryset = Newsletter.objects.all()
    serializer_class = s.NewsletterSerializer


class SocialPostViewSet(BaseCollectionViewSet):
    queryset = SocialPost.objects.all()
    serializer_class = s.SocialPostSerializer


class BannerViewSet(BaseCollectionViewSet):
    queryset = Banner.objects.all()
    serializer_class = s.BannerSerializer


class NewsletterSubscriberViewSet(BaseCollectionViewSet):
    queryset = NewsletterSubscriber.objects.all()
    serializer_class = s.NewsletterSubscriberSerializer

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return [IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        # Seule la création publique est ouverte ; les champs sensibles sont ignorés.
        payload = {
            "channel": request.data.get("channel") or "email",
            "email": request.data.get("email") or "",
            "phone": request.data.get("phone") or "",
            "consent": request.data.get("consent") is True,
            "source": str(request.data.get("source") or "site")[:64],
            "createdAt": str(request.data.get("createdAt") or timezone.now().isoformat()),
        }
        serializer = self.get_serializer(data=payload)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class RoleViewSet(BaseCollectionViewSet):
    queryset = Role.objects.all()
    serializer_class = s.RoleSerializer


class ActivityViewSet(BaseCollectionViewSet):
    queryset = Activity.objects.all()
    serializer_class = s.ActivitySerializer


class FaqViewSet(BaseCollectionViewSet):
    queryset = FaqItem.objects.all()
    serializer_class = s.FaqItemSerializer


class DocumentViewSet(BaseCollectionViewSet):
    queryset = DocumentItem.objects.all()
    serializer_class = s.DocumentItemSerializer


class CommissionViewSet(BaseCollectionViewSet):
    queryset = Commission.objects.all()
    serializer_class = s.CommissionSerializer


class UserViewSet(BaseCollectionViewSet):
    queryset = User.objects.all()
    serializer_class = s.UserSerializer

    def get_queryset(self):
        return User.objects.all().order_by("id")
