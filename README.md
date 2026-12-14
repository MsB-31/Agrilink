# 🌱 AgriLink

Plateforme web de mise en relation entre **agriculteurs**, **acheteurs** et **transporteurs** au Cameroun, avec **paiement sécurisé par séquestre** (simulé dans la version 1). Projet porté par **La Strategy** (Douala), réalisé par une équipe de trois étudiants.

| Rôle | Peut | Ne peut pas |
|---|---|---|
| Agriculteur | Publier ses produits (avec photos), gérer ses commandes | Acheter |
| Acheteur | Parcourir, commander, payer, confirmer la réception | Publier des produits |
| Transporteur | Publier ses véhicules (avec photos), livrer | Publier des produits |
| Administrateur | Valider les comptes, modérer, arbitrer les litiges | |

**Séquestre :** l'argent payé par l'acheteur reste sur la plateforme jusqu'à la confirmation de livraison (ou 72 h sans litige).

## Structure du dépôt

```text
Agrilink/
├── frontend/                 # React + TypeScript + Tailwind CSS + Vite
│   ├── public/images/        # photos de démonstration (WebP légers)
│   └── src/
│       ├── assets/
│       ├── components/       # Layout, Ui, ProductCard, ImageUploader, RequireRole, illustrations
│       ├── pages/            # Home, Catalog, ProductDetail, Auth, Dashboard, Transport, Checkout,
│       │                     # Tracking, Messages, Admin, Publish, Misc
│       ├── hooks/            # useAuth, useCart, useAsync, useProductFilters
│       ├── services/         # api (JWT), endpoints, format, images
│       ├── types/            # modèles TypeScript de l'API
│       └── App.tsx           # routes et protection par rôle
├── backend/                  # Django + Django REST Framework (voir backend/README.md)
│   ├── config/  apps/  core/  tests/
├── docs/
│   ├── architecture/         # diagrammes UML
│   ├── api/                  # ENDPOINTS.md et openapi.yaml
│   ├── database/             # modèle de données
│   ├── maquettes/            # écrans Figma exportés (WebP)
│   └── cahier-des-charges/
├── e2e/                      # test de bout en bout (navigateur)
├── .gitignore
└── README.md
```

## Démarrage rapide

```bash
# 1) Back-end  →  http://localhost:8000  (API interactive : /api/docs/)
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && cp .env.example .env
python manage.py migrate && python manage.py seed_demo && python manage.py runserver

# 2) Front-end (autre terminal)  →  http://localhost:5173
cd frontend && cp .env.example .env.local && npm install && npm run dev
```

Comptes de démonstration (mot de passe `Agrilink123!`) : `marie@agrilink.test` et `paul@agrilink.test` (agriculteurs), `alain@agrilink.test` et `fatou@agrilink.test` (acheteurs), `jean@agrilink.test` et `ibrahim@agrilink.test` (transporteurs), `admin@agrilink.test` (administrateur).

Pour tester un **paiement refusé**, utilisez un numéro Mobile Money se terminant par `0000`.

## Stack

| Couche | Technologies |
|---|---|
| Front-end | React 18, TypeScript, Tailwind CSS, Vite, React Router, Lucide |
| Back-end | Python, Django 5, Django REST Framework, JWT, drf-spectacular |
| Données | PostgreSQL (SQLite en développement) |
| Qualité | Git/GitHub (branches + Pull Requests), 38 tests Django, test de bout en bout |

## Tests

```bash
cd backend && python manage.py test tests          # 38 tests : rôles, catalogue, photos, séquestre, litiges, messagerie
cd frontend && npm run build                       # vérification TypeScript + build de production
python e2e/smoke_test.py                           # parcours complet dans un vrai navigateur (voir en-tête du fichier)
```

## Écoconception

Pas de vidéo ni d'animation décorative, pagination du catalogue (8 par page), photos réduites et converties en **WebP** (côté navigateur avant l'envoi, puis côté serveur), illustrations SVG de repli, chargement différé des images. Front-end : ~80 Ko de JavaScript compressé.

## État d'avancement

- ✅ Cahier des charges et conception (UML, base de données, API)
- ✅ Maquettes Figma (18 écrans, ordinateur et mobile)
- ✅ Back-end : API complète, séquestre simulé, 38 tests
- ✅ Front-end structuré, connecté à l'API, formulaires de publication avec photos
- ✅ Test de bout en bout : 20 vérifications (achat, séquestre, livraison, messagerie, photos, droits)
- ⏳ Mise en production (PostgreSQL, stockage persistant des photos, paiement réel)
- ⏳ Tests unitaires du front-end (Vitest) et intégration continue GitHub Actions

## Workflow Git

| Branche | Rôle |
|---|---|
| `main` | Code stable et relu |
| `feature/*` | Nouvelles fonctionnalités |
| `fix/*` | Corrections |

```bash
git checkout main && git pull origin main
git checkout -b feature/nom-de-la-tache
git add . && git commit -m "Add: description courte"
git push -u origin feature/nom-de-la-tache      # puis ouvrir une Pull Request vers main
```

Aucun push direct sur `main` : toute contribution passe par une Pull Request relue.

## Sécurité

Ne jamais versionner de secrets (`.env` est ignoré). Le paiement est simulé : aucune donnée bancaire réelle n'est traitée. Les droits par rôle sont contrôlés **côté serveur** ; le front-end ne fait que masquer les actions. Les jetons JWT sont conservés dans le navigateur (`localStorage`) pour ce MVP : en production, prévoir des cookies HttpOnly.

## Licence

Aucune licence open source définie. Tous droits réservés aux auteurs du projet.
