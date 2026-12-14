from rest_framework import status
from rest_framework.exceptions import APIException


class DomainError(APIException):
    """Règle métier non respectée (statut invalide, stock insuffisant, paiement refusé…)."""
    status_code = status.HTTP_400_BAD_REQUEST
    default_code = "domain_error"
    default_detail = "Opération impossible."
