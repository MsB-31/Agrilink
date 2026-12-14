"""Logique métier des commandes : création, machine à états, séquestre."""
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Role
from apps.catalog.models import Product, ProductStatus
from apps.payments import services as payments
from core.exceptions import DomainError
from core.notifications import notify

from .models import Order, OrderItem, OrderStatus as S

# Transitions autorisées (voir diagramme d'états du dossier de conception).
TRANSITIONS = {
    S.CREATED: {S.PAID_ESCROW, S.CANCELLED},
    S.PAID_ESCROW: {S.ACCEPTED, S.CANCELLED},
    S.ACCEPTED: {S.IN_TRANSIT},
    S.IN_TRANSIT: {S.DELIVERED},
    S.DELIVERED: {S.VALIDATED, S.DISPUTED},
    S.DISPUTED: {S.VALIDATED, S.CANCELLED},
    S.VALIDATED: set(),
    S.CANCELLED: set(),
}


def move(order, new_status):
    if new_status not in TRANSITIONS[order.status]:
        raise DomainError(f"Transition impossible : {order.get_status_display()} vers {S(new_status).label}.")
    order.status = new_status


@transaction.atomic
def create_order(buyer, items, vehicle, delivery_city, delivery_address=""):
    """Crée une commande pour les produits d'un seul agriculteur et réserve le stock."""
    if buyer.role != Role.BUYER:
        raise DomainError("Seul un acheteur peut passer commande.")
    if not items:
        raise DomainError("La commande doit contenir au moins un produit.")
    wanted = {}
    for it in items:
        wanted[it["product"].pk] = wanted.get(it["product"].pk, 0) + it["quantity"]
    products = {p.pk: p for p in Product.objects.select_for_update().filter(pk__in=wanted)}
    farmers = {p.farmer_id for p in products.values()}
    if len(farmers) != 1:
        raise DomainError("Une commande ne peut contenir que les produits d'un seul agriculteur.")
    total = Decimal(0)
    lines = []
    for pid, qty in wanted.items():
        p = products[pid]
        if p.status != ProductStatus.ACTIVE:
            raise DomainError(f"« {p.name} » n'est plus disponible.")
        if qty < p.min_quantity:
            raise DomainError(f"Quantité minimale pour « {p.name} » : {p.min_quantity} {p.unit}.")
        if qty > p.stock:
            raise DomainError(f"Stock insuffisant pour « {p.name} » ({p.stock} {p.unit} disponibles).")
        total += p.price * qty
        lines.append((p, qty))
    transport = Decimal(0)
    if vehicle is not None:
        if not vehicle.is_available:
            raise DomainError("Ce moyen de transport n'est plus disponible.")
        transport = vehicle.base_price
    order = Order.objects.create(
        buyer=buyer, farmer=next(iter(products.values())).farmer, vehicle=vehicle, products_total=total,
        transport_total=transport, commission=payments.commission_for(total),
        delivery_city=delivery_city, delivery_address=delivery_address,
    )
    order.reference = f"AG-{1000 + order.pk}"
    order.save(update_fields=["reference"])
    for p, qty in lines:
        OrderItem.objects.create(order=order, product=p, quantity=qty, unit_price=p.price)
        p.stock -= qty
        if p.stock == 0:
            p.status = ProductStatus.SOLD_OUT
        p.save(update_fields=["stock", "status"])
    return order


def _restore_stock(order):
    for item in order.items.select_related("product"):
        p = item.product
        p.stock += item.quantity
        if p.status == ProductStatus.SOLD_OUT:
            p.status = ProductStatus.ACTIVE
        p.save(update_fields=["stock", "status"])


def _require_buyer(order, user):
    if order.buyer_id != user.id:
        raise DomainError("Seul l'acheteur de cette commande peut effectuer cette action.")


def _is_shipper(order, user):
    """Qui gère l'expédition : le transporteur du véhicule choisi, ou l'agriculteur si l'acheteur transporte lui-même."""
    if order.vehicle_id:
        return order.vehicle.carrier_id == user.id
    return order.farmer_id == user.id


@transaction.atomic
def cancel_by_buyer(order, user):
    _require_buyer(order, user)
    move(order, S.CANCELLED)
    _restore_stock(order)
    order.save(update_fields=["status"])
    return order


def pay(order, user, provider, phone):
    _require_buyer(order, user)
    if order.status != S.CREATED:
        raise DomainError("Cette commande a déjà été payée ou n'est plus payable.")
    payments.collect(order, user, provider, phone)  # lève PaymentFailed si refusé (journalisé)
    with transaction.atomic():
        move(order, S.PAID_ESCROW)
        order.paid_at = timezone.now()
        order.save(update_fields=["status", "paid_at"])
    notify(order.farmer, f"Nouvelle commande {order.reference}", f"Vous avez reçu la commande {order.reference}. Acceptez-la depuis votre espace.")
    return order


@transaction.atomic
def farmer_decision(order, user, accept):
    if order.farmer_id != user.id:
        raise DomainError("Seul l'agriculteur de cette commande peut effectuer cette action.")
    if accept:
        move(order, S.ACCEPTED)
    else:
        move(order, S.CANCELLED)
        payments.refund(order)
        _restore_stock(order)
    order.save(update_fields=["status"])
    notify(order.buyer, f"Commande {order.reference} {'acceptée' if accept else 'refusée'}",
           "Votre commande a été acceptée." if accept else "Votre commande a été refusée et vous êtes remboursé.")
    return order


@transaction.atomic
def start_transport(order, user):
    if not _is_shipper(order, user):
        raise DomainError("Seul le transporteur de cette commande (ou l'agriculteur sans transporteur) peut prendre en charge.")
    move(order, S.IN_TRANSIT)
    order.save(update_fields=["status"])
    return order


@transaction.atomic
def mark_delivered(order, user):
    if not _is_shipper(order, user):
        raise DomainError("Seul le transporteur de cette commande (ou l'agriculteur sans transporteur) peut déclarer la livraison.")
    move(order, S.DELIVERED)
    order.delivered_at = timezone.now()
    order.save(update_fields=["status", "delivered_at"])
    notify(order.buyer, f"Commande {order.reference} livrée",
           f"Confirmez la réception. Sans retour de votre part sous {settings.AUTO_VALIDATE_HOURS} h, les fonds seront libérés automatiquement.")
    return order


@transaction.atomic
def validate(order):
    """Valide la commande et libère les fonds (confirmation de l'acheteur, validation automatique ou décision admin)."""
    move(order, S.VALIDATED)
    order.validated_at = timezone.now()
    order.save(update_fields=["status", "validated_at"])
    payments.release(order)
    notify(order.farmer, f"Fonds libérés ({order.reference})", "Les fonds de votre commande ont été libérés.")
    return order


def confirm_by_buyer(order, user):
    _require_buyer(order, user)
    if order.status != S.DELIVERED:
        raise DomainError("La réception ne peut être confirmée qu'une fois la commande livrée (et sans litige ouvert).")
    return validate(order)


@transaction.atomic
def cancel_after_dispute(order):
    """Décision admin : remboursement de l'acheteur."""
    move(order, S.CANCELLED)
    order.save(update_fields=["status"])
    payments.refund(order)
    return order


def auto_validate_due_orders(now=None):
    """Valide les commandes livrées depuis plus de AUTO_VALIDATE_HOURS sans litige. Retourne leur nombre."""
    now = now or timezone.now()
    limit = now - timedelta(hours=settings.AUTO_VALIDATE_HOURS)
    due = Order.objects.filter(status=S.DELIVERED, delivered_at__lte=limit)
    count = 0
    for order in due:
        validate(order)
        count += 1
    return count
