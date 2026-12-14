from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class AgriUserAdmin(UserAdmin):
    ordering = ["-date_joined"]
    list_display = ["email", "full_name", "role", "region", "is_verified", "is_active", "date_joined"]
    list_filter = ["role", "is_verified", "is_active", "region"]
    search_fields = ["email", "full_name", "phone"]
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Profil", {"fields": ("full_name", "phone", "role", "region", "city", "main_crop", "coverage_zone")}),
        ("Statut", {"fields": ("is_verified", "is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Dates", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = ((None, {"classes": ("wide",), "fields": ("email", "full_name", "role", "password1", "password2")}),)
    actions = ["valider_comptes"]

    @admin.action(description="Valider les comptes sélectionnés")
    def valider_comptes(self, request, queryset):
        queryset.update(is_verified=True)
