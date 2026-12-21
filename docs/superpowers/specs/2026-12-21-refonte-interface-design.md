# Refonte de l'interface — design

Date : 21 décembre 2026 · Statut : à valider

Maquettes validées : https://claude.ai/artifact/GmbGLqFHQfSEczzMXcwNqr
(page privée : accueil, écran de jeu à onglets, bilan annuel, classement).

## 1. Intention

L'interface actuelle ressemble à un outil d'ingénieur posé sur une carte :
quatre panneaux éparpillés aux quatre coins, une demande invisible (cachée dans
un tableau de bord derrière la touche B), aucun mouvement, une page d'accueil
« dossier administratif ». Le moteur est riche, l'expérience est pauvre.

La refonte en fait **un jeu** : la carte au centre, vivante (bulles de
demande, trains qui roulent), un bandeau qui donne l'état du réseau d'un coup
d'œil, un seul panneau à onglets qui rend accessibles toutes les options, et
des objectifs qui guident. Référence d'ergonomie : trainsworld
(anita.garden/trainsworld), dont on reprend la profondeur d'options et la
lisibilité, **pas l'apparence**.

Ce lot s'applique au **Mode libre** (le jeu actuel). La carrière classée
(`2026-12-21-carriere-classee-design.md`) se construit ensuite sur cette
interface.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**

- Une identité propre : l'univers des grandes gares (tableau des départs,
  chiffres en police à chasse fixe, couleurs de lignes franches, carte crème,
  emblème hexagonal).
- Un écran de jeu unique : carte plein écran + bandeau + panneau à onglets +
  objectifs + barre de calques.
- La demande visible sur la carte, les trains animés.
- Toutes les fonctions actuelles accessibles, plus les listes et fiches qui
  manquent (lignes, gares, statistiques).
- Un tutoriel en liste de tâches pour les premières minutes.

**Non-objectifs (lot carrière)**

- Trésorerie, emprunt, prix du billet réglable, chantiers qui durent, comptes,
  classement, bilan annuel. Les onglets Finances et Partie existent dès ce lot
  dans leur version Mode libre.

**Anti-objectifs**

- Copier le look ou le logo de trainsworld.
- Perdre une fonction existante en chemin (liste en §6).
- Faire chuter la fluidité de la carte (déplacement et zoom à 60 i/s sur un
  portable courant avec un réseau de 50 lignes).
- Dépendre d'un service tiers (polices, icônes, CDN).

## 3. Approches considérées

1. **Refonte dans l'app Svelte existante** *(retenue)* : nouveau système de
   design (jetons + composants), nouvel écran « coquille », puis
   déménagement des panneaux actuels dans les onglets, un par un. Le
   contrôleur de l'éditeur, la carte MapLibre, le stockage et les tests
   restent.
2. **Réécrire le front de zéro.** Rejetée : on perdrait les tests E2E et la
   logique de l'éditeur, qui fonctionnent, pour un gain nul.
3. **Adopter une bibliothèque de composants.** Rejetée : poids, identité
   générique, et elle ne fournit pas l'essentiel (carte, bandeau, onglets
   sur mesure).

## 4. Identité et système de design

- **Couleurs** (jetons dans `apps/web/src/styles/tokens.css`) : encre
  `#13213A` (bandeau, bordures), papier `#FFFDF8` (panneaux), terre
  `#F3EEE3` (terres), mer `#CFE3E8`, jaune signal `#FFC93C` (chiffres clés,
  sélection), rouge `#D7263D`, bleu `#1F5FBF`, ambre `#F0A202`, sarcelle
  `#13897F` (train), orange `#E4703A` (voiture). Contrastes AA vérifiés pour
  tout texte. Le thème sombre existant est conservé (mêmes rôles, valeurs
  sombres).
- **Typographie** : Archivo (titres, en largeur réduite), Inter (texte),
  JetBrains Mono (chiffres). Polices OFL, **auto-hébergées** en woff2,
  sous-ensemble latin.
- **Signature** : bordures franches de 2 à 3 px et ombre portée pleine
  (décalée, sans flou) sur les panneaux et boutons principaux.
- **Composants Svelte** : bouton, contrôle segmenté, puce à bascule, onglets,
  panneau, tuile de chiffre, tableau, infobulle, boîte de dialogue, toast,
  barre de progression, mini-graphique (barres et courbe, en SVG, sans
  bibliothèque).
- **Icônes** : SVG en trait, dans le dépôt.

## 5. Ce que vit le joueur

**Accueil** : gros titre, deux cartes de mode (Carrière classée, grisée
« bientôt » dans ce lot, et Mode libre), reprise de la dernière partie locale,
emblème. Le statut « Bientôt disponible » disparaît.

**Écran de jeu** (maquette 2) :

- **Bandeau** : emblème (retour accueil), date et heure du jeu, pause / ×1 /
  ×4 / ×16 (en Mode libre l'horloge sert à animer les trains), barre « part du
  train / voiture » de tout le réseau, puis tuiles : coût du réseau, solde
  annuel, voyageurs par jour, CO₂ évité.
- **Panneau à onglets** (gauche, repliable) :
  - *Construire* : outils Voie (1), Gare (2), Bifurcation (3), Ligne (L),
    Sélection (S), Démolir (D) ; réglages de la voie (vitesse, voies,
    électrification, signalisation, écartement) ; inspecteur de l'élément
    sélectionné avec son coût et un bouton « Profil en long ».
  - *Lignes* : liste (indice coloré, nom, cadence, voyageurs, résultat),
    « Nouvelle ligne », fiche d'une ligne (schéma des arrêts, cadence,
    amplitude, matériel avec accès au catalogue, temps de parcours, horaire,
    rames, remplissage, recettes et coûts).
  - *Gares* : liste triable (montées, lignes), fiche d'une gare (bassin,
    population rabattue, temps d'accès, lignes, montées).
  - *Finances* : compte annuel du réseau (recettes, exploitation, entretien,
    solde), investissement détaillé par poste.
  - *Statistiques* : voyageurs par jour, voyageurs-km, CO₂ évité, matrice
    des temps, principales relations avec leur part du train, carte de
    chaleur des montées (calque).
  - *Partie* : nom, sauvegarde automatique, import et export JSON et
    GeoJSON, nouvelle partie.
- **Objectifs** (droite, repliable) : le tutoriel en liste de tâches
  (tracer 5 km de voie, poser deux gares, créer une ligne, régler sa
  cadence, atteindre 1 000 voyageurs par jour, ouvrir les statistiques), avec
  progression ; masquable pour de bon.
- **Carte** : terres et mer aux couleurs du jeu, **bulles de demande** (une
  par commune, taille = habitants, couleur = part du train), lignes colorées
  avec liseré, gares en cercles, **trains animés** selon l'horaire de chaque
  ligne, réseau réel en fantôme, profil en long en tiroir bas.
- **Barre de calques** (bas) : puces Demande, Réseau réel, Relief, Communes,
  Zones protégées, Montées en gare, Limites ; légende des bulles.
- **Raccourcis** : ceux d'aujourd'hui conservés ; « ? » affiche l'aide des
  raccourcis.

**Petits écrans** : complet dès 1280 px ; de 768 à 1279 px, le panneau et les
objectifs passent en volets superposés ; sous 768 px, consultation (carte,
bandeau réduit, panneau en tiroir bas) sans outils de tracé.

## 6. Fonctions existantes à conserver (liste de contrôle)

Calques et réseau fantôme ; relief et courbes ; tracé, courbes et
aimantation ; profil en long, ligne rouge et ouvrages proposés ; gares,
bifurcations, raccordements ; lignes, arrêts, cadence, amplitude ; matériel
roulant et compatibilités (page catalogue) ; marches types et horaires ;
demande, tableau de bord, matrice, carte de chaleur ; annuler / rétablir
illimités ; sauvegarde locale, import et export JSON, export GeoJSON ; thème
clair et sombre ; attributions des données.

## 7. Ajouts au moteur

- **Part du train par commune** : `computeDemand` renvoie aussi, pour chaque
  zone (commune), sa part du train (moyenne pondérée par le marché de ses
  relations ; 0 hors de portée d'une gare). Calculée dans le worker existant,
  testée comme le reste du moteur.
- **Position des trains** : fonction pure `trainsAt(services, minuteDuJour)`
  qui donne, pour chaque ligne, les trains en circulation et leur position le
  long de l'itinéraire, à partir de l'horaire et de la cadence déjà calculés.

## 8. Architecture front

- Coquille `GameScreen` : bandeau, panneau à onglets, objectifs, barre de
  calques, autour de `MapView` existant.
- Les composants actuels (`Inspector`, `LinesPanel`, `Toolbar`,
  `ProfileDrawer`, `GamePanel`, `Dashboard`, `RollingStockPage`) sont
  réorganisés dans les onglets ; leur logique (store, contrôleur, services)
  ne change pas.
- Bulles : couche MapLibre `circle` alimentée par les communes et la part
  calculée (style dépendant des données, rendu GPU).
- Trains : source GeoJSON mise à jour à cadence limitée (environ 10 fois par
  seconde, et pas du tout en pause ou hors de l'écran) ; animation coupée
  si « réduire les animations » est activé.
- Horloge du jeu : un store Svelte (date, vitesse, pause), sans effet sur les
  calculs en Mode libre.

## 9. Contraintes

Conventions du dépôt (PR par fonctionnalité, Conventional Commits, `pnpm
check` vert, TypeScript strict, ESLint sans avertissement, textes dans
`i18n/fr.ts`, ADR dans `docs/DECISIONS.md`, `CHANGELOG.md`). Tests E2E
Playwright mis à jour, plus des contrôles d'accessibilité (axe) sur l'accueil
et l'écran de jeu. Version 0.5.0 à la fin du lot.

## 10. Laissé au constructeur

- Le découpage en PR (suggestion : jetons, polices et composants ; accueil ;
  coquille et bandeau ; onglets Construire et Partie ; Lignes et Gares ;
  Finances et Statistiques ; bulles de demande ; trains animés ; objectifs et
  tutoriel ; petits écrans et accessibilité ; version).
- Les valeurs exactes du thème sombre, les détails de mise en page fidèles
  aux maquettes.

## 11. Choix faits sans validation explicite

- Le thème sombre est conservé.
- La carte Carrière apparaît « bientôt » sur l'accueil pendant ce lot.
- Sous 768 px, consultation seulement.
- Le prix du billet réglable est rangé dans le lot carrière (il change
  l'économie du jeu).
