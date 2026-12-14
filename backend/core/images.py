"""Validation et optimisation des images téléversées (écoconception : WebP léger)."""
import io

from django.conf import settings
from django.core.files.base import ContentFile
from PIL import Image, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def optimize_image(upload, max_px=900, quality=78):
    """Vérifie qu'il s'agit bien d'une image, la redimensionne et la convertit en WebP."""
    if upload.size > settings.MAX_UPLOAD_BYTES:
        raise ValidationError({"image": "Image trop lourde (5 Mo maximum)."})
    try:
        img = Image.open(upload)
        img.verify()
        upload.seek(0)
        img = Image.open(upload)
    except (UnidentifiedImageError, OSError):
        raise ValidationError({"image": "Fichier invalide : envoyez une image JPEG, PNG ou WebP."})
    if img.format not in ALLOWED_FORMATS:
        raise ValidationError({"image": "Format non pris en charge (JPEG, PNG ou WebP)."})
    img = img.convert("RGB")
    img.thumbnail((max_px, max_px))
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=6)
    return ContentFile(buf.getvalue(), name="photo.webp")
