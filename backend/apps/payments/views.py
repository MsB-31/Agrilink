from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import wallet_summary


class WalletView(APIView):
    """Portefeuille : fonds en attente (séquestre) et fonds libérés."""
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def get(self, request):
        data = wallet_summary(request.user)
        data["pending"] = int(data["pending"])
        data["released"] = int(data["released"])
        for t in data["transactions"]:
            t["amount"] = int(t["amount"])
        return Response(data)
