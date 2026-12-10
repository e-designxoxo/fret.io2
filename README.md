# FRET.IO — V6 · Édition française
Même architecture et disposition V5. Écran d’accueil commun, slogan original en anglais conservé. Interface, messages, rapports et formats numériques localisés en français.

## Installation
Décompressez l’archive et chargez les fichiers HTML, CSS et JS à la racine du dépôt. index.html = maritime, air.html = aérien, road.html = routier. Les trois pages partagent maritime.css, maritime.js et interface.js. La navigation utilise des chemins relatifs. Les données maritimes enregistrées par V5 sont conservées sur la même origine ; les autres modes ont leur propre stockage.

- Maritime : bleu océan, minimum théorique de conteneurs.
- Aérien : bleu ciel, estimation du poids taxable avec diviseur sélectionnable.
- Routier : orange terre cuite, minimum théorique de véhicules (caractéristiques indicatives).
- Imprimer / PDF : ouvre la boîte d’impression du navigateur.
- Les unités doivent être sélectionnées explicitement ; le poids brut inclut le conditionnement.
- Aucun plan de chargement, tarif, contrôle réglementaire, validation ADR, ou limite de poids par essieu n'est certifié.

## Tests
node test.cjs maritime
node test.cjs air
node test.cjs road

Tests simulés, à compléter par essais visuels sur navigateur et mobile.
