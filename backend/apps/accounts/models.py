from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.db import models


class Role(models.TextChoices):
    FARMER = "FARMER", "Agriculteur"
    BUYER = "BUYER", "Acheteur"
    CARRIER = "CARRIER", "Transporteur"
    ADMIN = "ADMIN", "Administrateur"


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create(self, email, password, **extra):
        if not email:
            raise ValueError("L'adresse e-mail est obligatoire.")
        user = self.model(email=self.normalize_email(email).lower(), **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create(email, password, **extra)

    def create_superuser(self, email, password=None, **extra):
        extra.update(is_staff=True, is_superuser=True, role=Role.ADMIN, is_verified=True)
        return self._create(email, password, **extra)


class User(AbstractUser):
    """Utilisateur AgriLink : connexion par e-mail, un seul rôle par compte."""
    username = None
    first_name = None
    last_name = None

    email = models.EmailField(unique=True)
    full_name = models.CharField("nom complet", max_length=150)
    phone = models.CharField("téléphone", max_length=20, unique=True, null=True, blank=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.BUYER)
    region = models.CharField(max_length=80, blank=True)
    city = models.CharField(max_length=80, blank=True)
    main_crop = models.CharField("culture principale", max_length=80, blank=True)       # agriculteur
    coverage_zone = models.CharField("zone de couverture", max_length=120, blank=True)  # transporteur
    is_verified = models.BooleanField("compte validé", default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]
    objects = UserManager()

    class Meta:
        verbose_name = "utilisateur"
        verbose_name_plural = "utilisateurs"
        ordering = ["-date_joined"]

    def get_full_name(self):
        return self.full_name

    def get_short_name(self):
        return self.full_name.split(" ")[0] if self.full_name else self.email

    def __str__(self):
        return f"{self.full_name} ({self.get_role_display()})"
