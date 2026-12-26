"""Authentification par session Django (cookie HttpOnly) + protection CSRF.

Aucun jeton n'est renvoyé au navigateur : la session est portée par un cookie
HttpOnly que le JavaScript ne peut pas lire. Le front-end ne conserve donc
aucune donnée d'authentification.
"""

from rest_framework.authentication import SessionAuthentication
from rest_framework.exceptions import PermissionDenied

CSRF_FAILED_MESSAGE = (
    "Requête refusée : le jeton de sécurité (CSRF) est absent ou invalide. "
    "Rechargez la page puis réessayez."
)


def _check_csrf(request):
    try:
        SessionAuthentication().enforce_csrf(request)
    except PermissionDenied as exc:
        raise PermissionDenied(CSRF_FAILED_MESSAGE) from exc


def enforce_csrf(request):
    """Vérifie le jeton CSRF même pour les requêtes anonymes (connexion, formulaires publics)."""
    _check_csrf(request)


class SessionAuthentication401(SessionAuthentication):
    """SessionAuthentication qui répond 401 (et non 403) sans session valide."""

    def enforce_csrf(self, request):
        _check_csrf(request)

    def authenticate_header(self, request):
        return 'Session realm="afshci-api"'
