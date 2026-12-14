# Modèle de données

Base PostgreSQL en production, SQLite en développement. Les montants sont des entiers en FCFA (`DecimalField` sans décimales). Les migrations Django sont dans `backend/apps/*/migrations/`.

```mermaid
erDiagram
  USER ||--o{ PRODUCT : publie
  USER ||--o{ VEHICLE : publie
  USER ||--o{ ORDER : "achète / vend"
  CATEGORY ||--o{ PRODUCT : classe
  PRODUCT ||--o{ PRODUCT_IMAGE : "a des photos"
  VEHICLE ||--o{ VEHICLE_IMAGE : "a des photos"
  ORDER ||--|{ ORDER_ITEM : contient
  PRODUCT ||--o{ ORDER_ITEM : "est commandé dans"
  VEHICLE ||--o{ ORDER : transporte
  ORDER ||--o{ ESCROW_TRANSACTION : génère
  USER ||--o{ ESCROW_TRANSACTION : "paie / reçoit"
  ORDER ||--o| DISPUTE : "peut avoir"
  ORDER ||--o{ REVIEW : reçoit
  ORDER ||--o{ CONVERSATION : "a"
  CONVERSATION ||--o{ MESSAGE : contient
  USER }o--o{ CONVERSATION : participe
```

## Tables

| Table (modèle) | Champs principaux |
|---|---|
| `accounts_user` (User) | `email` (unique, identifiant de connexion), `full_name`, `phone` (unique), `role` (FARMER, BUYER, CARRIER, ADMIN), `region`, `city`, `main_crop`, `coverage_zone`, `is_verified`, `is_active`, `date_joined` |
| `catalog_category` | `name` (unique) |
| `catalog_product` | `farmer`, `category`, `name`, `description`, `price`, `unit`, `stock`, `min_quantity`, `region`, `city`, `status` (ACTIVE, PAUSED, SOLD_OUT), `created_at` |
| `catalog_productimage` | `product`, `image` (WebP, 3 maximum par produit) |
| `catalog_vehicle` | `carrier`, `type` (PICKUP, VAN, TRICYCLE, TRUCK), `description`, `capacity_kg`, `zone`, `base_price`, `is_available` |
| `catalog_vehicleimage` | `vehicle`, `image` (WebP, 3 maximum par véhicule) |
| `orders_order` | `reference` (AG-xxxx), `buyer`, `farmer`, `vehicle` (facultatif), `status`, `products_total`, `transport_total`, `commission`, `delivery_city`, `delivery_address`, `created_at`, `paid_at`, `delivered_at`, `validated_at` |
| `orders_orderitem` | `order`, `product`, `quantity`, `unit_price` (prix figé à l'achat) |
| `orders_review` | `order`, `author`, `target`, `rating` (1 à 5), `comment` ; unique (commande, auteur, cible) |
| `payments_escrowtransaction` | `order`, `user` (payeur ou bénéficiaire), `type` (PAYMENT, RELEASE_FARMER, RELEASE_CARRIER, REFUND, COMMISSION), `amount`, `status` (PENDING, DONE, FAILED), `provider` (SIMULATED, MTN_MOMO, ORANGE_MONEY), `reference`, `message`, `created_at` |
| `disputes_dispute` | `order` (un seul litige par commande), `opened_by`, `reason`, `status` (OPEN, RESOLVED), `decision` (RELEASE, REFUND), `resolved_by`, `opened_at`, `resolved_at` |
| `messaging_conversation` | `order` ou `product`, `participants`, `created_at` |
| `messaging_message` | `conversation`, `sender`, `content`, `is_read`, `sent_at` |

## Règles d'intégrité

- Une commande contient les produits d'**un seul agriculteur** ; le stock est réservé à la création et restitué en cas d'annulation ou de refus.
- Le journal `payments_escrowtransaction` est **en ajout seul** : aucun mouvement n'est modifié ni supprimé (interdit aussi dans l'administration).
- À la validation : `RELEASE_FARMER` = produits − commission, `RELEASE_CARRIER` = transport, `COMMISSION` = taux (`COMMISSION_RATE`, 3 % par défaut) × produits.
- Un remboursement (`REFUND`) et une libération sont mutuellement exclusifs.
