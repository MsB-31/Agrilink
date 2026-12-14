from django.contrib.auth.password_validation import validate_password
from django.db.models import Avg
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema, extend_schema_field
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Role, User

SELF_REGISTER_ROLES = [Role.FARMER, Role.BUYER, Role.CARRIER]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    role = serializers.ChoiceField(choices=[(r.value, r.label) for r in SELF_REGISTER_ROLES])
    phone = serializers.CharField(max_length=20)

    class Meta:
        model = User
        fields = ["id", "email", "password", "full_name", "phone", "role", "region", "city", "main_crop", "coverage_zone"]

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Un compte existe déjà avec cet e-mail.")
        return value

    def validate_phone(self, value):
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("Un compte existe déjà avec ce numéro.")
        return value

    def validate(self, attrs):
        validate_password(attrs["password"], User(email=attrs.get("email"), full_name=attrs.get("full_name", "")))
        return attrs

    def create(self, validated):
        password = validated.pop("password")
        return User.objects.create_user(password=password, **validated)


class PublicUserSerializer(serializers.ModelSerializer):
    """Profil visible par tous : aucune coordonnée privée."""
    rating = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "full_name", "role", "region", "city", "is_verified", "rating"]

    @extend_schema_field(OpenApiTypes.FLOAT)
    def get_rating(self, obj):
        value = obj.reviews_received.aggregate(avg=Avg("rating"))["avg"]
        return round(value, 1) if value is not None else None


class ContactUserSerializer(PublicUserSerializer):
    """Profil d'un participant à une commande : le téléphone devient visible."""

    class Meta(PublicUserSerializer.Meta):
        fields = PublicUserSerializer.Meta.fields + ["phone"]


class MeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "full_name", "phone", "role", "region", "city", "main_crop", "coverage_zone", "is_verified", "date_joined"]
        read_only_fields = ["id", "email", "role", "is_verified", "date_joined"]

    def validate_phone(self, value):
        qs = User.objects.filter(phone=value).exclude(pk=self.instance.pk if self.instance else None)
        if qs.exists():
            raise serializers.ValidationError("Ce numéro est déjà utilisé.")
        return value


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["name"] = user.full_name
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = MeSerializer(self.user).data
        return data
