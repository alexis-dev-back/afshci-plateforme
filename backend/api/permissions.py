"""Contrôle d'accès côté serveur (rôles et matrice de permissions).

Toutes les décisions d'autorisation sont prises ici, à partir de la fiche
utilisateur et du rôle enregistrés en base. Le front-end ne fait aucune
vérification de sécurité : il reçoit uniquement les permissions calculées
par le serveur pour adapter l'affichage (menu, boutons).
"""

from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

from .models import Role

PERMISSION_MODULES = (
    "content",
    "events",
    "members",
    "applications",
    "partners",
    "communication",
    "settings",
)
PERMISSION_ACTIONS = ("view", "create", "edit", "delete", "publish", "approve")


def empty_permissions():
    return {
        module: {action: False for action in PERMISSION_ACTIONS}
        for module in PERMISSION_MODULES
    }


def normalize_permissions(raw):
    """Retourne une matrice complète et booléenne (jamais de valeur arbitraire)."""
    result = empty_permissions()
    if not isinstance(raw, dict):
        return result
    for module in PERMISSION_MODULES:
        values = raw.get(module)
        if not isinstance(values, dict):
            continue
        for action in PERMISSION_ACTIONS:
            result[module][action] = values.get(action) is True
    return result


def permissions_for_user(user):
    if not user or not getattr(user, "is_authenticated", False):
        return empty_permissions()
    if not getattr(user, "is_active", False) or getattr(user, "status", "active") != "active":
        return empty_permissions()
    role = Role.objects.filter(pk=getattr(user, "roleId", "")).first()
    if role is None:
        return empty_permissions()
    return normalize_permissions(role.permissions)


def user_has_permission(user, module, action):
    if module not in PERMISSION_MODULES or action not in PERMISSION_ACTIONS:
        return False
    return permissions_for_user(user)[module][action]


def required_action_for(request, view):
    """Action par défaut d'un ViewSet selon la méthode HTTP / l'action DRF."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return "view"
    action = getattr(view, "action", None)
    return {
        "create": "create",
        "update": "edit",
        "partial_update": "edit",
        "destroy": "delete",
    }.get(action, "edit")


class HasModulePermission(BasePermission):
    """Vérifie que l'utilisateur possède la permission demandée sur le module.

    La vue expose ``module`` et, si nécessaire, ``required_permission(request)``
    qui peut renvoyer :
    - une action de la matrice (« view », « create », ...) ;
    - ``None`` pour autoriser tout utilisateur authentifié ;
    - ``False`` pour refuser.
    """

    message = "Vous n'avez pas les droits nécessaires pour effectuer cette action."

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated or not user.is_active:
            return False
        checker = getattr(view, "required_permission", None)
        required = checker(request) if callable(checker) else required_action_for(request, view)
        if required is None:
            return True
        if required is False:
            raise PermissionDenied(self.message)
        module = getattr(view, "module", None)
        if not module:
            raise PermissionDenied(self.message)
        if not user_has_permission(user, module, required):
            raise PermissionDenied(self.message)
        return True
