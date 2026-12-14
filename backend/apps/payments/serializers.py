from rest_framework import serializers

from .models import EscrowTransaction


class EscrowTransactionSerializer(serializers.ModelSerializer):
    order_reference = serializers.CharField(source="order.reference", read_only=True)
    type_label = serializers.CharField(source="get_type_display", read_only=True)

    class Meta:
        model = EscrowTransaction
        fields = ["id", "order", "order_reference", "type", "type_label", "amount", "status", "provider", "reference", "created_at"]
