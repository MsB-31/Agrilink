"""Logique du séquestre : encaissement, libération des fonds, remboursement, portefeuille."""
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import Sum
from django.utils.module_loading import import_string

from core.exceptions import DomainError

from .models import EscrowTransaction, Provider, TxStatus, TxType

ESCROW_ORDER_STATUSES = ("PAID_ESCROW", "ACCEPTED", "IN_TRANSIT", "DELIVERED", "DISPUTED")
MOBILE_PROVIDERS = (Provider.MTN_MOMO, Provider.ORANGE_MONEY)


def get_provider():
    return import_string(settings.PAYMENT_PROVIDER_CLASS)()


def commission_for(products_total) -> Decimal:
    return (Decimal(products_total) * Decimal(str(settings.COMMISSION_RATE))).quantize(Decimal("1"))


class PaymentFailed(DomainError):
    default_code = "payment_failed"


def collect(order, buyer, provider_name, phone):
    """Encaisse le paiement de l'acheteur : l'argent reste bloqué sur la plateforme (séquestre)."""
    if provider_name not in MOBILE_PROVIDERS:
        raise DomainError("Moyen de paiement invalide : choisissez MTN_MOMO ou ORANGE_MONEY.")
    if not phone:
        raise DomainError("Le numéro Mobile Money est obligatoire.")
    amount = order.total
    result = get_provider().charge(amount=amount, provider=provider_name, phone=phone, order_ref=order.reference)
    tx = EscrowTransaction.objects.create(
        order=order, user=buyer, type=TxType.PAYMENT, amount=amount, provider=provider_name,
        reference=result.reference, message=result.message,
        status=TxStatus.DONE if result.success else TxStatus.FAILED,
    )
    if not result.success:
        # Le journal garde la trace de l'échec (pas de transaction englobante qui l'annulerait).
        raise PaymentFailed(result.message or "Paiement refusé.")
    return tx


def _already(order, tx_type):
    return EscrowTransaction.objects.filter(order=order, type=tx_type, status=TxStatus.DONE).exists()


@transaction.atomic
def release(order):
    """Libère les fonds : agriculteur (produits − commission), transporteur (transport), plateforme (commission)."""
    if not _already(order, TxType.PAYMENT):
        raise DomainError("Aucun paiement à libérer pour cette commande.")
    if _already(order, TxType.RELEASE_FARMER) or _already(order, TxType.REFUND):
        return
    fee = order.commission
    EscrowTransaction.objects.create(order=order, user=order.farmer, type=TxType.RELEASE_FARMER,
                                     amount=order.products_total - fee, provider=Provider.SIMULATED)
    if order.transport_total > 0 and order.vehicle_id:
        EscrowTransaction.objects.create(order=order, user=order.vehicle.carrier, type=TxType.RELEASE_CARRIER,
                                         amount=order.transport_total, provider=Provider.SIMULATED)
    if fee > 0:
        EscrowTransaction.objects.create(order=order, type=TxType.COMMISSION, amount=fee, provider=Provider.SIMULATED)


@transaction.atomic
def refund(order):
    """Rembourse l'acheteur de la totalité du paiement mis en séquestre."""
    if not _already(order, TxType.PAYMENT) or _already(order, TxType.REFUND) or _already(order, TxType.RELEASE_FARMER):
        return
    EscrowTransaction.objects.create(order=order, user=order.buyer, type=TxType.REFUND,
                                     amount=order.total, provider=Provider.SIMULATED)


def wallet_summary(user):
    """Fonds en attente (séquestre) et fonds libérés pour l'utilisateur connecté."""
    from apps.orders.models import Order

    def total(qs, field):
        return qs.aggregate(s=Sum(field))["s"] or Decimal(0)

    done = EscrowTransaction.objects.filter(user=user, status=TxStatus.DONE)
    if user.role == "FARMER":
        pending_orders = Order.objects.filter(farmer=user, status__in=ESCROW_ORDER_STATUSES)
        pending = total(pending_orders, "products_total") - total(pending_orders, "commission")
        released = total(done.filter(type=TxType.RELEASE_FARMER), "amount")
    elif user.role == "CARRIER":
        pending = total(Order.objects.filter(vehicle__carrier=user, status__in=ESCROW_ORDER_STATUSES), "transport_total")
        released = total(done.filter(type=TxType.RELEASE_CARRIER), "amount")
    else:
        orders = Order.objects.filter(buyer=user, status__in=ESCROW_ORDER_STATUSES)
        pending = total(orders, "products_total") + total(orders, "transport_total")
        released = total(done.filter(type=TxType.REFUND), "amount")
    return {"role": user.role, "pending": pending, "released": released,
            "transactions": list(done.values("id", "order__reference", "type", "amount", "provider", "created_at")[:20])}
