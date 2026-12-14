from django.core.management.base import BaseCommand

from apps.orders.services import auto_validate_due_orders


class Command(BaseCommand):
    help = "Valide automatiquement les commandes livrées depuis plus de AUTO_VALIDATE_HOURS sans litige (à planifier : cron, toutes les heures)."

    def handle(self, *args, **options):
        count = auto_validate_due_orders()
        self.stdout.write(self.style.SUCCESS(f"{count} commande(s) validée(s) automatiquement."))
