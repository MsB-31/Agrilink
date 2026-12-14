from django.core.management.base import BaseCommand

from apps.accounts.models import Role, User
from apps.catalog.models import Category, Product, Vehicle

PASSWORD = "Agrilink123!"

USERS = [
    ("admin@agrilink.test", "Administrateur AgriLink", Role.ADMIN, "237600000001", "Littoral", "Douala"),
    ("marie@agrilink.test", "Marie Nkoulou", Role.FARMER, "237670000001", "Ouest", "Foumbot"),
    ("paul@agrilink.test", "Paul Tchoumi", Role.FARMER, "237670000002", "Centre", "Mbalmayo"),
    ("alain@agrilink.test", "Alain Mbarga", Role.BUYER, "237680000001", "Littoral", "Douala"),
    ("fatou@agrilink.test", "Fatou Bello", Role.BUYER, "237680000002", "Centre", "Yaoundé"),
    ("jean@agrilink.test", "Jean Essomba", Role.CARRIER, "237690000001", "Littoral", "Douala"),
    ("ibrahim@agrilink.test", "Ibrahim Moussa", Role.CARRIER, "237690000002", "Centre", "Yaoundé"),
]
CATEGORIES = ["Légumes", "Fruits", "Tubercules", "Céréales", "Épices"]
PRODUCTS = [  # ferme, catégorie, nom, prix, unité, stock, minimum, région, ville
    ("marie@agrilink.test", "Légumes", "Tomates fraîches", 450, "kg", 800, 20, "Ouest", "Foumbot"),
    ("marie@agrilink.test", "Légumes", "Carottes", 350, "kg", 500, 20, "Ouest", "Foumbot"),
    ("marie@agrilink.test", "Légumes", "Chou vert", 300, "kg", 400, 10, "Ouest", "Foumbot"),
    ("paul@agrilink.test", "Fruits", "Plantain mûr", 250, "kg", 1200, 50, "Centre", "Mbalmayo"),
    ("paul@agrilink.test", "Fruits", "Avocats", 600, "kg", 300, 10, "Centre", "Mbalmayo"),
    ("paul@agrilink.test", "Fruits", "Ananas", 500, "pièce", 250, 10, "Centre", "Mbalmayo"),
]
VEHICLES = [  # transporteur, type, description, capacité, zone, tarif
    ("jean@agrilink.test", "PICKUP", "Pick-up bâché", 1000, "Littoral et Ouest", 25000),
    ("jean@agrilink.test", "VAN", "Camionnette frigorifique", 2500, "Douala et environs", 40000),
    ("ibrahim@agrilink.test", "TRICYCLE", "Tricycle de livraison", 500, "Yaoundé et périphérie", 8000),
]


class Command(BaseCommand):
    help = "Crée des données de démonstration (comptes, catégories, produits, véhicules). Idempotent."

    def handle(self, *args, **options):
        users = {}
        for email, name, role, phone, region, city in USERS:
            u, created = User.objects.get_or_create(email=email, defaults=dict(
                full_name=name, role=role, phone=phone, region=region, city=city, is_verified=True,
                is_staff=role == Role.ADMIN, is_superuser=role == Role.ADMIN))
            if created:
                u.set_password(PASSWORD)
                u.save()
            users[email] = u
        cats = {n: Category.objects.get_or_create(name=n)[0] for n in CATEGORIES}
        for email, cat, name, price, unit, stock, minimum, region, city in PRODUCTS:
            Product.objects.get_or_create(farmer=users[email], name=name, defaults=dict(
                category=cats[cat], price=price, unit=unit, stock=stock, min_quantity=minimum, region=region, city=city,
                description=f"{name} de {city}, récolte de la semaine."))
        for email, vtype, desc, cap, zone, price in VEHICLES:
            Vehicle.objects.get_or_create(carrier=users[email], type=vtype, defaults=dict(
                description=desc, capacity_kg=cap, zone=zone, base_price=price))
        self.stdout.write(self.style.SUCCESS("Données de démonstration prêtes."))
        self.stdout.write(f"Mot de passe de tous les comptes : {PASSWORD}")
        for email, name, role, *_ in USERS:
            self.stdout.write(f"  {role:8} {email}")
