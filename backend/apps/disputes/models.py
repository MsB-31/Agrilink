from django.conf import settings
from django.db import models


class DisputeStatus(models.TextChoices):
    OPEN = "OPEN", "Ouvert"
    RESOLVED = "RESOLVED", "Résolu"


class Decision(models.TextChoices):
    RELEASE = "RELEASE", "Libérer les fonds"
    REFUND = "REFUND", "Rembourser l'acheteur"


class Dispute(models.Model):
    order = models.OneToOneField("orders.Order", on_delete=models.CASCADE, related_name="dispute")
    opened_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="disputes_opened")
    reason = models.CharField(max_length=300)
    status = models.CharField(max_length=10, choices=DisputeStatus.choices, default=DisputeStatus.OPEN)
    decision = models.CharField(max_length=10, choices=Decision.choices, blank=True)
    resolved_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="disputes_resolved")
    opened_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "litige"
        ordering = ["-opened_at"]

    def __str__(self):
        return f"Litige {self.order.reference}"
