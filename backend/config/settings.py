"""Configuration Django de l'API AFSHCI.

- En local : SQLite (backend/db.sqlite3) si DATABASE_URL n'est pas défini.
- En production (Vercel) : PostgreSQL via la variable DATABASE_URL.
"""

import os
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

# .env.local est généré par `vercel env pull` (non versionné), .env pour le développement local.
load_dotenv(BASE_DIR / ".env.local")
load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.environ.get(
    "DJANGO_SECRET_KEY",
    "dev-insecure-secret-key-afshci-change-me-in-production",
)
# Par défaut : DEBUG activé en local, désactivé sur Vercel (surchargeable via DJANGO_DEBUG).
_debug_default = "false" if os.environ.get("VERCEL") else "true"
DEBUG = os.environ.get("DJANGO_DEBUG", _debug_default).strip().lower() in ("1", "true", "yes", "on")

ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,.vercel.app").split(",")
    if host.strip()
]
_vercel_url = os.environ.get("VERCEL_URL")
if _vercel_url and _vercel_url not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(_vercel_url)

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "DJANGO_CSRF_TRUSTED_ORIGINS",
        "https://afshci-plateforme.vercel.app,https://*.vercel.app",
    ).split(",")
    if origin.strip()
]

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.auth",
    "django.contrib.sessions",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "api",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "api.middleware.NoStoreApiMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {"context_processors": []},
    },
]

WSGI_APPLICATION = "config.wsgi.application"

DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
if not DATABASE_URL and not DEBUG:
    # SQLite n'est pas persistant ni accessible en écriture dans les fonctions Vercel.
    # Échouer au démarrage évite de servir une API déployée sans sa base configurée.
    raise ImproperlyConfigured(
        "DATABASE_URL est obligatoire lorsque DEBUG=False. "
        "Configurez l'URL PostgreSQL de production dans les variables d'environnement Vercel."
    )

if DATABASE_URL:
    # PostgreSQL (Neon / Vercel). Connexions courtes adaptées au serverless.
    DATABASES = {
        "default": dj_database_url.parse(
            DATABASE_URL,
            conn_max_age=0,
            conn_health_checks=False,
        )
    }
else:
    # SQLite reste réservé au développement local (DEBUG=True).
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

AUTH_USER_MODEL = "api.User"
AUTH_PASSWORD_VALIDATORS = []

LANGUAGE_CODE = "fr-fr"
TIME_ZONE = "Africa/Abidjan"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"

# ---------------------------------------------------------------------------
# Sessions serveur et protection CSRF
# ---------------------------------------------------------------------------
# La session est portée par un cookie HttpOnly : le JavaScript ne peut ni le lire
# ni le modifier. Le cookie CSRF (lisible par le front-end) sert uniquement à
# signer les requêtes mutantes (en-tête X-CSRFToken).
SESSION_COOKIE_NAME = "afshci_session"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_AGE = 60 * 60 * 8  # 8 heures
SESSION_SAVE_EVERY_REQUEST = False

CSRF_COOKIE_NAME = "csrftoken"
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SECURE = not DEBUG

# Les médias de la galerie peuvent être envoyés en base64 dans le JSON (maquette).
DATA_UPLOAD_MAX_MEMORY_SIZE = 15 * 1024 * 1024

# CORS : le site public appelle l'API depuis son propre domaine via rewrite Vercel,
# ces origines servent pour les aperçus et le développement local.
CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://[a-z0-9-]+\.vercel\.app$",
]
CORS_ALLOW_CREDENTIALS = True

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "api.authentication.SessionAuthentication401",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "login": "20/min",
        "application": "30/hour",
        "subscription": "60/hour",
        "event_registration": "30/hour",
    },
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_RENDERER_CLASSES": [
        "rest_framework.renderers.JSONRenderer",
    ],
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
    ],
    "UNAUTHENTICATED_USER": None,
    "COERCE_DECIMAL_TO_STRING": False,
}

# Mot de passe attribué aux comptes créés depuis l'interface d'administration.
DEFAULT_USER_PASSWORD = os.environ.get("AFSHCI_DEFAULT_PASSWORD", "afshci2026")

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}
