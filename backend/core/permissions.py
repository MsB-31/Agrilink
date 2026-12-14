from django.conf import settings
from rest_framework.permissions import SAFE_METHODS, BasePermission

from apps.accounts.models import Role


class HasRole(BasePermission):
    """Autorise uniquement les rôles listés. Utiliser via has_role(Role.X, ...)."""
    roles: tuple = ()
    message = "Votre type de compte ne permet pas cette action."

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role in self.roles)


def has_role(*roles):
    return type("HasRole_" + "_".join(roles), (HasRole,), {"roles": tuple(roles)})


def read_only_or_role(*roles, verified=True):
    """Lecture publique ; écriture réservée aux rôles donnés (et comptes validés si exigé)."""

    class ReadOnlyOrRole(BasePermission):
        message = "Votre type de compte ne permet pas cette action."

        def has_permission(self, request, view):
            if request.method in SAFE_METHODS:
                return True
            user = request.user
            if not (user and user.is_authenticated and user.role in roles):
                return False
            if verified and settings.REQUIRE_ACCOUNT_VERIFICATION and not user.is_verified:
                self.message = "Votre compte doit être validé par un administrateur avant de publier."
                return False
            return True

    return ReadOnlyOrRole


IsAdminRole = has_role(Role.ADMIN)
