from rest_framework import serializers

from .models import Dispute


class DisputeSerializer(serializers.ModelSerializer):
    order_reference = serializers.CharField(source="order.reference", read_only=True)
    order_status = serializers.CharField(source="order.status", read_only=True)
    order_total = serializers.DecimalField(source="order.total", max_digits=12, decimal_places=0, read_only=True)
    opened_by_name = serializers.CharField(source="opened_by.full_name", read_only=True)

    class Meta:
        model = Dispute
        fields = ["id", "order", "order_reference", "order_status", "order_total", "opened_by", "opened_by_name",
                  "reason", "status", "decision", "resolved_by", "opened_at", "resolved_at"]
