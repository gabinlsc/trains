# Journal des modifications

Toutes les évolutions notables de ce projet sont consignées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et
le projet adhère au [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

## [0.5.0] — 2026-12-21

Refonte de l'interface : l'écran de carte devient un écran de jeu, avec la
nouvelle identité « grandes gares », sur le mode libre.

### Ajouté

- Identité « grandes gares » : jetons de couleur clairs et sombres (encre,
  papier, jaune signal), polices Archivo, Inter et JetBrains Mono
  auto-hébergées (ADR-031), composants d'interface (onglets, tuiles,
  tableaux triables, boîtes de dialogue, infobulles, notifications des
  erreurs de sauvegarde et des refus d'édition) et graphiques SVG
  accessibles.
- Écran de jeu : bandeau (indicateurs, horloge, vitesse, pause, thème),
  panneau latéral à onglets Construire, Lignes, Gares, Finances,
  Statistiques et Partie, repliable ; session de jeu partagée par l'écran
  (ADR-032).
- Outils Gare, Bifurcation et Démolir ; raccourcis 1, 2, 3, S, D et ?, avec
  une aide des raccourcis (touche ?) ; raccourcis inactifs pendant la
  saisie d'un champ ou sous une boîte de dialogue.
- Onglet Gares (tableau triable), onglet Finances (coûts, recettes, solde)
  et onglet Statistiques.
- Bulles de demande sur la carte et barre de calques à puces.
- Trains animés selon l'horaire des lignes, à 10 mises à jour par seconde au
  plus, immobiles en pause ou onglet masqué ; avec
  `prefers-reduced-motion: reduce`, sans animation, rafraîchis toutes les
  5 secondes.
- Objectifs et tutoriel d'accueil.
- Moteur : part du train par commune et position des trains à une heure
  donnée.
- Petits écrans en consultation et contrôles d'accessibilité automatiques
  (ADR-033).
- Affichage « Demande indisponible » (et non 0 ou NaN) quand les données de
  communes manquent.

### Modifié

- La page d'accueil perd son texte d'état du projet et devient une entrée
  vers le jeu ; le lien « Matériel roulant » n'est plus dans l'en-tête de la
  carte mais dans l'onglet Lignes.
- Communes masquées par défaut sur la carte ; nombre de communes du bassin
  calculé par le moteur.
- Tri numérique des tableaux.

### Supprimé

- Ancien tableau de bord (`Dashboard`), remplacé par l'onglet Statistiques.
- Panneau de calques (`LayersPanel`), remplacé par la barre de calques.
- Barre d'outils (`Toolbar`), remplacée par l'onglet Construire.
- Panneau de partie (`GamePanel`), remplacé par l'onglet Partie.
- Texte d'état de la page d'accueil ; ligne de démonstration (`demo-line`).

### Fonctions conservées (liste de contrôle du design, § 6)

- [x] Calques et réseau fantôme : barre de calques (`LayersBar`, catalogue
      `map/layers/catalog.ts`, calque `real-network`).
- [x] Relief et courbes de niveau : calques `hillshade` et `contours`.
- [x] Tracé, courbes et aimantation : onglet Construire, `editor/controller.ts`
      et `editor/snap.ts`.
- [x] Profil en long, ligne rouge et ouvrages proposés : bouton « profil » de
      l'onglet Construire, `ProfileDrawer`.
- [x] Gares, bifurcations, raccordements : outils Gare et Bifurcation de
      l'onglet Construire, inspecteur, onglet Gares.
- [x] Lignes, arrêts, cadence, amplitude : onglet Lignes (`LinesPanel`).
- [x] Matériel roulant et compatibilités : lien vers la page catalogue
      `/materiel` dans l'onglet Lignes.
- [x] Marches types et horaires : onglet Lignes et trains animés.
- [x] Demande, tableau de bord, matrice, carte de chaleur : onglet
      Statistiques (matrice des temps, case de chaleur), bulles de demande.
- [x] Annuler et rétablir illimités : boutons du panneau latéral, Ctrl+Z,
      Ctrl+Maj+Z, Ctrl+Y.
- [x] Sauvegarde locale, import et export JSON, export GeoJSON : onglet
      Partie.
- [x] Thème clair et sombre : bascule du bandeau (et de l'accueil).
- [x] Attributions des données : contrôle d'attribution de la carte et pied
      de la page d'accueil.

## [0.4.0] — 2026-11-19

Moteur et services : coûts, matériel roulant, lignes commerciales, marches
types, demande et tableau de bord.

### Ajouté

- Modèle de coûts : voie selon la vitesse et le nombre de voies,
  terrassements, tunnels et viaducs, électrification, signalisation, gares,
  bifurcations, provision pour études et aléas, entretien annuel ; coûts
  affichés dans l'inspecteur et le profil en long. Documenté dans
  `docs/MODELE-ECONOMIQUE.md`.
- Catalogue de matériel roulant (grande vitesse, intercités, régional,
  périurbain, fret ; électrique, thermique, bimode ; voie métrique) et
  compatibilité avec l'infrastructure : écartement, alimentation, vitesse
  permise selon la voie et la signalisation. Page « Matériel roulant ».
- Lignes commerciales : création en cliquant les gares desservies (outil L),
  itinéraire calculé sur le réseau, indice, couleur, matériel, cadence et
  amplitude horaire ; lignes dessinées sur la carte, gares non reliées et
  matériel incompatible signalés.
- Marches types : temps de parcours selon la voie, les courbes et les
  performances du matériel, horaire des gares, vitesse moyenne, parc de
  rames nécessaire et coût d'exploitation annuel de chaque ligne.
- Modèle de demande dans un worker : rabattement des communes sur les gares,
  marché gravitaire, partage modal face à la voiture, affectation sur les
  lignes ; fréquentation, recettes et remplissage par ligne, bassin et
  montées par gare.
- Tableau de bord (touche B) : infrastructure, exploitation, fréquentation,
  solde annuel et CO₂ évité, matrice des temps de trajet entre les
  principales gares, carte de chaleur des montées.

### Corrigé

- Déploiement : le vhost HTTPS échouait à « nginx -t » avec Nginx 1.24
  (Ubuntu 24.04), qui ne connaît pas la directive `http2 on` ; HTTP/2
  s'active désormais selon la version installée.

## [0.3.0] — 2026-11-17

Éditeur d'infrastructure : tracé, profil en long, gares et bifurcations,
sauvegarde locale.

### Ajouté

- Modèle du réseau (nœuds, tronçons, gares, ouvrages d'art) validé par Zod,
  opérations d'édition immuables (ajout, déplacement, scission, fusion,
  suppression en cascade, copier-coller) et historique d'annulation
  illimité.
- Éditeur sur la carte : tracé de voies point par point avec aperçu,
  aimantation sur le réseau et les gares réelles, courbes raccordées au
  rayon minimal de la vitesse de conception, rayons insuffisants signalés,
  sélection, déplacement des nœuds, suppression, annulation ; barre d'outils
  et raccourcis clavier.
- Moteur : rayon minimal selon la vitesse, raccordement par arcs, détection
  des angles vifs, classes de déclivité et rampe maximale.
- Profil en long du tronçon sélectionné, en tiroir bas : terrain, ligne rouge
  respectant la rampe maximale de la vitesse, tunnels et viaducs proposés
  automatiquement, rampes et longueurs d'ouvrages chiffrées.
- Bifurcations et raccordements : un tracé qui aboutit sur un tronçon le
  scinde et s'y raccorde.
- Inspecteur de la sélection : nom, gare (type, quais, terminus),
  saut-de-mouton, voies, vitesse, électrification, signalisation et
  écartement d'un tronçon ; gares dessinées selon leur importance.
- Sauvegarde automatique de la partie dans le navigateur (IndexedDB),
  restaurée à l'ouverture de la carte ; nom de la partie, nouvelle partie.
- Export et import de sauvegardes JSON versionnées, avec migrations des
  anciennes versions et refus motivé des fichiers invalides ; export du
  réseau en GeoJSON.
- API `POST /api/elevation/profile` : altitude le long d'un tracé, la grille
  restant sur le serveur.

## [0.2.0] — 2026-11-17

Phase 1 — Carte : données ouvertes, fond de carte auto-hébergé et calques.

### Ajouté

- `packages/data` : pipeline de données ouvertes versionné (`DATA_VERSION`),
  téléchargements avec reprises, cache vérifié par SHA-256, validation Zod,
  publication atomique avec manifeste et verrou.
- Communes et populations légales, départements et régions avec
  chefs-lieux (INSEE), gares de voyageurs (SNCF), lignes du réseau ferré
  national par statut (SNCF Réseau), villes frontalières.
- Limites des régions et départements (Etalab, d'après IGN Admin Express),
  cours d'eau de plus de 15 m de large (IGN BD CARTO, via le WFS de la
  Géoplateforme, pagination et raccordement des tronçons), cœurs et aires
  d'adhésion des parcs nationaux (Parcs nationaux de France).
- Grille d'altitude d'environ 245 m sur toute l'emprise, à partir des tuiles
  Terrarium ; format binaire et échantillonnage bilinéaire dans
  `packages/engine`.
- Fond de carte auto-hébergé : extraction de l'emprise France (zoom 13)
  depuis l'archive mondiale Protomaps par requêtes Range, glyphes et sprites
  auto-hébergés, rafraîchissement tous les 90 jours (commande `basemap`).
- Nginx sert les données publiées sous `/data/` (cache immuable par version)
  et le fond de carte sous `/tiles/`.
- Carte MapLibre (`/carte`) sur le fond PMTiles auto-hébergé, style sur
  mesure en thèmes clair et sombre, libellés en français, attributions
  permanentes, message explicite si le fond de carte ou WebGL manque.
- Calques activables : réseau ferré actuel (fantôme), lignes fermées ou
  neutralisées, gares voyageurs, communes de 2 000 habitants ou plus (taille
  proportionnelle), tache urbaine, cours d'eau, parcs nationaux, limites
  des départements et des régions ; panneau accessible au clavier avec
  légende, choix mémorisés, attributions de toutes les sources.
- Relief ombré et courbes de niveau (cotes en mètres), à partir de tuiles
  d'altitude produites par le pipeline ; courbes calculées dans un worker.
- Routage côté client, page 404, bascule de thème mémorisée.
- Tests de bout en bout Playwright (job CI `e2e`).
- `docs/DONNEES.md` : sources, licences, formats et choix de traitement.

### Corrigé

- Plus d'avertissement de dépréciation de Fastify au démarrage de l'API.

### Modifié

- Les réponses HTTP 400 intermittentes du WFS de la Géoplateforme sont
  retentées au lieu d'interrompre le pipeline.
- Un échec du pipeline de données ou du fond de carte n'interrompt plus le
  déploiement : la génération précédente reste en service.

## [0.1.0] — 2026-11-16

Phase 0 — Fondations : le projet est outillé, testé et déployable.

### Ajouté

- Monorepo pnpm (`apps/*`, `packages/*`), TypeScript strict, ESLint, Prettier, Vitest.
- `packages/shared` : caractéristiques de voie (nombre de voies, écartement,
  électrification, signalisation, vitesse de conception) validées par Zod.
- `packages/engine` : primitives géodésiques (distance, longueur, cap, rayon
  de courbure) avec un seuil de couverture de 80 %.
- Garde-fou `scripts/check-clean.sh` branché sur le hook `pre-push`.
- Intégration continue GitHub Actions : `lint`, `typecheck`, `test`, `build`,
  `shellcheck` et `check-clean` sur chaque PR, avec cache pnpm.
- `apps/server` : API Fastify, configuration validée par Zod, SQLite en mode
  WAL avec migrations Kysely, en-têtes de sécurité, limitation de débit,
  corps de requête bornés, logs JSON pino, et `GET /api/health` (version,
  commit, état de la base et des données).
- `deploy.sh` : déploiement en une commande, idempotent, avec releases
  atomiques, sauvegarde SQLite avant migration, unité systemd durcie, vhost
  Nginx dédié vérifié par `nginx -t`, certificat Let's Encrypt, contrôle
  ufw, healthcheck et rollback automatique ; options `--skip-ssl`,
  `--skip-data`, `--rollback`, `--status`.
- Test de bout en bout du déploiement dans Ubuntu 24.04 + systemd (job CI
  `deploy-test`) et guide `docs/DEPLOIEMENT.md`.
- `apps/web` : application Vite + Svelte 5, page « bientôt disponible »
  avec catalogue de traductions typé, thèmes clair et sombre.

### Corrigé

- Le hook `pre-commit` n'échoue plus quand aucun fichier n'est indexé.

[Non publié]: https://github.com/gabinlsc/trains/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/gabinlsc/trains/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/gabinlsc/trains/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/gabinlsc/trains/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/gabinlsc/trains/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/gabinlsc/trains/releases/tag/v0.1.0
