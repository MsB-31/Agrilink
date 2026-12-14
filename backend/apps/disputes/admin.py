from django.contrib import admin

from .models import Dispute


@admin.register(Dispute)
class DisputeAdmin(admin.ModelAdmin):
    list_display = ["order", "opened_by", "status", "decision", "opened_at"]
    list_filter = ["status", "decision"]
    readonly_fields = ["order", "opened_by", "reason", "opened_at", "resolved_at", "resolved_by", "decision", "status"]
    def has_add_permission(self, request): return False
