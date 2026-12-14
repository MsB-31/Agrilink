# API AgriLink : référence des endpoints

Préfixe `/api`. Format JSON. Authentification par jeton JWT : `Authorization: Bearer <access>`.
Documentation interactive : **`/api/docs/`** (Swagger) · schéma OpenAPI : **`/api/schema/`** et `docs/api/openapi.yaml`.

Droits : **P** public · **\*** utilisateur connecté · **F** agriculteur · **B** acheteur · **T** transporteur · **A** administrateur.
Listes paginées : `{count, next, previous, results}`, 8 éléments par page (`page`, `page_size` ≤ 50).

## Authentification et profil

| Méthode | Endpoint | Description | Droits |
|---|---|---|---|
| POST | `/auth/register` | Inscription : `email, password, full_name, phone, role (FARMER, BUYER, CARRIER), region, city` | P |
| POST | `/auth/login` | Connexion : `email, password` retourne `access`, `refresh`, `user` | P |
| POST | `/auth/refresh` | Renouvelle le jeton d'accès : `refresh` | P |
| GET, PATCH | `/me` | Profil de l'utilisateur connecté (le rôle n'est pas modifiable) | * |

## Catalogue

| Méthode | Endpoint | Description | Droits |
|---|---|---|---|
| GET | `/categories` | Catégories de produits | P |
| GET | `/products` | Catalogue. Filtres : `category, category_name, region, city, min_price, max_price, farmer`, `search`, `ordering` (`price`, `-created_at`), `mine=1` | P |
| GET | `/products/{id}` | Détail d'un produit (photos, agriculteur, note moyenne) | P |
| POST | `/products` | Publier un produit : `category, name, description, price, unit, stock, min_quantity, region, city` | F |
| PATCH, DELETE | `/products/{id}` | Modifier, suspendre (`status`) ou supprimer **ses** annonces | F |
| POST | `/products/{id}/images` | Ajouter une photo (multipart, champ `image`, 3 maximum, convertie en WebP) | F |
| DELETE | `/products/{id}/images/{image_id}` | Supprimer une photo | F |
| GET | `/vehicles` | Offres de transport. Filtres : `type (PICKUP, VAN, TRICYCLE, TRUCK), zone, max_price, min_capacity`, `mine=1` | P |
| GET | `/vehicles/{id}` | Détail d'un véhicule | P |
| POST | `/vehicles` | Publier un véhicule : `type, description, capacity_kg, zone, base_price, is_available` | T |
| PATCH, DELETE | `/vehicles/{id}` | Modifier ou retirer **ses** véhicules | T |
| POST, DELETE | `/vehicles/{id}/images`, `/vehicles/{id}/images/{image_id}` | Photos du véhicule (3 maximum) | T |

## Commandes et séquestre

| Méthode | Endpoint | Description | Droits |
|---|---|---|---|
| POST | `/orders` | Créer une commande : `items [{product, quantity}], vehicle (facultatif), delivery_city, delivery_address`. Produits d'un seul agriculteur, stock réservé | B |
| GET | `/orders`, `/orders/{id}` | Mes commandes (filtre `status`) | B, F, T |
| POST | `/orders/{id}/pay` | Paiement simulé : `provider (MTN_MOMO, ORANGE_MONEY), phone`. Fonds en séquestre. Un numéro se terminant par `0000` simule un refus | B |
| POST | `/orders/{id}/cancel` | Annuler une commande non payée (stock restitué) | B |
| POST | `/orders/{id}/accept` | `accept: true` accepte ; `accept: false` refuse (remboursement, stock restitué) | F |
| POST | `/orders/{id}/transport` | Prise en charge de la marchandise | T (ou F sans transporteur) |
| POST | `/orders/{id}/delivered` | Déclarer la livraison | T (ou F sans transporteur) |
| POST | `/orders/{id}/confirm` | Confirmer la réception : libère les fonds | B |
| POST | `/orders/{id}/dispute` | Signaler un problème : `reason`. Les fonds sont gelés | B |
| POST | `/orders/{id}/reviews` | Noter après validation : `target, rating (1 à 5), comment` | B |
| GET | `/wallet` | Fonds en attente (séquestre), fonds libérés, dernières transactions | * |

Validation automatique : la commande `python manage.py auto_validate_orders` (à planifier toutes les heures) valide les commandes livrées depuis plus de 72 h sans litige.

## Messagerie

| Méthode | Endpoint | Description | Droits |
|---|---|---|---|
| GET | `/conversations` | Mes conversations (dernier message, non lus) | * |
| POST | `/conversations` | Ouvrir une conversation : `{order: id}` (acheteur, agriculteur, transporteur) ou `{product: id}` (avec l'agriculteur) | * |
| GET, POST | `/conversations/{id}/messages` | Lire (marque comme lus) ou envoyer un message : `content` | participants |

## Administration

| Méthode | Endpoint | Description | Droits |
|---|---|---|---|
| GET, PATCH | `/admin/users`, `/admin/users/{id}` | Lister, valider (`is_verified`) ou suspendre (`is_active`) des comptes | A |
| GET, PATCH, DELETE | `/admin/products`, `/admin/vehicles` (+ `/{id}`) | Modérer les annonces (`status`, `is_available`) | A |
| GET | `/admin/disputes`, `/admin/disputes/{id}` | Litiges (filtre `status`) | A |
| POST | `/admin/disputes/{id}/resolve` | `decision: RELEASE` (libère les fonds) ou `REFUND` (rembourse l'acheteur) | A |
| GET | `/admin/stats` | Utilisateurs, commandes, litiges ouverts, volumes, commissions | A |

## Codes d'erreur

`400` règle métier ou données invalides (`detail` ou erreurs par champ) · `401` non authentifié · `403` rôle non autorisé · `404` ressource introuvable ou non accessible · `429` trop de tentatives de connexion.
