# AgriLink : Back-end (Django REST)

API de la plateforme de mise en relation agriculteurs, acheteurs et transporteurs, avec **séquestre simulé**.

**Stack :** Python 3.12, Django 5.2, Django REST Framework, JWT (SimpleJWT), django-filter, drf-spectacular (OpenAPI), Pillow, PostgreSQL (SQLite en développement).

## Démarrage

```bash
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows : .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                    # puis adapter si besoin
python manage.py migrate
python manage.py seed_demo                              # comptes, produits et véhicules de démonstration
python manage.py runserver                              # http://localhost:8000
```

- Documentation interactive : <http://localhost:8000/api/docs/>
- Administration Django : <http://localhost:8000/admin/> (compte `admin@agrilink.test`)
- Comptes de démonstration (mot de passe `Agrilink123!`) : `marie@agrilink.test` et `paul@agrilink.test` (agriculteurs), `alain@agrilink.test` et `fatou@agrilink.test` (acheteurs), `jean@agrilink.test` et `ibrahim@agrilink.test` (transporteurs).

## Correspondance avec la structure du dépôt

La structure demandée (`controllers`, `routes`, `models`, `services`, `middlewares`, `config`, `utils`) est adaptée aux conventions Django :

| Structure demandée | Équivalent Django |
|---|---|
| `config/` | `config/` (réglages, URL racine, WSGI/ASGI) |
| `models/` | `apps/*/models.py` |
| `controllers/` | `apps/*/views.py` (ViewSets) |
| `routes/` | `apps/*/urls.py` |
| `services/` | `apps/*/services.py` (règles métier : commandes, séquestre, litiges) |
| `middlewares/` | `core/permissions.py` (droits par rôle) + middlewares Django (CORS, sécurité) |
| `utils/` | `core/` (pagination, images, notifications, exceptions) |
| `tests/` | `tests/` |
| `package.json` | `requirements.txt` |
| `.env.example` | `.env.example` |

## Applications

| Application | Rôle |
|---|---|
| `accounts` | Utilisateur (connexion par e-mail, 4 rôles), inscription, connexion JWT, profil |
| `catalog` | Catégories, produits, véhicules, photos (WebP léger, 3 maximum) |
| `orders` | Commandes, machine à états, avis, validation automatique à 72 h |
| `payments` | Séquestre : journal des transactions, fournisseur de paiement simulé, portefeuille |
| `messaging` | Conversations rattachées à une commande ou à un produit |
| `disputes` | Litiges et arbitrage |
| `administration` | Validation des comptes, modération, litiges, statistiques |

## Règles métier principales

- **Un compte = un rôle.** Seul l'agriculteur publie des produits, seul le transporteur publie des véhicules, seul l'acheteur commande (contrôlé côté serveur).
- **Séquestre :** le paiement est bloqué ; l'agriculteur reçoit (produits − commission) et le transporteur reçoit le transport **uniquement** après la confirmation de l'acheteur, ou automatiquement 72 h après la livraison sans litige.
- **Litige :** les fonds sont gelés jusqu'à la décision de l'administrateur (libération ou remboursement).
- **Paiement simulé :** `SimulatedProvider` accepte tout paiement, sauf un numéro se terminant par `0000` (échec de démonstration). Pour brancher une vraie passerelle, créer une classe héritant de `PaymentProvider` et pointer `PAYMENT_PROVIDER_CLASS` vers elle, sans toucher au reste du code.

## Tests et qualité

```bash
python manage.py test tests            # 38 tests : rôles, catalogue, photos, parcours de commande, séquestre, litiges, messagerie
python manage.py check --deploy        # contrôle de configuration avant mise en production
```

## Tâche planifiée

```bash
python manage.py auto_validate_orders  # à lancer toutes les heures (cron ou tâche planifiée de l'hébergeur)
```

## Variables d'environnement

Voir `.env.example`. Principales : `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` (adresse du front-end), `POSTGRES_*`, `COMMISSION_RATE`, `AUTO_VALIDATE_HOURS`, `REQUIRE_ACCOUNT_VERIFICATION`.

## Déploiement (Render ou Railway)

1. Créer une base PostgreSQL et renseigner `POSTGRES_*`, avec `DJANGO_DEBUG=false` et une vraie `DJANGO_SECRET_KEY`.
2. Commande de build : `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`.
3. Commande de démarrage : `gunicorn config.wsgi`.
4. Ajouter la tâche planifiée `auto_validate_orders` (toutes les heures).
5. **Photos :** le disque de ces hébergeurs est temporaire. Pour la production, prévoir un disque persistant ou un stockage objet (S3 compatible).
