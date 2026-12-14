from django.test import override_settings

from .helpers import PWD, BaseAPITest


class AuthAndRolesTests(BaseAPITest):
    def test_register_each_role_and_login(self):
        for role, phone in [("FARMER", "237611111111"), ("BUYER", "237622222222"), ("CARRIER", "237633333333")]:
            res = self.client.post("/api/auth/register", {
                "email": f"{role.lower()}@new.test", "password": "Un-Mot-De-Passe-9", "full_name": "Test User",
                "phone": phone, "role": role})
            self.assertEqual(res.status_code, 201, res.content)
            login = self.client.post("/api/auth/login", {"email": f"{role.lower()}@new.test", "password": "Un-Mot-De-Passe-9"})
            self.assertEqual(login.status_code, 200)
            self.assertIn("access", login.json())
            self.assertEqual(login.json()["user"]["role"], role)

    def test_cannot_self_register_as_admin(self):
        res = self.client.post("/api/auth/register", {"email": "x@x.test", "password": "Un-Mot-De-Passe-9",
                                                      "full_name": "X", "phone": "237699999999", "role": "ADMIN"})
        self.assertEqual(res.status_code, 400)

    def test_duplicate_email_and_weak_password_rejected(self):
        data = {"email": "buyer@t.test", "password": "Un-Mot-De-Passe-9", "full_name": "X", "phone": "237688888888", "role": "BUYER"}
        self.assertEqual(self.client.post("/api/auth/register", data).status_code, 400)
        data.update(email="ok@t.test", password="12345678")
        self.assertEqual(self.client.post("/api/auth/register", data).status_code, 400)

    def test_wrong_password_rejected(self):
        self.assertEqual(self.client.post("/api/auth/login", {"email": "buyer@t.test", "password": "mauvais"}).status_code, 401)

    def test_me_endpoint_cannot_change_role(self):
        self.login(self.buyer)
        res = self.client.patch("/api/me", {"role": "ADMIN", "city": "Douala"})
        self.assertEqual(res.status_code, 200)
        self.buyer.refresh_from_db()
        self.assertEqual(self.buyer.role, "BUYER")
        self.assertEqual(self.buyer.city, "Douala")

    def test_buyer_and_carrier_cannot_post_products(self):
        payload = {"category": self.cat.pk, "name": "Intrus", "price": 100, "unit": "kg", "stock": 5}
        for user in (self.buyer, self.carrier):
            self.login(user)
            self.assertEqual(self.client.post("/api/products", payload).status_code, 403)
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.post("/api/products", payload).status_code, 401)

    def test_farmer_and_buyer_cannot_post_vehicles(self):
        payload = {"type": "VAN", "capacity_kg": 500, "zone": "Douala", "base_price": 10000}
        for user in (self.farmer, self.buyer):
            self.login(user)
            self.assertEqual(self.client.post("/api/vehicles", payload).status_code, 403)
        self.login(self.carrier)
        self.assertEqual(self.client.post("/api/vehicles", payload).status_code, 201)

    def test_farmer_and_carrier_cannot_order(self):
        payload = {"items": [{"product": self.product.pk, "quantity": 20}], "delivery_city": "Douala"}
        for user in (self.farmer, self.carrier):
            self.login(user)
            self.assertEqual(self.client.post("/api/orders", payload).status_code, 403)

    @override_settings(REQUIRE_ACCOUNT_VERIFICATION=True)
    def test_unverified_farmer_cannot_publish_when_verification_required(self):
        self.farmer.is_verified = False
        self.farmer.save()
        self.login(self.farmer)
        res = self.client.post("/api/products", {"category": self.cat.pk, "name": "Maïs", "price": 100, "unit": "kg", "stock": 5})
        self.assertEqual(res.status_code, 403)

    def test_admin_endpoints_are_admin_only(self):
        self.login(self.buyer)
        self.assertEqual(self.client.get("/api/admin/users").status_code, 403)
        self.assertEqual(self.client.get("/api/admin/stats").status_code, 403)
        self.login(self.admin)
        self.assertEqual(self.client.get("/api/admin/stats").status_code, 200)

    def test_public_profiles_hide_phone(self):
        res = self.client.get(f"/api/products/{self.product.pk}")
        self.assertEqual(res.status_code, 200)
        self.assertNotIn("phone", res.json()["farmer"])
