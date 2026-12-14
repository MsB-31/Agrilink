from rest_framework.test import APITestCase

from apps.accounts.models import Role, User
from apps.catalog.models import Category, Product, Vehicle

PWD = "Agrilink123!"


class BaseAPITest(APITestCase):
    """Jeu de données commun : un utilisateur par rôle, un produit et un véhicule."""

    @classmethod
    def setUpTestData(cls):
        mk = lambda email, role, phone, **kw: User.objects.create_user(  # noqa: E731
            email=email, password=PWD, full_name=email.split("@")[0].title(), role=role, phone=phone, is_verified=True, **kw)
        cls.farmer = mk("farmer@t.test", Role.FARMER, "237670000001", region="Ouest")
        cls.farmer2 = mk("farmer2@t.test", Role.FARMER, "237670000002")
        cls.buyer = mk("buyer@t.test", Role.BUYER, "237680000001")
        cls.carrier = mk("carrier@t.test", Role.CARRIER, "237690000001")
        cls.admin = User.objects.create_superuser(email="admin@t.test", password=PWD, full_name="Admin", phone="237600000001")
        cls.cat = Category.objects.create(name="Légumes")
        cls.product = Product.objects.create(farmer=cls.farmer, category=cls.cat, name="Tomates", price=500, unit="kg",
                                             stock=100, min_quantity=10, region="Ouest", city="Foumbot")
        cls.product2 = Product.objects.create(farmer=cls.farmer2, category=cls.cat, name="Carottes", price=300, unit="kg", stock=50)
        cls.vehicle = Vehicle.objects.create(carrier=cls.carrier, type="PICKUP", capacity_kg=1000, zone="Ouest", base_price=20000)

    def login(self, user):
        self.client.force_authenticate(user=user)

    def new_order(self, quantity=20, with_vehicle=True):
        self.login(self.buyer)
        payload = {"items": [{"product": self.product.pk, "quantity": quantity}], "delivery_city": "Douala"}
        if with_vehicle:
            payload["vehicle"] = self.vehicle.pk
        res = self.client.post("/api/orders", payload)
        self.assertEqual(res.status_code, 201, res.content)
        return res.json()

    def pay(self, order_id, phone="670000123"):
        self.login(self.buyer)
        return self.client.post(f"/api/orders/{order_id}/pay", {"provider": "MTN_MOMO", "phone": phone})

    def advance_to_delivered(self, order_id, with_vehicle=True):
        self.pay(order_id)
        self.login(self.farmer)
        self.assertEqual(self.client.post(f"/api/orders/{order_id}/accept", {"accept": True}).status_code, 200)
        self.login(self.carrier if with_vehicle else self.farmer)
        self.assertEqual(self.client.post(f"/api/orders/{order_id}/transport").status_code, 200)
        self.assertEqual(self.client.post(f"/api/orders/{order_id}/delivered").status_code, 200)
