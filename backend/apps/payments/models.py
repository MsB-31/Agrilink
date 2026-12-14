from django.conf import settings
from django.db import models


class TxType(models.TextChoices):
    PAYMENT = "PAYMENT", "Paiement (séquestre)"
    RELEASE_FARMER = "RELEASE_FARMER", "Libération à l'agriculteur"
    RELEASE_CARRIER = "RELEASE_CARRIER", "Libération au transporteur"
    REFUND = "REFUND", "Remboursement"
    COMMISSION = "COMMISSION", "Commission plateforme"


class TxStatus(models.TextChoices):
    PENDING = "PENDING", "En attente"
    DONE = "DONE", "Effectuée"
    FAILED = "FAILED", "Échouée"


class Provider(models.TextChoices):
    SIMULATED = "SIMULATED", "Simulation"
    MTN_MOMO = "MTN_MOMO", "MTN Mobile Money"
    ORANGE_MONEY = "ORANGE_MONEY", "Orange Money"


class EscrowTransaction(models.Model):
    """Journal du séquestre : chaque mouvement d'argent d'une commande est enregistré ici."""
    order = models.ForeignKey("orders.Order", on_delete=models.CASCADE, related_name="transactions")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
                             related_name="transactions", help_text="Payeur ou bénéficiaire (vide pour la commission).")
    type = models.CharField(max_length=16, choices=TxType.choices)
    amount = models.DecimalField(max_digits=12, decimal_places=0)
    status = models.CharField(max_length=8, choices=TxStatus.choices, default=TxStatus.DONE)
    provider = models.CharField(max_length=12, choices=Provider.choices, default=Provider.SIMULATED)
    reference = models.CharField(max_length=40, blank=True)
    message = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "transaction de séquestre"
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.type} {self.amount} FCFA ({self.order_id})"
