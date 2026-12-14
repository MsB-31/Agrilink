from apps.payments.models import EscrowTransaction

from .helpers import BaseAPITest


class DisputeTests(BaseAPITest):
    def _delivered_order(self):
        oid = self.new_order()["id"]
        self.advance_to_delivered(oid)
        return oid

    def test_dispute_freezes_funds_then_admin_releases(self):
        oid = self._delivered_order()
        self.login(self.buyer)
        res = self.client.post(f"/api/orders/{oid}/dispute", {"reason": "Marchandise abîmée"})
        self.assertEqual(res.json()["status"], "DISPUTED")
        self.assertEqual(self.client.post(f"/api/orders/{oid}/confirm").status_code, 400)  # fonds gelés
        self.assertFalse(EscrowTransaction.objects.filter(order_id=oid, type__startswith="RELEASE").exists())
        self.login(self.admin)
        disputes = self.client.get("/api/admin/disputes").json()["results"]
        self.assertEqual(len(disputes), 1)
        res = self.client.post(f"/api/admin/disputes/{disputes[0]['id']}/resolve", {"decision": "RELEASE"})
        self.assertEqual(res.status_code, 200)
        self.assertTrue(EscrowTransaction.objects.filter(order_id=oid, type="RELEASE_FARMER").exists())
        self.assertEqual(self.client.post(f"/api/admin/disputes/{disputes[0]['id']}/resolve", {"decision": "REFUND"}).status_code, 400)

    def test_admin_refund_returns_money_to_buyer(self):
        oid = self._delivered_order()
        self.login(self.buyer)
        self.client.post(f"/api/orders/{oid}/dispute", {"reason": "Rien reçu"})
        self.login(self.admin)
        did = self.client.get("/api/admin/disputes").json()["results"][0]["id"]
        self.client.post(f"/api/admin/disputes/{did}/resolve", {"decision": "REFUND"})
        self.assertTrue(EscrowTransaction.objects.filter(order_id=oid, type="REFUND", amount=30000).exists())
        self.assertFalse(EscrowTransaction.objects.filter(order_id=oid, type="RELEASE_FARMER").exists())

    def test_cannot_dispute_before_delivery_or_by_non_buyer(self):
        oid = self.new_order()["id"]
        self.login(self.buyer)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/dispute", {"reason": "x"}).status_code, 400)
        self.login(self.farmer)
        self.assertEqual(self.client.post(f"/api/orders/{oid}/dispute", {"reason": "x"}).status_code, 403)

    def test_admin_stats_and_account_validation(self):
        self.login(self.admin)
        stats = self.client.get("/api/admin/stats").json()
        self.assertIn("volume_in_escrow", stats)
        res = self.client.patch(f"/api/admin/users/{self.farmer.pk}", {"is_verified": False})
        self.assertEqual(res.status_code, 200)
        self.farmer.refresh_from_db()
        self.assertFalse(self.farmer.is_verified)


class MessagingTests(BaseAPITest):
    def test_order_conversation_between_three_roles(self):
        oid = self.new_order()["id"]
        self.login(self.buyer)
        conv = self.client.post("/api/conversations", {"order": oid})
        self.assertEqual(conv.status_code, 201)
        self.assertEqual(len(conv.json()["participants"]), 3)
        cid = conv.json()["id"]
        self.assertEqual(self.client.post(f"/api/conversations/{cid}/messages", {"content": "Bonjour"}).status_code, 201)
        self.login(self.carrier)
        listing = self.client.get("/api/conversations").json()
        self.assertEqual(listing[0]["unread_count"], 1)
        msgs = self.client.get(f"/api/conversations/{cid}/messages").json()
        self.assertEqual(msgs[0]["content"], "Bonjour")
        self.assertEqual(self.client.get("/api/conversations").json()[0]["unread_count"], 0)

    def test_outsider_cannot_read_conversation(self):
        oid = self.new_order()["id"]
        self.login(self.buyer)
        cid = self.client.post("/api/conversations", {"order": oid}).json()["id"]
        self.login(self.farmer2)
        self.assertEqual(self.client.get(f"/api/conversations/{cid}/messages").status_code, 404)
        self.assertEqual(self.client.post("/api/conversations", {"order": oid}).status_code, 400)

    def test_product_conversation_with_farmer(self):
        self.login(self.buyer)
        res = self.client.post("/api/conversations", {"product": self.product.pk})
        self.assertEqual(res.status_code, 201)
        self.login(self.farmer)
        self.assertEqual(self.client.post("/api/conversations", {"product": self.product.pk}).status_code, 400)
