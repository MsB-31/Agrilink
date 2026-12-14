from django.db import transaction
from django.utils import timezone

from apps.orders import services as orders
from apps.orders.models import OrderStatus
from core.exceptions import DomainError
from core.notifications import notify

from .models import Decision, Dispute, DisputeStatus


@transaction.atomic
def open_dispute(order, user, reason):
    if order.buyer_id != user.id:
        raise DomainError("Seul l'acheteur peut signaler un problème.")
    if order.status != OrderStatus.DELIVERED:
        raise DomainError("Un problème ne peut être signalé qu'après la livraison, avant la validation.")
    orders.move(order, OrderStatus.DISPUTED)
    order.save(update_fields=["status"])
    dispute = Dispute.objects.create(order=order, opened_by=user, reason=reason)
    notify(order.farmer, f"Litige sur la commande {order.reference}", f"L'acheteur signale un problème : {reason}")
    return dispute


@transaction.atomic
def resolve_dispute(dispute, admin, decision):
    if dispute.status != DisputeStatus.OPEN:
        raise DomainError("Ce litige est déjà résolu.")
    if decision not in Decision.values:
        raise DomainError("Décision invalide : RELEASE ou REFUND.")
    order = dispute.order
    if decision == Decision.RELEASE:
        orders.validate(order)
    else:
        orders.cancel_after_dispute(order)
    dispute.status = DisputeStatus.RESOLVED
    dispute.decision = decision
    dispute.resolved_by = admin
    dispute.resolved_at = timezone.now()
    dispute.save()
    notify(order.buyer, f"Litige {order.reference} résolu", f"Décision de l'administrateur : {Decision(decision).label}.")
    return dispute
