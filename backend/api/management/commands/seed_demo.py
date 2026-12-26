"""Charge le jeu de données de démonstration (export JSON des seeds du frontend).

Usage :
    python manage.py seed_demo            # crée uniquement les enregistrements absents
    python manage.py seed_demo --fresh    # vide les tables concernées avant de réinsérer

Sans --fresh, la commande est idempotente et non destructive : elle peut être
exécutée à chaque déploiement sans écraser les contenus saisis dans l'admin.

Les comptes utilisateurs reçoivent le mot de passe AFSHCI_DEFAULT_PASSWORD
(« afshci2026 » par défaut). Les membres de démonstration ne sont jamais
publiés dans l'annuaire public (publicProfile=False).
"""

import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from api.models import (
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

SEED_DIR = Path(__file__).resolve().parents[2] / "seed_data"

COLLECTIONS = [
    ("roles", Role),
    ("members", Member),
    ("news", NewsArticle),
    ("events", EventItem),
    ("applications", Application),
    ("partners", Partner),
    ("albums", Album),
    ("media", MediaItem),
    ("pages", SitePage),
    ("newsletters", Newsletter),
    ("socialPosts", SocialPost),
    ("banners", Banner),
    ("commissions", Commission),
    ("faqs", FaqItem),
    ("documents", DocumentItem),
    ("activities", Activity),
]

SETTINGS_FIELDS = [
    "name",
    "shortName",
    "tagline",
    "logo",
    "email",
    "phone",
    "address",
    "city",
    "facebook",
    "linkedin",
    "instagram",
    "footerText",
    "seoTitle",
    "seoDescription",
    "seoKeywords",
    "maintenance",
]


def load_json(name):
    with open(SEED_DIR / f"{name}.json", encoding="utf-8") as handle:
        return json.load(handle)


class Command(BaseCommand):
    help = "Charge les données de démonstration AFSHCI en base."

    def add_arguments(self, parser):
        parser.add_argument(
            "--fresh",
            action="store_true",
            help="Supprime les données existantes des collections de démo avant insertion.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        fresh = options["fresh"]

        if fresh:
            for _name, model in COLLECTIONS:
                model.objects.all().delete()
            User.objects.all().delete()
            NewsletterSubscriber.objects.all().delete()
            SiteSettings.objects.all().delete()
            self.stdout.write("Tables vidées.")

        password = settings.DEFAULT_USER_PASSWORD

        # Utilisateurs (mot de passe haché). Sans --fresh, les comptes existants
        # ne sont jamais modifiés (mot de passe, rôle, statut conservés).
        users = load_json("users")
        created_users = 0
        for row in users:
            row = dict(row)
            user_id = row.pop("id")
            user = User.objects.filter(id=user_id).first()
            if user is None:
                user = User(id=user_id, **row)
                user.set_password(password)
                user.save()
                created_users += 1
            elif fresh:
                for key, value in row.items():
                    setattr(user, key, value)
                user.set_password(password)
                user.save()
            elif not user.has_usable_password():
                user.set_password(password)
                user.save()

        # Rôles et collections simples. Sans --fresh, seules les fiches
        # absentes sont créées : les modifications faites dans l'admin sont conservées.
        created_total = 0
        for name, model in COLLECTIONS:
            rows = load_json(name)
            created = 0
            for row in rows:
                row = dict(row)
                if name == "members":
                    # Les fiches de démonstration (e-mails @example.ci) restent privées.
                    row["publicProfile"] = False
                pk = row.pop("id")
                if not model.objects.filter(id=pk).exists():
                    model.objects.create(id=pk, **row)
                    created += 1
            created_total += created
            self.stdout.write(f"{name}: {created} créé(s) / {len(rows)}")

        # Paramètres du site (singleton) : créés uniquement s'ils n'existent pas encore.
        settings_rows = load_json("settings")
        if settings_rows and not SiteSettings.objects.exists():
            payload = {key: settings_rows[0].get(key, "") for key in SETTINGS_FIELDS}
            payload["maintenance"] = bool(settings_rows[0].get("maintenance", False))
            SiteSettings.objects.create(**payload)

        self.stdout.write(
            self.style.SUCCESS(
                f"Initialisation terminée ({created_users} utilisateur(s) créé(s), "
                f"{created_total} fiche(s) créée(s), mot de passe par défaut « {password} »)."
            )
        )
