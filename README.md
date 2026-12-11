# AgriLink — Frontend React

Frontend responsive basé sur les exports Figma.

## Stack
- React 18 + TypeScript
- Vite
- Tailwind CSS 3
- React Router
- Lucide React

## Lancer le projet
```bash
npm install
npm run dev
```
Puis ouvrir l’URL indiquée par Vite (généralement http://localhost:5173).

## Compiler
```bash
npm run build
npm run preview
```

## Routes incluses
- `/` : accueil
- `/catalogue` : catalogue filtrable
- `/produit/:id` : fiche produit
- `/connexion` et `/inscription/:role`
- `/agriculteur`, `/acheteur`, `/transporteur` : tableaux de bord par rôle
- `/transport` : offres de transport
- `/panier`, `/commande`, `/paiement` : parcours d’achat en trois étapes
- `/suivi/:id` : suivi et confirmation de réception
- `/messages` : messagerie
- `/administration` : administration par onglets
- `/compte`, `/publier-produit`, `/publier-vehicule`

## Principes UX appliqués
1. Une seule occurrence des indicateurs financiers par tableau de bord.
2. Les informations de paiement répétitives sont remplacées par un rappel compact.
3. Les parcours panier/livraison/paiement sont séparés en étapes explicites.
4. Les filtres catalogue sont regroupés dans un seul panneau.
5. Les pages mobile utilisent une navigation basse et des cartes empilées.
6. Les listes sont présentées en cartes compactes plutôt qu'en longs blocs de texte.
7. Les images sont représentées par des placeholders légers : aucune image lourde n'est chargée par défaut.

## Limites de cette livraison
Cette livraison constitue une base frontend navigable avec données de démonstration. Les boutons de validation, paiement, envoi de message et administration sont simulés. Il reste à connecter :
- API backend et base de données ;
- authentification réelle, rôles et autorisations ;
- stockage et chargement différé des images ;
- paiement Mobile Money réel via un prestataire agréé ;
- validation des formulaires côté serveur ;
- gestion des états de chargement, erreurs et notifications.

## Identité visuelle reprise des exports
- Vert principal : `#1F6F43`
- Vert clair : `#E8F3EC`
- Texte principal : `#153629`
- Texte secondaire : `#52665B`
- Bordure : `#CFDDD3`
- Fond : `#F7F9F6`
- Accent : `#F4A62A`
- Police : Inter
- Espacement : échelle de 8 px
- Cibles tactiles : au moins 44 px
