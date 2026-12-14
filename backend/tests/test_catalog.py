import io

from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.catalog.models import Product

from .helpers import BaseAPITest


def fake_image(fmt="PNG", size=(1600, 1200)):
    buf = io.BytesIO()
    Image.new("RGB", size, (30, 120, 70)).save(buf, format=fmt)
    return SimpleUploadedFile(f"photo.{fmt.lower()}", buf.getvalue(), content_type=f"image/{fmt.lower()}")


class CatalogTests(BaseAPITest):
    def test_public_catalog_filters_and_pagination(self):
        for i in range(10):
            Product.objects.create(farmer=self.farmer, category=self.cat, name=f"Produit {i}", price=100 + i, stock=10)
        res = self.client.get("/api/products")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()["results"]), 8)  # pagination légère
        self.assertEqual(self.client.get("/api/products?max_price=300").json()["count"], 11)  # 10 produits + Carottes (Tomates à 500 exclues)
        self.assertEqual(self.client.get("/api/products?region=ouest").json()["count"], 1)
        self.assertEqual(self.client.get("/api/products?search=tomates").json()["count"], 1)

    def test_paused_products_hidden_from_public_but_visible_to_owner(self):
        self.product.status = "PAUSED"
        self.product.save()
        self.assertEqual(self.client.get(f"/api/products/{self.product.pk}").status_code, 404)
        self.login(self.farmer)
        self.assertEqual(self.client.get(f"/api/products/{self.product.pk}").status_code, 200)

    def test_farmer_cannot_edit_someone_elses_product(self):
        self.login(self.farmer)
        self.assertEqual(self.client.patch(f"/api/products/{self.product2.pk}", {"price": 1}).status_code, 404)
        self.assertEqual(self.client.patch(f"/api/products/{self.product.pk}", {"price": 650}).status_code, 200)

    def test_min_quantity_cannot_exceed_stock(self):
        self.login(self.farmer)
        res = self.client.post("/api/products", {"category": self.cat.pk, "name": "Test", "price": 100, "unit": "kg", "stock": 5, "min_quantity": 10})
        self.assertEqual(res.status_code, 400)

    def test_product_image_upload_converts_to_webp_and_limits_to_three(self):
        self.login(self.farmer)
        for _ in range(3):
            res = self.client.post(f"/api/products/{self.product.pk}/images", {"image": fake_image()}, format="multipart")
            self.assertEqual(res.status_code, 201, res.content)
            self.assertTrue(res.json()["image"].endswith(".webp"))
        res = self.client.post(f"/api/products/{self.product.pk}/images", {"image": fake_image()}, format="multipart")
        self.assertEqual(res.status_code, 400)
        img = self.product.images.first().image
        self.assertLess(img.size, 80_000)  # écoconception : image légère
        img.close()

    def test_vehicle_image_upload_and_delete_by_owner_only(self):
        self.login(self.carrier)
        res = self.client.post(f"/api/vehicles/{self.vehicle.pk}/images", {"image": fake_image("JPEG")}, format="multipart")
        self.assertEqual(res.status_code, 201, res.content)
        image_id = res.json()["id"]
        self.login(self.farmer)
        self.assertEqual(self.client.post(f"/api/vehicles/{self.vehicle.pk}/images", {"image": fake_image()}, format="multipart").status_code, 403)
        self.login(self.carrier)
        self.assertEqual(self.client.delete(f"/api/vehicles/{self.vehicle.pk}/images/{image_id}").status_code, 204)

    def test_invalid_file_rejected(self):
        self.login(self.farmer)
        bad = SimpleUploadedFile("virus.png", b"pas une image", content_type="image/png")
        res = self.client.post(f"/api/products/{self.product.pk}/images", {"image": bad}, format="multipart")
        self.assertEqual(res.status_code, 400)

    def test_vehicle_filters(self):
        self.assertEqual(self.client.get("/api/vehicles?type=PICKUP").json()["count"], 1)
        self.assertEqual(self.client.get("/api/vehicles?type=TRICYCLE").json()["count"], 0)
