from django.conf import settings
from django.core.mail import send_mail


def notify(user, subject, message):
    """Notification par e-mail (console en développement). N'interrompt jamais le flux métier."""
    if user and user.email:
        try:
            send_mail(f"[AgriLink] {subject}", message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=True)
        except Exception:  # noqa: BLE001
            pass
