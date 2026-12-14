"""Passerelles de paiement. Le MVP utilise une simulation ; une vraie passerelle (agrégateur Mobile Money
avec séquestre) pourra la remplacer en changeant uniquement PAYMENT_PROVIDER_CLASS dans les réglages."""
import uuid
from dataclasses import dataclass


@dataclass
class ProviderResult:
    success: bool
    reference: str = ""
    message: str = ""


class PaymentProvider:
    def charge(self, *, amount, provider: str, phone: str, order_ref: str) -> ProviderResult:
        raise NotImplementedError


class SimulatedProvider(PaymentProvider):
    """Simulation : tout paiement réussit, sauf si le numéro se termine par 0000 (cas d'échec de démonstration)."""

    def charge(self, *, amount, provider, phone, order_ref):
        if str(phone).endswith("0000"):
            return ProviderResult(False, message="Paiement refusé (simulation : solde insuffisant).")
        return ProviderResult(True, reference="SIM-" + uuid.uuid4().hex[:10].upper(), message="Paiement simulé accepté.")
