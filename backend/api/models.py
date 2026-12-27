"""Modèles de données de l'API AFSHCI.

Les noms de champs reprennent volontairement le format camelCase utilisé par
l'interface React (ex. firstName, publishedAt) afin que les réponses JSON
soient directement consommables par le frontend.
"""

import uuid

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models


def subscription_id():
    return f"sub-{uuid.uuid4().hex[:10]}"


def application_id():
    return f"app-{uuid.uuid4().hex[:8]}"


def activity_id():
    return f"act-{uuid.uuid4().hex[:8]}"


def cotisation_payment_id():
    return f"pay-{uuid.uuid4().hex[:10]}"


def event_registration_id():
    return f"reg-{uuid.uuid4().hex[:10]}"


DEFAULT_PREFERENCES = {
    "applicationEmails": True,
    "weeklyDigest": True,
    "securityAlerts": True,
}


def user_preferences(user):
    """Préférences de notification enregistrées sur le compte (valeurs sûres)."""
    stored = getattr(user, "preferences", None)
    result = dict(DEFAULT_PREFERENCES)
    if isinstance(stored, dict):
        for key in result:
            if isinstance(stored.get(key), bool):
                result[key] = stored[key]
    return result


# ---------------------------------------------------------------------------
# Comptes & rôles
# ---------------------------------------------------------------------------


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'adresse e-mail est obligatoire.")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password or "afshci2026")
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("firstName", "Admin")
        extra_fields.setdefault("lastName", "AFSHCI")
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser):
    id = models.CharField(primary_key=True, max_length=64)
    firstName = models.CharField(max_length=255, default="")
    lastName = models.CharField(max_length=255, blank=True, default="")
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=64, blank=True, default="")
    roleId = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(max_length=20, default="active")
    lastLogin = models.CharField(max_length=64, blank=True, default="")
    createdAt = models.CharField(max_length=64, blank=True, default="")
    avatar = models.TextField(blank=True, default="")
    jobTitle = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    preferences = models.JSONField(default=dict, blank=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["firstName"]

    class Meta:
        ordering = ["id"]

    def save(self, *args, **kwargs):
        self.is_active = self.status != "inactive"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.firstName} {self.lastName}".strip() or self.email


class Role(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    permissions = models.JSONField(default=dict)
    locked = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name


# ---------------------------------------------------------------------------
# Contenus
# ---------------------------------------------------------------------------


class NewsArticle(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    title = models.CharField(max_length=500)
    summary = models.TextField(blank=True, default="")
    content = models.TextField(blank=True, default="")
    cover = models.TextField(blank=True, default="")
    category = models.CharField(max_length=120, blank=True, default="")
    author = models.CharField(max_length=255, blank=True, default="")
    status = models.CharField(max_length=20, default="draft")
    publishedAt = models.CharField(max_length=64, blank=True, default="")
    createdAt = models.CharField(max_length=64, blank=True, default="")
    views = models.IntegerField(default=0)

    class Meta:
        ordering = ["-publishedAt", "id"]

    def __str__(self):
        return self.title


class EventItem(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    title = models.CharField(max_length=500)
    description = models.TextField(blank=True, default="")
    poster = models.TextField(blank=True, default="")
    date = models.CharField(max_length=64, blank=True, default="")
    endDate = models.CharField(max_length=64, blank=True, default="")
    time = models.CharField(max_length=32, blank=True, default="")
    location = models.CharField(max_length=255, blank=True, default="")
    city = models.CharField(max_length=120, blank=True, default="")
    status = models.CharField(max_length=20, default="upcoming")
    capacity = models.IntegerField(default=0)
    registered = models.IntegerField(default=0)
    createdAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["date", "id"]

    def __str__(self):
        return self.title


class EventRegistration(models.Model):
    STATUS_CHOICES = (
        ("registered", "Inscrit"),
        ("attended", "Présent"),
        ("cancelled", "Annulé"),
    )

    id = models.CharField(primary_key=True, max_length=64, default=event_registration_id)
    event = models.ForeignKey(EventItem, on_delete=models.PROTECT, related_name="registrations")
    member = models.ForeignKey(
        "Member",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="event_registrations",
    )
    firstName = models.CharField(max_length=255)
    lastName = models.CharField(max_length=255)
    email = models.EmailField(max_length=254)
    phone = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="registered")
    consentAt = models.DateTimeField()
    createdAt = models.DateTimeField(auto_now_add=True)
    registeredBy = models.ForeignKey(
        "User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="event_registrations_created",
    )
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["event__date", "lastName", "firstName", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["event", "email"],
                condition=models.Q(status__in=("registered", "attended")),
                name="unique_active_event_registration_email",
            )
        ]

    def __str__(self):
        return f"{self.firstName} {self.lastName} — {self.event.title}"


class SitePage(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    slug = models.CharField(max_length=255)
    title = models.CharField(max_length=500)
    description = models.TextField(blank=True, default="")
    content = models.TextField(blank=True, default="")
    image = models.TextField(blank=True, default="")
    published = models.BooleanField(default=False)
    updatedAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.title


class Commission(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    president = models.CharField(max_length=255, blank=True, default="")
    membersCount = models.IntegerField(default=0)
    status = models.CharField(max_length=20, default="active")
    color = models.CharField(max_length=20, default="brand")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name


class FaqItem(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    question = models.TextField()
    answer = models.TextField(blank=True, default="")
    category = models.CharField(max_length=120, blank=True, default="")
    published = models.BooleanField(default=False)
    order = models.IntegerField(default=0)
    updatedAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.question


class DocumentItem(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    name = models.CharField(max_length=500)
    category = models.CharField(max_length=120, blank=True, default="")
    type = models.CharField(max_length=16, default="PDF")
    size = models.CharField(max_length=32, blank=True, default="")
    published = models.BooleanField(default=False)
    createdAt = models.CharField(max_length=64, blank=True, default="")
    downloads = models.IntegerField(default=0)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name


# ---------------------------------------------------------------------------
# Membres & adhésions
# ---------------------------------------------------------------------------


class Member(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    firstName = models.CharField(max_length=255)
    lastName = models.CharField(max_length=255, blank=True, default="")
    function = models.CharField(max_length=255, blank=True, default="")
    company = models.CharField(max_length=255, blank=True, default="")
    phone = models.CharField(max_length=64, blank=True, default="")
    email = models.CharField(max_length=255, blank=True, default="")
    joinDate = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(max_length=20, default="active")
    membershipType = models.CharField(max_length=120, blank=True, default="")
    city = models.CharField(max_length=120, blank=True, default="")
    bio = models.TextField(blank=True, default="")
    avatar = models.TextField(blank=True, default="")
    publicProfile = models.BooleanField(default=False)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.firstName} {self.lastName}".strip()


class MemberCotisation(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    member = models.ForeignKey(Member, on_delete=models.PROTECT, related_name="cotisations")
    year = models.PositiveSmallIntegerField()
    amountDue = models.DecimalField(max_digits=12, decimal_places=0)
    waived = models.BooleanField(default=False)
    note = models.TextField(blank=True, default="")
    createdAt = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-year", "member__lastName", "member__firstName", "id"]
        constraints = [
            models.UniqueConstraint(fields=["member", "year"], name="unique_member_cotisation_year")
        ]

    def __str__(self):
        return f"Cotisation {self.year} — {self.member}"


class CotisationPayment(models.Model):
    METHOD_CHOICES = (
        ("cash", "Espèces"),
        ("mobile", "Mobile money"),
        ("bank", "Virement bancaire"),
        ("check", "Chèque"),
        ("other", "Autre"),
    )

    id = models.CharField(primary_key=True, max_length=64, default=cotisation_payment_id)
    cotisation = models.ForeignKey(
        MemberCotisation,
        on_delete=models.PROTECT,
        related_name="payments",
    )
    amount = models.DecimalField(max_digits=12, decimal_places=0)
    paidAt = models.DateField()
    method = models.CharField(max_length=16, choices=METHOD_CHOICES)
    reference = models.CharField(max_length=120, blank=True, default="")
    note = models.TextField(blank=True, default="")
    createdAt = models.DateTimeField(auto_now_add=True)
    recordedBy = models.ForeignKey(
        "User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="cotisation_payments_recorded",
    )

    class Meta:
        ordering = ["-paidAt", "-createdAt", "id"]

    def __str__(self):
        return f"{self.amount} FCFA — {self.cotisation}"


class Application(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=application_id)
    firstName = models.CharField(max_length=255)
    lastName = models.CharField(max_length=255, blank=True, default="")
    email = models.CharField(max_length=255, blank=True, default="")
    phone = models.CharField(max_length=64, blank=True, default="")
    company = models.CharField(max_length=255, blank=True, default="")
    function = models.CharField(max_length=255, blank=True, default="")
    city = models.CharField(max_length=120, blank=True, default="")
    message = models.TextField(blank=True, default="")
    submittedAt = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(max_length=20, default="pending")
    note = models.TextField(blank=True, default="")
    processedAt = models.CharField(max_length=64, blank=True, default="")
    processedBy = models.CharField(max_length=255, blank=True, default="")
    privacyConsentAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["-submittedAt", "id"]

    def __str__(self):
        return f"{self.firstName} {self.lastName}".strip()


# ---------------------------------------------------------------------------
# Partenaires, médias, communication
# ---------------------------------------------------------------------------


class Partner(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    name = models.CharField(max_length=255)
    logo = models.TextField(blank=True, default="")
    description = models.TextField(blank=True, default="")
    email = models.CharField(max_length=255, blank=True, default="")
    phone = models.CharField(max_length=64, blank=True, default="")
    website = models.CharField(max_length=500, blank=True, default="")
    category = models.CharField(max_length=120, blank=True, default="")
    active = models.BooleanField(default=True)
    createdAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name


class Album(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    cover = models.TextField(blank=True, default="")
    createdAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name


class MediaItem(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    name = models.CharField(max_length=255)
    type = models.CharField(max_length=16, default="image")
    url = models.TextField(blank=True, default="")
    albumId = models.CharField(max_length=64, blank=True, default="")
    description = models.TextField(blank=True, default="")
    size = models.CharField(max_length=32, blank=True, default="")
    createdAt = models.CharField(max_length=64, blank=True, default="")
    poster = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.name


class Newsletter(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    subject = models.CharField(max_length=500)
    preheader = models.TextField(blank=True, default="")
    content = models.TextField(blank=True, default="")
    audience = models.CharField(max_length=120, blank=True, default="")
    channels = models.JSONField(default=list, blank=True)
    status = models.CharField(max_length=20, default="draft")
    scheduledAt = models.CharField(max_length=64, blank=True, default="")
    sentAt = models.CharField(max_length=64, blank=True, default="")
    recipients = models.IntegerField(default=0)
    openRate = models.FloatField(null=True, blank=True, default=None)
    createdAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["-createdAt", "id"]

    def __str__(self):
        return self.subject


class SocialPost(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    platform = models.CharField(max_length=32, default="facebook")
    content = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, default="draft")
    scheduledAt = models.CharField(max_length=64, blank=True, default="")
    publishedAt = models.CharField(max_length=64, blank=True, default="")
    createdAt = models.CharField(max_length=64, blank=True, default="")
    likes = models.IntegerField(null=True, blank=True, default=None)

    class Meta:
        ordering = ["-createdAt", "id"]

    def __str__(self):
        return f"{self.platform} — {self.content[:40]}"


class Banner(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    title = models.CharField(max_length=500)
    subtitle = models.TextField(blank=True, default="")
    image = models.TextField(blank=True, default="")
    link = models.CharField(max_length=500, blank=True, default="")
    position = models.CharField(max_length=120, blank=True, default="")
    active = models.BooleanField(default=True)
    startDate = models.CharField(max_length=64, blank=True, default="")
    endDate = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return self.title


# ---------------------------------------------------------------------------
# Journal, paramètres
# ---------------------------------------------------------------------------


class Activity(models.Model):
    id = models.CharField(primary_key=True, max_length=64, default=activity_id)
    user = models.CharField(max_length=255, blank=True, default="")
    action = models.TextField(blank=True, default="")
    module = models.CharField(max_length=64, blank=True, default="")
    date = models.CharField(max_length=64, blank=True, default="")
    result = models.CharField(max_length=20, default="success")
    details = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-date", "id"]

    def __str__(self):
        return self.action


class NewsletterSubscriber(models.Model):
    """Inscription à la lettre d'information depuis le site public.

    Seule l'inscription est enregistrée en base : aucun e-mail ni message
    WhatsApp n'est envoyé automatiquement.
    """

    id = models.CharField(primary_key=True, max_length=64, default=subscription_id)
    channel = models.CharField(max_length=16, default="email")
    email = models.CharField(max_length=255, blank=True, default="")
    phone = models.CharField(max_length=64, blank=True, default="")
    consent = models.BooleanField(default=False)
    source = models.CharField(max_length=64, blank=True, default="site")
    createdAt = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        ordering = ["-createdAt", "id"]
        verbose_name = "inscription à la newsletter"
        verbose_name_plural = "inscriptions à la newsletter"

    def __str__(self):
        return self.email or self.phone or self.id


class SiteSettings(models.Model):
    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=255, default="")
    shortName = models.CharField(max_length=64, blank=True, default="")
    tagline = models.TextField(blank=True, default="")
    logo = models.TextField(blank=True, default="")
    email = models.CharField(max_length=255, blank=True, default="")
    phone = models.CharField(max_length=64, blank=True, default="")
    address = models.TextField(blank=True, default="")
    city = models.CharField(max_length=120, blank=True, default="")
    facebook = models.CharField(max_length=500, blank=True, default="")
    linkedin = models.CharField(max_length=500, blank=True, default="")
    instagram = models.CharField(max_length=500, blank=True, default="")
    footerText = models.TextField(blank=True, default="")
    seoTitle = models.CharField(max_length=255, blank=True, default="")
    seoDescription = models.TextField(blank=True, default="")
    seoKeywords = models.TextField(blank=True, default="")
    maintenance = models.BooleanField(default=False)

    class Meta:
        verbose_name = "paramètres du site"
        verbose_name_plural = "paramètres du site"

    def __str__(self):
        return self.name or "Paramètres du site"
