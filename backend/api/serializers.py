import re

from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.utils import timezone
from rest_framework import serializers

from .models import (
    Activity,
    Album,
    Application,
    Banner,
    CotisationPayment,
    EventRegistration,
    MemberCotisation,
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
    user_preferences,
)
from .permissions import normalize_permissions

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_RE = re.compile(r"^\+?[0-9 ().-]{8,32}$")


def clean_email(value):
    value = str(value or "").strip().lower()
    try:
        validate_email(value)
    except DjangoValidationError as exc:
        raise serializers.ValidationError("Veuillez saisir une adresse e-mail valide.") from exc
    if not EMAIL_RE.match(value) or len(value) > 254:
        raise serializers.ValidationError("Veuillez saisir une adresse e-mail valide.")
    return value


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = "__all__"

    def validate_name(self, value):
        value = str(value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Le nom du rôle est obligatoire.")
        return value

    def validate_permissions(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("La matrice des permissions est invalide.")
        return normalize_permissions(value)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "firstName",
            "lastName",
            "email",
            "phone",
            "roleId",
            "status",
            "lastLogin",
            "createdAt",
            "avatar",
            "jobTitle",
        ]
        read_only_fields = ["id", "lastLogin", "createdAt"]

    def validate_firstName(self, value):
        value = str(value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Le prénom est obligatoire.")
        return value

    def validate_lastName(self, value):
        return str(value or "").strip()

    def validate_email(self, value):
        email = clean_email(value)
        queryset = User.objects.filter(email__iexact=email)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("Cette adresse e-mail est déjà utilisée.")
        return email

    def validate_roleId(self, value):
        value = str(value or "").strip()
        if not Role.objects.filter(pk=value).exists():
            raise serializers.ValidationError("Le rôle sélectionné n'existe pas.")
        return value

    def validate_status(self, value):
        if value not in ("active", "inactive"):
            raise serializers.ValidationError("Statut de compte inconnu.")
        return value

    def create(self, validated_data):
        password = validated_data.pop("password", None) or settings.DEFAULT_USER_PASSWORD
        return User.objects.create_user(password=password, **validated_data)


class SessionUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "firstName",
            "lastName",
            "email",
            "phone",
            "roleId",
            "status",
            "lastLogin",
            "createdAt",
            "jobTitle",
            "avatar",
        ]


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Champs que chaque utilisateur peut modifier lui-même sur son profil."""

    class Meta:
        model = User
        fields = ["firstName", "lastName", "email", "phone", "jobTitle", "avatar", "preferences"]

    def validate_firstName(self, value):
        value = str(value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Le prénom est obligatoire.")
        return value

    def validate_lastName(self, value):
        value = str(value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Le nom est obligatoire.")
        return value

    def validate_email(self, value):
        email = clean_email(value)
        queryset = User.objects.filter(email__iexact=email)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("Cette adresse e-mail est déjà utilisée.")
        return email

    def validate_jobTitle(self, value):
        value = str(value or "").strip()
        if not value:
            raise serializers.ValidationError("La fonction est obligatoire.")
        return value

    def validate_preferences(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError("Préférences invalides.")
        merged = user_preferences(self.instance)
        for key in merged:
            if key in value:
                if not isinstance(value[key], bool):
                    raise serializers.ValidationError("Préférences invalides.")
                merged[key] = value[key]
        return merged


class MemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = Member
        fields = "__all__"

    def validate_firstName(self, value):
        value = str(value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Le prénom est obligatoire.")
        return value

    def validate_lastName(self, value):
        return str(value or "").strip()

    def validate_email(self, value):
        value = str(value or "").strip().lower()
        if not value:
            return ""
        email = clean_email(value)
        queryset = Member.objects.filter(email__iexact=email)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("Un membre utilise déjà cette adresse e-mail.")
        return email

    def validate_status(self, value):
        if value not in ("active", "inactive"):
            raise serializers.ValidationError("Statut de membre inconnu.")
        return value


class CotisationPaymentSerializer(serializers.ModelSerializer):
    recordedByName = serializers.SerializerMethodField()

    class Meta:
        model = CotisationPayment
        fields = [
            "id",
            "amount",
            "paidAt",
            "method",
            "reference",
            "note",
            "createdAt",
            "recordedByName",
        ]
        read_only_fields = ["id", "createdAt", "recordedByName"]

    def get_recordedByName(self, obj):
        user = obj.recordedBy
        return f"{user.firstName} {user.lastName}".strip() if user else ""

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Le montant du règlement doit être supérieur à zéro.")
        return value

    def validate_paidAt(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError("La date du règlement ne peut pas être dans le futur.")
        return value


class MemberCotisationSerializer(serializers.ModelSerializer):
    memberId = serializers.PrimaryKeyRelatedField(source="member", queryset=Member.objects.all())
    memberName = serializers.SerializerMethodField()
    amountPaid = serializers.SerializerMethodField()
    balance = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    payments = CotisationPaymentSerializer(many=True, read_only=True)

    class Meta:
        model = MemberCotisation
        fields = [
            "id",
            "memberId",
            "memberName",
            "year",
            "amountDue",
            "amountPaid",
            "balance",
            "status",
            "waived",
            "note",
            "payments",
            "createdAt",
        ]
        read_only_fields = ["memberName", "amountPaid", "balance", "status", "payments", "createdAt"]

    def get_memberName(self, obj):
        return f"{obj.member.firstName} {obj.member.lastName}".strip()

    def _paid(self, obj):
        cached = getattr(obj, "_paid_total", None)
        if cached is not None:
            return cached
        return sum((payment.amount for payment in obj.payments.all()), start=0)

    def get_amountPaid(self, obj):
        return self._paid(obj)

    def get_balance(self, obj):
        if obj.waived:
            return 0
        return max(obj.amountDue - self._paid(obj), 0)

    def get_status(self, obj):
        if obj.waived:
            return "waived"
        paid = self._paid(obj)
        if paid <= 0:
            return "unpaid"
        if paid < obj.amountDue:
            return "partial"
        return "paid"

    def validate_year(self, value):
        if not 2000 <= value <= 2200:
            raise serializers.ValidationError("L'année de cotisation est invalide.")
        return value

    def validate_amountDue(self, value):
        if value <= 0:
            raise serializers.ValidationError("Le montant dû doit être supérieur à zéro.")
        return value

    def validate(self, attrs):
        member = attrs.get("member", getattr(self.instance, "member", None))
        year = attrs.get("year", getattr(self.instance, "year", None))
        if member and year:
            duplicate = MemberCotisation.objects.filter(member=member, year=year)
            if self.instance is not None:
                duplicate = duplicate.exclude(pk=self.instance.pk)
            if duplicate.exists():
                raise serializers.ValidationError({"year": "Une cotisation existe déjà pour ce membre et cette année."})
        waived = attrs.get("waived", getattr(self.instance, "waived", False))
        if waived and self.instance is not None and self.instance.payments.exists():
            raise serializers.ValidationError({"waived": "Une cotisation déjà réglée ne peut pas être exonérée."})
        return attrs


class NewsArticleSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsArticle
        fields = "__all__"


class EventItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventItem
        fields = "__all__"
        read_only_fields = ["registered", "createdAt"]

    def validate_capacity(self, value):
        if value < 0:
            raise serializers.ValidationError("La capacité ne peut pas être négative.")
        if self.instance is not None and value < self.instance.registered:
            raise serializers.ValidationError("La capacité ne peut pas être inférieure au nombre d'inscrits.")
        return value


class EventRegistrationSerializer(serializers.ModelSerializer):
    eventId = serializers.CharField(source="event_id", read_only=True)
    eventTitle = serializers.CharField(source="event.title", read_only=True)
    memberId = serializers.CharField(source="member_id", read_only=True, allow_null=True)
    memberName = serializers.SerializerMethodField()
    registeredByName = serializers.SerializerMethodField()

    class Meta:
        model = EventRegistration
        fields = [
            "id",
            "eventId",
            "eventTitle",
            "memberId",
            "memberName",
            "firstName",
            "lastName",
            "email",
            "phone",
            "status",
            "consentAt",
            "createdAt",
            "registeredByName",
            "notes",
        ]
        read_only_fields = [
            "id",
            "eventId",
            "eventTitle",
            "memberId",
            "memberName",
            "consentAt",
            "createdAt",
            "registeredByName",
        ]

    def get_memberName(self, obj):
        if not obj.member_id:
            return ""
        return f"{obj.member.firstName} {obj.member.lastName}".strip()

    def get_registeredByName(self, obj):
        user = obj.registeredBy
        return f"{user.firstName} {user.lastName}".strip() if user else "Site public"

    def validate_email(self, value):
        return clean_email(value)

    def validate_status(self, value):
        if value not in ("registered", "attended", "cancelled"):
            raise serializers.ValidationError("Statut d'inscription inconnu.")
        return value

    def validate_notes(self, value):
        return str(value or "")[:2000]

    def validate(self, attrs):
        email = attrs.get("email", getattr(self.instance, "email", ""))
        event_id = getattr(self.instance, "event_id", None)
        status_value = attrs.get("status", getattr(self.instance, "status", "registered"))
        if event_id and status_value in ("registered", "attended"):
            duplicate = EventRegistration.objects.filter(
                event_id=event_id,
                email__iexact=email,
                status__in=("registered", "attended"),
            )
            if self.instance is not None:
                duplicate = duplicate.exclude(pk=self.instance.pk)
            if duplicate.exists():
                raise serializers.ValidationError({"email": "Cette adresse est déjà inscrite à cet événement."})
        return attrs


class PublicEventRegistrationSerializer(serializers.ModelSerializer):
    eventId = serializers.PrimaryKeyRelatedField(source="event", queryset=EventItem.objects.all())
    consent = serializers.BooleanField(write_only=True)

    class Meta:
        model = EventRegistration
        fields = ["eventId", "firstName", "lastName", "email", "phone", "consent"]
        extra_kwargs = {
            "firstName": {"required": True},
            "lastName": {"required": True},
            "phone": {"required": False, "allow_blank": True},
        }

    def validate_firstName(self, value):
        value = str(value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Le prénom doit contenir au moins deux caractères.")
        return value

    def validate_lastName(self, value):
        value = str(value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Le nom doit contenir au moins deux caractères.")
        return value

    def validate_email(self, value):
        return clean_email(value)

    def validate_phone(self, value):
        value = str(value or "").strip()
        if value and (not PHONE_RE.match(value) or len(re.sub(r"\D", "", value)) < 8):
            raise serializers.ValidationError("Veuillez saisir un numéro de téléphone valide.")
        return value

    def validate(self, attrs):
        if attrs.get("consent") is not True:
            raise serializers.ValidationError({"consent": "Le consentement au traitement de l'inscription est obligatoire."})
        event = attrs["event"]
        if event.status not in ("upcoming", "ongoing") or not event.date or event.date < timezone.localdate().isoformat():
            raise serializers.ValidationError({"eventId": "Les inscriptions à cet événement sont fermées."})
        email = attrs["email"]
        if EventRegistration.objects.filter(
            event=event,
            email__iexact=email,
            status__in=("registered", "attended"),
        ).exists():
            raise serializers.ValidationError({"email": "Cette adresse est déjà inscrite à cet événement."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("consent", None)
        request = self.context.get("request")
        user = getattr(request, "user", None)
        email = validated_data["email"]
        member = Member.objects.filter(email__iexact=email, status="active").order_by("id").first()
        return EventRegistration.objects.create(
            **validated_data,
            member=member,
            status="registered",
            consentAt=timezone.now(),
            registeredBy=user if user and user.is_authenticated else None,
        )


class ApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Application
        fields = "__all__"
        read_only_fields = ["id", "submittedAt", "processedAt", "processedBy", "privacyConsentAt"]

    def validate_status(self, value):
        if value not in ("pending", "info", "approved", "rejected"):
            raise serializers.ValidationError("Statut de demande inconnu.")
        return value


class PublicApplicationSerializer(serializers.ModelSerializer):
    """Champs acceptés depuis le formulaire public d'adhésion.

    Le statut, la date de soumission et la date de consentement sont toujours
    fixés par le serveur ; le consentement explicite est obligatoire.
    """

    consent = serializers.BooleanField(write_only=True)

    class Meta:
        model = Application
        fields = [
            "id",
            "firstName",
            "lastName",
            "email",
            "phone",
            "company",
            "function",
            "city",
            "message",
            "consent",
        ]
        read_only_fields = ["id"]
        extra_kwargs = {"message": {"required": False, "allow_blank": True}}

    def _required_text(self, attrs, key, label, minimum=2):
        value = str(attrs.get(key) or "").strip()
        if len(value) < minimum:
            raise serializers.ValidationError({key: f"Le champ « {label} » est obligatoire."})
        return value

    def validate(self, attrs):
        attrs["firstName"] = self._required_text(attrs, "firstName", "Prénom")
        attrs["lastName"] = self._required_text(attrs, "lastName", "Nom")
        attrs["company"] = self._required_text(attrs, "company", "Établissement")
        attrs["function"] = self._required_text(attrs, "function", "Fonction")
        attrs["city"] = self._required_text(attrs, "city", "Ville")
        attrs["email"] = clean_email(attrs.get("email"))
        phone = str(attrs.get("phone") or "").strip()
        if not PHONE_RE.match(phone) or len(re.sub(r"\D", "", phone)) < 8:
            raise serializers.ValidationError(
                {"phone": "Veuillez saisir un numéro de téléphone valide."}
            )
        attrs["phone"] = phone
        attrs["message"] = str(attrs.get("message") or "").strip()[:5000]
        if attrs.get("consent") is not True:
            raise serializers.ValidationError(
                {"consent": "Le consentement au traitement de la demande est obligatoire."}
            )
        return attrs

    def create(self, validated_data):
        validated_data.pop("consent", None)
        now = timezone.now().isoformat()
        validated_data.update(
            {
                "status": "pending",
                "note": "",
                "processedAt": "",
                "processedBy": "",
                "submittedAt": now,
                "privacyConsentAt": now,
            }
        )
        return super().create(validated_data)


class PartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Partner
        fields = "__all__"


class AlbumSerializer(serializers.ModelSerializer):
    class Meta:
        model = Album
        fields = "__all__"


class MediaItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaItem
        fields = "__all__"


class NewsletterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Newsletter
        fields = "__all__"


class SocialPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialPost
        fields = "__all__"


class BannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = "__all__"


class NewsletterSubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsletterSubscriber
        fields = ["id", "channel", "email", "phone", "consent", "source", "createdAt"]
        read_only_fields = ["id", "createdAt"]
        extra_kwargs = {
            "email": {"required": False, "allow_blank": True},
            "phone": {"required": False, "allow_blank": True},
            "consent": {"required": True},
            "source": {"required": False},
        }

    def validate(self, attrs):
        channel = str(attrs.get("channel") or "email").strip()
        email = str(attrs.get("email") or "").strip().lower()
        phone = str(attrs.get("phone") or "").strip()
        if attrs.get("consent") is not True:
            raise serializers.ValidationError(
                {"consent": "Le consentement est obligatoire pour s'inscrire."}
            )
        if channel == "email":
            attrs["email"] = clean_email(email) if email else ""
            if not attrs["email"]:
                raise serializers.ValidationError(
                    {"email": "Veuillez saisir une adresse e-mail valide."}
                )
            attrs["phone"] = ""
        elif channel == "whatsapp":
            digits = "".join(char for char in phone if char.isdigit())
            if not phone.startswith("+") or len(digits) < 8 or len(phone) > 32:
                raise serializers.ValidationError(
                    {"phone": "Saisissez un numéro WhatsApp au format international."}
                )
            attrs["phone"] = phone
            attrs["email"] = ""
        else:
            raise serializers.ValidationError({"channel": "Canal de réception inconnu."})
        attrs["channel"] = channel
        attrs["source"] = str(attrs.get("source") or "site").strip()[:64] or "site"
        return attrs


ACTIVITY_MODULES = (
    "Adhésions",
    "Contenus",
    "Événements",
    "Membres",
    "Partenaires",
    "Médias",
    "Communication",
    "Paramètres",
    "Connexion",
)


class ActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Activity
        fields = "__all__"
        read_only_fields = ["id", "user", "date"]

    def validate_action(self, value):
        value = str(value or "").strip()[:500]
        if not value:
            raise serializers.ValidationError("Le libellé de l'action est obligatoire.")
        return value

    def validate_module(self, value):
        if value not in ACTIVITY_MODULES:
            raise serializers.ValidationError("Module d'activité inconnu.")
        return value

    def validate_result(self, value):
        if value not in ("success", "failure"):
            raise serializers.ValidationError("Résultat d'activité inconnu.")
        return value

    def validate_details(self, value):
        return str(value or "")[:2000]


class CommissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Commission
        fields = "__all__"


class FaqItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FaqItem
        fields = "__all__"


class DocumentItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentItem
        fields = "__all__"


class SitePageSerializer(serializers.ModelSerializer):
    class Meta:
        model = SitePage
        fields = "__all__"


class SiteSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        fields = "__all__"
        read_only_fields = ["id"]
