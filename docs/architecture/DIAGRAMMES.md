# AgriLink — Diagrammes de conception pour le back-end

Ces diagrammes sont écrits en **Mermaid** : GitHub les affiche automatiquement. Stack back-end prévue : **Django + Django REST Framework + PostgreSQL**.

**Règles métier retenues**

- Un compte = un rôle (`FARMER`, `BUYER`, `CARRIER`) ; l'administrateur est un compte interne (`ADMIN`).
- Une commande porte sur les produits **d'un seul agriculteur** et peut inclure **un transporteur**.
- Les fonds payés sont **bloqués en séquestre** ; ils sont libérés à la validation de l'acheteur, ou automatiquement **72 h** après la livraison sans litige.
- La commission de la plateforme est prélevée à la libération des fonds.
- Le paiement est **simulé** derrière une interface remplaçable par une vraie passerelle.

## 1. Cas d'utilisation

```mermaid
flowchart LR
  F([Agriculteur])
  B([Acheteur])
  T([Transporteur])
  A([Administrateur])

  subgraph PLATEFORME[Plateforme AgriLink]
    direction TB
    U1(S'inscrire et se connecter)
    U2(Consulter le catalogue)
    U3(Publier un produit)
    U4(Publier un véhicule)
    U5(Commander et payer en séquestre)
    U6(Choisir un transporteur)
    U7(Accepter une commande)
    U8(Accepter une demande de transport)
    U9(Mettre à jour le statut de livraison)
    U10(Confirmer la réception)
    U11(Signaler un problème)
    U12(Échanger par messagerie)
    U13(Noter les intervenants)
    U14(Valider les comptes et modérer)
    U15(Arbitrer un litige)
  end

  F --- U1 & U2 & U3 & U7 & U12
  B --- U1 & U2 & U5 & U6 & U10 & U11 & U12 & U13
  T --- U1 & U4 & U8 & U9 & U12
  A --- U14 & U15
```

## 2. Architecture

```mermaid
flowchart LR
  subgraph Client
    N[Navigateur : React + TypeScript + Tailwind]
  end
  subgraph Serveur
    API[Django REST Framework]
    PAY[PaymentService simulé]
    JOB[Tâches planifiées : validation auto 72 h]
    ADM[Django Admin]
  end
  DB[(PostgreSQL)]
  FS[(Stockage des images)]
  MAIL[E-mails et SMS]

  N -- HTTPS / JSON + JWT --> API
  API --> DB
  API --> FS
  API --> PAY
  PAY --> DB
  JOB --> DB
  API --> MAIL
  ADM --> DB
```

## 3. Diagramme de classes (domaine)

```mermaid
classDiagram
  class User {
    +int id
    +string email
    +string phone
    +string fullName
    +Role role
    +string region
    +string city
    +bool isVerified
  }
  class Product {
    +int id
    +string name
    +string description
    +decimal price
    +string unit
    +int stock
    +int minQuantity
    +ProductStatus status
  }
  class Category {
    +int id
    +string name
  }
  class Vehicle {
    +int id
    +VehicleType type
    +int capacityKg
    +string zone
    +decimal basePrice
    +bool isAvailable
  }
  class Order {
    +int id
    +string reference
    +OrderStatus status
    +decimal productsTotal
    +decimal transportTotal
    +decimal commission
    +datetime deliveredAt
    +datetime validatedAt
  }
  class OrderItem {
    +int quantity
    +decimal unitPrice
  }
  class EscrowTransaction {
    +int id
    +TxType type
    +decimal amount
    +TxStatus status
    +string provider
  }
  class Conversation {
    +int id
  }
  class Message {
    +int id
    +string content
    +datetime sentAt
    +bool isRead
  }
  class Review {
    +int rating
    +string comment
  }
  class Dispute {
    +int id
    +string reason
    +DisputeStatus status
    +string decision
  }
  class Role {
    <<enumeration>>
    FARMER
    BUYER
    CARRIER
    ADMIN
  }
  class OrderStatus {
    <<enumeration>>
    CREATED
    PAID_ESCROW
    ACCEPTED
    IN_TRANSIT
    DELIVERED
    VALIDATED
    DISPUTED
    CANCELLED
  }

  User "1" --> "*" Product : publie (agriculteur)
  User "1" --> "*" Vehicle : publie (transporteur)
  Category "1" --> "*" Product
  User "1" --> "*" Order : achète (acheteur)
  Order "1" *-- "*" OrderItem
  Product "1" --> "*" OrderItem
  Order "*" --> "0..1" Vehicle : transporté par
  Order "1" --> "*" EscrowTransaction
  Order "1" --> "0..1" Dispute
  Order "1" --> "*" Review
  Order "1" --> "0..1" Conversation
  Conversation "1" *-- "*" Message
  User "*" --> "*" Conversation : participe
  User --> Role
  Order --> OrderStatus
```

## 4. Modèle de données (base PostgreSQL)

```mermaid
erDiagram
  USER ||--o{ PRODUCT : publie
  USER ||--o{ VEHICLE : publie
  USER ||--o{ ORDER : "achète"
  USER ||--o{ ORDER : "vend"
  USER ||--o{ MESSAGE : envoie
  CATEGORY ||--o{ PRODUCT : classe
  ORDER ||--|{ ORDER_ITEM : contient
  PRODUCT ||--o{ ORDER_ITEM : "est commandé"
  VEHICLE ||--o{ ORDER : "transporte"
  ORDER ||--o{ ESCROW_TRANSACTION : "génère"
  ORDER ||--o| DISPUTE : "peut avoir"
  ORDER ||--o{ REVIEW : "reçoit"
  ORDER ||--o| CONVERSATION : "a"
  CONVERSATION ||--o{ MESSAGE : contient
  CONVERSATION }o--o{ USER : "réunit"

  USER {
    bigint id PK
    string email UK
    string phone UK
    string password_hash
    string full_name
    string role "FARMER, BUYER, CARRIER, ADMIN"
    string region
    string city
    string main_crop "agriculteur"
    string coverage_zone "transporteur"
    boolean is_verified
    datetime created_at
  }
  CATEGORY {
    bigint id PK
    string name UK
  }
  PRODUCT {
    bigint id PK
    bigint farmer_id FK
    bigint category_id FK
    string name
    text description
    decimal price
    string unit
    int stock
    int min_quantity
    string region
    string city
    string status "ACTIVE, PAUSED, SOLD_OUT"
    string image_url
    datetime created_at
  }
  VEHICLE {
    bigint id PK
    bigint carrier_id FK
    string type "PICKUP, VAN, TRICYCLE, TRUCK"
    int capacity_kg
    string zone
    decimal base_price
    boolean is_available
  }
  ORDER {
    bigint id PK
    string reference UK "AG-1042"
    bigint buyer_id FK
    bigint farmer_id FK
    bigint vehicle_id FK "nullable"
    string status
    decimal products_total
    decimal transport_total
    decimal commission
    string delivery_city
    string delivery_address
    datetime delivered_at
    datetime validated_at
    datetime created_at
  }
  ORDER_ITEM {
    bigint id PK
    bigint order_id FK
    bigint product_id FK
    int quantity
    decimal unit_price
  }
  ESCROW_TRANSACTION {
    bigint id PK
    bigint order_id FK
    string type "PAYMENT, RELEASE_FARMER, RELEASE_CARRIER, REFUND, COMMISSION"
    decimal amount
    string status "PENDING, DONE, FAILED"
    string provider "SIMULATED, MTN_MOMO, ORANGE_MONEY"
    datetime created_at
  }
  CONVERSATION {
    bigint id PK
    bigint order_id FK "nullable"
    bigint product_id FK "nullable"
  }
  MESSAGE {
    bigint id PK
    bigint conversation_id FK
    bigint sender_id FK
    text content
    boolean is_read
    datetime sent_at
  }
  REVIEW {
    bigint id PK
    bigint order_id FK
    bigint author_id FK
    bigint target_id FK
    int rating
    text comment
  }
  DISPUTE {
    bigint id PK
    bigint order_id FK
    string reason
    string status "OPEN, RESOLVED"
    string decision "RELEASE, REFUND"
    bigint resolved_by FK
    datetime opened_at
  }
```

## 5. Cycle de vie d'une commande

```mermaid
stateDiagram-v2
  [*] --> CREATED : l'acheteur valide son panier
  CREATED --> PAID_ESCROW : paiement simulé réussi
  CREATED --> CANCELLED : abandon
  PAID_ESCROW --> ACCEPTED : l'agriculteur accepte
  PAID_ESCROW --> CANCELLED : refus, fonds remboursés
  ACCEPTED --> IN_TRANSIT : le transporteur prend en charge
  IN_TRANSIT --> DELIVERED : le transporteur déclare la livraison
  DELIVERED --> VALIDATED : l'acheteur confirme (ou validation auto après 72 h)
  DELIVERED --> DISPUTED : l'acheteur signale un problème
  DISPUTED --> VALIDATED : l'administrateur libère les fonds
  DISPUTED --> CANCELLED : l'administrateur rembourse
  VALIDATED --> [*]
  CANCELLED --> [*]
```

## 6. Séquence : commande, séquestre et libération des fonds

```mermaid
sequenceDiagram
  autonumber
  actor B as Acheteur
  participant UI as Front-end React
  participant API as API Django
  participant PAY as PaymentService (simulé)
  participant DB as PostgreSQL
  actor F as Agriculteur
  actor T as Transporteur

  B->>UI: Valide panier, livraison et transporteur
  UI->>API: POST /orders
  API->>DB: Crée la commande (CREATED)
  B->>UI: Choisit MTN ou Orange et paie
  UI->>API: POST /orders/{id}/pay
  API->>PAY: charge(montant, opérateur)
  PAY-->>API: succès
  API->>DB: Transaction PAYMENT, statut PAID_ESCROW
  API-->>F: Notification : nouvelle commande
  F->>API: POST /orders/{id}/accept
  T->>API: POST /orders/{id}/transport (prise en charge)
  API->>DB: Statut IN_TRANSIT
  T->>API: POST /orders/{id}/delivered
  API->>DB: Statut DELIVERED
  alt L'acheteur confirme
    B->>API: POST /orders/{id}/confirm
  else Aucun retour sous 72 h
    API->>API: Tâche planifiée : validation automatique
  end
  API->>DB: RELEASE_FARMER, RELEASE_CARRIER, COMMISSION
  API->>DB: Statut VALIDATED
  API-->>F: Fonds libérés
  API-->>T: Fonds libérés
```

## 7. Séquence : litige

```mermaid
sequenceDiagram
  autonumber
  actor B as Acheteur
  participant API as API Django
  participant DB as PostgreSQL
  actor A as Administrateur

  B->>API: POST /orders/{id}/dispute (motif, photos)
  API->>DB: Statut DISPUTED, fonds gelés
  API-->>A: Nouveau litige à traiter
  A->>API: GET /admin/disputes/{id}
  A->>API: POST /admin/disputes/{id}/resolve (RELEASE ou REFUND)
  alt Décision : libérer
    API->>DB: RELEASE_FARMER, RELEASE_CARRIER, statut VALIDATED
  else Décision : rembourser
    API->>DB: REFUND vers l'acheteur, statut CANCELLED
  end
  API-->>B: Décision notifiée
```

## 8. Endpoints REST proposés

Préfixe : `/api`. Authentification par jeton JWT. Droits : `P` public, `F` agriculteur, `B` acheteur, `T` transporteur, `A` administrateur, `*` connecté.

| Méthode | Endpoint | Description | Droits |
|---|---|---|---|
| POST | `/auth/register` | Inscription avec choix du rôle | P |
| POST | `/auth/login` | Connexion, retourne les jetons | P |
| POST | `/auth/refresh` | Renouvelle le jeton | * |
| GET, PATCH | `/me` | Profil de l'utilisateur connecté | * |
| GET | `/products` | Catalogue (filtres : `category`, `region`, `max_price`, `q`, pagination) | P |
| GET | `/products/{id}` | Détail d'un produit | P |
| POST, PATCH, DELETE | `/products`, `/products/{id}` | Gérer ses annonces | F |
| GET | `/categories` | Liste des catégories | P |
| GET | `/vehicles` | Offres de transport (filtres : `type`, `zone`) | P |
| POST, PATCH, DELETE | `/vehicles`, `/vehicles/{id}` | Gérer ses véhicules | T |
| POST | `/orders` | Créer une commande | B |
| GET | `/orders`, `/orders/{id}` | Mes commandes et leur suivi | B, F, T |
| POST | `/orders/{id}/pay` | Paiement simulé, fonds en séquestre | B |
| POST | `/orders/{id}/accept` | Accepter ou refuser la commande | F |
| POST | `/orders/{id}/transport` | Prise en charge du transport | T |
| POST | `/orders/{id}/delivered` | Déclarer la livraison | T |
| POST | `/orders/{id}/confirm` | Confirmer la réception, libérer les fonds | B |
| POST | `/orders/{id}/dispute` | Signaler un problème | B |
| GET | `/wallet` | Fonds en attente et libérés | F, T |
| GET, POST | `/conversations`, `/conversations/{id}/messages` | Messagerie | * |
| POST | `/orders/{id}/reviews` | Noter après livraison | B |
| GET, PATCH | `/admin/users` | Valider, suspendre des comptes | A |
| GET, PATCH | `/admin/listings` | Modérer les annonces | A |
| GET, POST | `/admin/disputes`, `/admin/disputes/{id}/resolve` | Arbitrer les litiges | A |

## 9. Ordre de développement conseillé

1. Modèles Django, migrations, comptes et rôles (JWT, permissions par rôle).
2. Catalogue et annonces (produits, véhicules, catégories, filtres, pagination).
3. Commandes et machine à états (section 5).
4. `PaymentService` simulé et transactions de séquestre (section 6).
5. Messagerie, litiges, avis.
6. Tâche planifiée de validation automatique à 72 h (Celery ou commande de gestion planifiée).
7. Back-office Django Admin et tests des parcours critiques.
