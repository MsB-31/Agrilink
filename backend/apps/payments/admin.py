from django.contrib import admin

from .models import EscrowTransaction


@admin.register(EscrowTransaction)
class EscrowTransactionAdmin(admin.ModelAdmin):
    list_display = ["id", "order", "type", "amount", "status", "provider", "user", "created_at"]
    list_filter = ["type", "status", "provider"]
    search_fields = ["order__reference", "reference"]
    readonly_fields = [f.name for f in EscrowTransaction._meta.fields]
    def has_add_permission(self, request): return False
    def has_delete_permission(self, request, obj=None): return False
