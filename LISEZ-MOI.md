# Mes actions suivies (SwiftUI + CandleKit)

Projet iPhone en SwiftUI, avec le style Liquid Glass d'iOS 26, les graphiques de CandleKit et des widgets.
Les données sont fictives. Le code n'a pas été compilé : il a été écrit sans Xcode.

## Ce qu'il contient

- **App** : bandeau d'actions qui défile en haut (verre), liste d'actions avec leur courbe, bouton « + » pour modifier la liste, bouton « Fond » (couleur ou photo).
- **Graphique en grand** : un appui sur une ligne ouvre le graphique avec une animation de zoom, en paysage. Zoom avec deux doigts, appui long pour le réticule, moyennes mobiles.
- **Widgets** : écran d'accueil (petit et moyen) et écran verrouillé (rectangulaire, rond, ligne). On choisit l'action en maintenant le doigt sur le widget, puis Modifier le widget.
- **Pile intelligente** : ajoute 3 widgets avec 3 actions différentes, puis glisse-les l'un sur l'autre pour créer une pile. Tu swipes ensuite d'une action à l'autre.

## Installation (sur un Mac)

1. Installe **Xcode 26** depuis l'App Store.
2. Dans le Terminal : `brew install xcodegen`
3. Ouvre `project.yml` et change :
   - `bundleIdPrefix` et les deux `PRODUCT_BUNDLE_IDENTIFIER` (remplace `com.exemple` par ce que tu veux, en gardant le même début partout),
   - `DEVELOPMENT_TEAM` : ton Team ID (Xcode, Réglages, Comptes). Un compte Apple gratuit suffit pour ton propre iPhone.
4. Dans le dossier du projet : `xcodegen generate`
5. Ouvre `MesActions.xcodeproj`, branche ton iPhone, choisis-le en haut, puis Run.

Si Xcode affiche des erreurs, copie-les à Claude pour qu'il les corrige.

---

## Version web (dossier `docs/`)

L'application utilisable sur iPhone sans Mac est dans `docs/` (publiée par GitHub Pages). Page : https://justrouxxx.github.io/Claude-trading/

- Aucune dépendance installée au build : un seul composant tiers, **TradingView Lightweight Charts 5.4.0** (Apache-2.0), copié dans `docs/vendor/` (sha256 du fichier : `c46c8cf0ece6dbb2c827220ac3c4f530b839766b3f87ec604c6e4a4587f48cbd`).
- Aucune connexion réseau, aucun suivi, aucune collecte : la politique CSP de `index.html` limite tout à `'self'`.
- Toutes les données de marché sont **fictives** (simulateur local). Le portefeuille et les réglages restent dans le `localStorage` de ton téléphone.
- L'ancienne maquette est conservée dans la branche `v1-maquette`.
