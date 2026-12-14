from datetime import timedelta
from decimal import Decimal

from django.core.management import call_command
from django.utils import timezone

from apps.orders.models import Order
from apps.payments.models import EscrowTransaction

from .helpers import BaseAPITest


class OrderFlowTests(BaseAPITest):
    def test_create_order_computes_totals_and_reserves_stock(self):
        order = self.new_order(quantity=20)
        self.assertEqual(order["status"], "CREATED")
        self.assertEqual(order["products_total"], "10000")   # 20 x 500
        self.assertEqual(order["transport_total"], "20000")
        self.assertEqual(order["commission"], "300")         # 3 % des produits
        self.assertTrue(order["reference"].startswith("AG-"))
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 80)

    def test_order_validations(self):
        self.login(self.buyer)
        base = {"delivery_city": "Douala"}
        # quantité sous le minimum
        self.assertEqual(self.client.post("/api/orders", {**base, "items": [{"product": self.product.pk, "quantity": 5}]}).status_code, 400)
        # stock insuffisant
        self.assertEqual(self.client.post("/api/orders", {**base, "items": [{"product": self.product.pk, "quantity": 999}]}).status_code, 400)
        # deux agriculteurs différents
        res = self.client.post("/api/orders", {**base, "items": [{"product": self.product.pk, "quantity": 20}, {"product": self.product2.pk, "quantity": 20}]})
        self.assertEqual(res.status_code, 400)
        # panier vide
        self.assertEqual(self.client.post("/api/orders", {**base, "items": []}).status_code, 400)

    def test_full_flow_with_escrow_release(self):
        order = self.new_order(quantity=20)
        oid = order["id"]
        self.assertEqual(self.pay(oid).json()["status"], "PAID_ESCROW")
        # les fonds sont bloqués : aucun versement à l'agriculteur
        self.login(self.farmer)
        wallet = self.client.get("/api/wallet").json()
        self.assertEqual(wallet["pending"], 9700)    # 10 000 − 300 de commission
        self.assertEqual(wallet["released"], 0)
        self.client.post(f"/api/orders/{oid}/accept", {"accept": True})
        self.login(self.carrier)
        self.client.post(f"/api/orders/{oid}/transport")
        self.assertEqual(self.client.post(f"/api/orders/{oid}/delivered").json()["status"], "DELIVERED")
        self.assertEqual(self.client.get("/api/wallet").json()["released"], 0)  # toujours rien avant confirmation
        self.login(self.buyer)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/confirm").json()["status"], "VALIDATED")
        self.login(self.farmer)
        self.assertEqual(self.client.get("/api/wallet").json()["released"], 9700)
        self.login(self.carrier)
        self.assertEqual(self.client.get("/api/wallet").json()["released"], 20000)
        types = set(EscrowTransaction.objects.filter(order_id=oid).values_list("type", flat=True))
        self.assertEqual(types, {"PAYMENT", "RELEASE_FARMER", "RELEASE_CARRIER", "COMMISSION"})

    def test_failed_payment_is_logged_and_order_stays_payable(self):
        oid = self.new_order()["id"]
        res = self.pay(oid, phone="670000000")  # se termine par 0000 : échec simulé
        self.assertEqual(res.status_code, 400)
        self.assertEqual(Order.objects.get(pk=oid).status, "CREATED")
        self.assertTrue(EscrowTransaction.objects.filter(order_id=oid, type="PAYMENT", status="FAILED").exists())
        self.assertEqual(self.pay(oid).status_code, 200)

    def test_invalid_transitions_rejected(self):
        oid = self.new_order()["id"]
        self.login(self.buyer)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/confirm").status_code, 400)  # pas encore livrée
        self.pay(oid)
        self.assertEqual(self.pay(oid).status_code, 400)  # double paiement
        self.login(self.carrier)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/delivered").status_code, 400)  # pas en transport

    def test_only_participants_can_act(self):
        oid = self.new_order()["id"]
        self.pay(oid)
        self.login(self.farmer2)
        self.assertEqual(self.client.get(f"/api/orders/{oid}").status_code, 404)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/accept", {"accept": True}).status_code, 404)

    def test_farmer_refusal_refunds_buyer_and_restores_stock(self):
        oid = self.new_order(quantity=20)["id"]
        self.pay(oid)
        self.login(self.farmer)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/accept", {"accept": False}).json()["status"], "CANCELLED")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 100)
        self.assertTrue(EscrowTransaction.objects.filter(order_id=oid, type="REFUND", amount=Decimal(30000)).exists())

    def test_buyer_cancel_before_payment_restores_stock(self):
        oid = self.new_order(quantity=20)["id"]
        self.login(self.buyer)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/cancel").json()["status"], "CANCELLED")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 100)

    def test_order_without_carrier_is_shipped_by_farmer(self):
        oid = self.new_order(with_vehicle=False)["id"]
        self.advance_to_delivered(oid, with_vehicle=False)
        self.login(self.buyer)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/confirm").json()["status"], "VALIDATED")
        self.assertFalse(EscrowTransaction.objects.filter(order_id=oid, type="RELEASE_CARRIER").exists())

    def test_auto_validation_after_72_hours(self):
        oid = self.new_order()["id"]
        self.advance_to_delivered(oid)
        Order.objects.filter(pk=oid).update(delivered_at=timezone.now() - timedelta(hours=71))
        call_command("auto_validate_orders")
        self.assertEqual(Order.objects.get(pk=oid).status, "DELIVERED")
        Order.objects.filter(pk=oid).update(delivered_at=timezone.now() - timedelta(hours=73))
        call_command("auto_validate_orders")
        self.assertEqual(Order.objects.get(pk=oid).status, "VALIDATED")
        self.assertTrue(EscrowTransaction.objects.filter(order_id=oid, type="RELEASE_FARMER").exists())

    def test_reviews_only_after_validation_and_once(self):
        oid = self.new_order()["id"]
        self.advance_to_delivered(oid)
        self.login(self.buyer)
        body = {"target": self.farmer.pk, "rating": 5, "comment": "Très frais"}
        self.assertEqual(self.client.post(f"/api/orders/{oid}/reviews", body).status_code, 400)  # pas validée
        self.client.post(f"/api/orders/{oid}/confirm")
        self.assertEqual(self.client.post(f"/api/orders/{oid}/reviews", body).status_code, 201)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/reviews", body).status_code, 400)  # doublon
        self.assertEqual(self.client.post(f"/api/orders/{oid}/reviews", {"target": self.farmer2.pk, "rating": 1}).status_code, 400)
        self.assertEqual(self.client.get(f"/api/products/{self.product.pk}").json()["farmer"]["rating"], 5.0)

    def test_order_shows_contact_phones_to_participants(self):
        order = self.new_order()
        self.assertEqual(order["farmer"]["phone"], self.farmer.phone)
