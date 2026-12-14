from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class Category(models.Model):
    name = models.CharField("nom", max_length=80, unique=True)

    class Meta:
        verbose_name = "catégorie"
        ordering = ["name"]

    def __str__(self):
        return self.name


class ProductStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Actif"
    PAUSED = "PAUSED", "En pause"
    SOLD_OUT = "SOLD_OUT", "Épuisé"


class Product(models.Model):
    farmer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="products")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    name = models.CharField("nom", max_length=120)
    description = models.TextField(blank=True)
    price = models.DecimalField("prix unitaire (FCFA)", max_digits=12, decimal_places=0, validators=[MinValueValidator(1)])
    unit = models.CharField("unité", max_length=20, default="kg")
    stock = models.PositiveIntegerField(default=0)
    min_quantity = models.PositiveIntegerField("quantité minimale", default=1)
    region = models.CharField(max_length=80, blank=True)
    city = models.CharField(max_length=80, blank=True)
    status = models.CharField(max_length=10, choices=ProductStatus.choices, default=ProductStatus.ACTIVE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "produit"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "region"]), models.Index(fields=["category", "price"])]

    def __str__(self):
        return f"{self.name} ({self.farmer.full_name})"


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="products/%Y/%m/")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]


class VehicleType(models.TextChoices):
    PICKUP = "PICKUP", "Pick-up"
    VAN = "VAN", "Camionnette"
    TRICYCLE = "TRICYCLE", "Tricycle"
    TRUCK = "TRUCK", "Camion"


class Vehicle(models.Model):
    carrier = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="vehicles")
    type = models.CharField(max_length=10, choices=VehicleType.choices)
    description = models.CharField(max_length=200, blank=True)
    capacity_kg = models.PositiveIntegerField("capacité (kg)")
    zone = models.CharField("zone de couverture", max_length=120)
    base_price = models.DecimalField("tarif de base (FCFA)", max_digits=12, decimal_places=0, validators=[MinValueValidator(0)])
    is_available = models.BooleanField("disponible", default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "véhicule"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_type_display()} de {self.carrier.full_name}"


class VehicleImage(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="vehicles/%Y/%m/")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]
