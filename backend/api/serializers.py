from django.conf import settings
from rest_framework import serializers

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


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = "__all__"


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

    def create(self, validated_data):
        password = validated_data.pop("password", None) or settings.DEFAULT_USER_PASSWORD
        return User.objects.create_user(password=password, **validated_data)


class SessionUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "firstName", "lastName", "email", "roleId", "jobTitle", "avatar"]


class MemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = Member
        fields = "__all__"


class NewsArticleSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsArticle
        fields = "__all__"


class EventItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventItem
        fields = "__all__"


class ApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Application
        fields = "__all__"


class PublicApplicationSerializer(serializers.ModelSerializer):
    """Champs acceptés depuis le formulaire public d'adhésion."""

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
            "submittedAt",
            "privacyConsentAt",
        ]

    def create(self, validated_data):
        validated_data.update(
            {
                "status": "pending",
                "note": "",
                "processedAt": "",
                "processedBy": "",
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
        read_only_fields = ["id"]
        extra_kwargs = {
            "email": {"required": False, "allow_blank": True},
            "phone": {"required": False, "allow_blank": True},
            "consent": {"required": True},
            "createdAt": {"required": False},
            "source": {"required": False},
        }

    def validate(self, attrs):
        channel = attrs.get("channel") or "email"
        email = (attrs.get("email") or "").strip()
        phone = (attrs.get("phone") or "").strip()
        if attrs.get("consent") is not True:
            raise serializers.ValidationError(
                {"consent": "Le consentement est obligatoire pour s'inscrire."}
            )
        if channel == "email":
            if not email or "@" not in email or "." not in email.split("@")[-1]:
                raise serializers.ValidationError(
                    {"email": "Veuillez saisir une adresse e-mail valide."}
                )
            attrs["email"] = email
            attrs["phone"] = ""
        elif channel == "whatsapp":
            digits = "".join(char for char in phone if char.isdigit())
            if not phone.startswith("+") or len(digits) < 8:
                raise serializers.ValidationError(
                    {"phone": "Saisissez un numéro WhatsApp au format international."}
                )
            attrs["phone"] = phone
            attrs["email"] = ""
        else:
            raise serializers.ValidationError({"channel": "Canal de réception inconnu."})
        attrs["channel"] = channel
        return attrs


class ActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Activity
        fields = "__all__"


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
