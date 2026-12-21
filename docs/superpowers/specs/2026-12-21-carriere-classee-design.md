# Carrière classée — design

Date : 21 décembre 2026 · Statut : à valider (révisé : horloge continue)

Se construit sur la refonte de l'interface
(`2026-12-21-refonte-interface-design.md`) ; maquettes :
https://claude.ai/artifact/GmbGLqFHQfSEczzMXcwNqr (bilan annuel, classement).

## 1. Intention

Rails de France calcule tout (coûts, temps de parcours, demande, recettes,
CO₂) mais reste un bac à sable : l'argent est illimité, une voie tracée est en
service à l'instant, il n'y a rien à gagner. On en fait un **jeu** : le joueur
part de peu, **agrandit son réseau** année après année et cherche à être **le
plus rentable possible**. Il joue avec son **profil glsc.fr** (le même que
sur +4, STELLAR, CASINO…) et se compare aux autres dans un **classement**.

But : que des joueurs viennent, recommencent pour battre leur score, et
reviennent chaque mois.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**

- Un mode **Carrière classée** : parties de 30 années de jeu, mêmes
  conditions de départ pour tous, rejouables à volonté.
- Le temps et l'argent comptent : chantiers qui durent, trésorerie, emprunt,
  montée en charge des lignes, faillite possible.
- Un score unique et lisible : la **valeur créée**.
- Classement du mois et de tous les temps, meilleur score par profil.
- Score calculé par le serveur : impossible à falsifier depuis le navigateur.

**Non-objectifs (pour ce lot)**

- Scénarios à objectifs et étoiles (plus tard, sur la même mécanique).
- Trains animés, multijoueur, réseau persistant.
- Affichage du classement sur games.glsc.fr : le jeu écrit le fichier de
  résultats commun, mais la modification de la sonde du dépôt `portfolio` est
  une PR séparée.
- Concurrence de l'avion ou du réseau ferré existant, demande induite.

**Anti-objectifs (échec même si « ça marche »)**

- Un classement que l'on peut truquer en modifiant le navigateur.
- Une partie où aucune stratégie raisonnable n'est rentable, ou où « tout
  construire d'un coup » gagne.
- Casser le Mode libre actuel ou les sauvegardes locales existantes.
- Rendre le Mode libre dépendant du service de profils.

## 3. Ce que vit le joueur

**Accueil.** « Bientôt disponible » disparaît. Deux entrées :
**Mode libre** (le bac à sable actuel, sans compte, inchangé) et
**Carrière classée**.

**Sans profil glsc.fr**, la carrière affiche : « La carrière classée se joue
avec ton profil glsc.fr », un lien vers `games.glsc.fr/profil`, et propose le
Mode libre.

**Nouvelle partie.** Tout le monde part du même point : 1ᵉʳ janvier 2030,
**2 Md€** de capital, aucune voie (le réseau réel reste visible en fantôme),
30 années de jeu (2030 à 2059). Une seule partie en cours par profil ; en
recommencer une abandonne la précédente (non classée).

**Le temps tourne.** Une horloge de jeu avance en continu (pause, ×1, ×4,
×16 ; à ×1 un jour de jeu dure une seconde). Le bandeau de l'écran de jeu
(refonte) ajoute à ses tuiles la **trésorerie**, la **dette** et la **valeur
créée**. Le joueur dessine d'abord un **plan** (pointillés bleus, coût et
durée affichés dans l'onglet Construire), puis « Lancer les travaux » (C).
Sur la carte, un tronçon est **en plan**, **en travaux** (pointillés avec
l'année de mise en service) ou **en service** (trait plein). Les trains
roulent sur ce qui est en service.

**Tout se joue au 1ᵉʳ du mois.** Les travaux lancés, les lignes ouvertes ou
modifiées et les changements de prix prennent effet au 1ᵉʳ du mois suivant
(l'interface l'indique : « ouverture le 1ᵉʳ avril »). Annuler et rétablir
ne remontent pas avant ce qui a déjà été envoyé au serveur.

**31 décembre** : le jeu se met en pause et affiche le **bilan de l'année**
(maquette 3), validé par le serveur : compte de l'année, mises en service,
objectifs atteints, records, rang provisoire. « Continuer » relance
l'horloge.

**Fin de partie** après 2059, ou à la faillite : bilan final, valeur créée,
rang du mois et de tous les temps, image et lien à partager.

**Page Classement** (`/classement`) : onglets « Ce mois-ci » et « Tous les
temps » ; une ligne par profil (son meilleur score), pseudo, valeur créée,
longueur du réseau, voyageurs par jour ; sa propre ligne mise en évidence.

## 4. Règles économiques

Toutes les valeurs numériques vivent dans **un seul fichier de constantes**
du paquet de jeu, commentées, pour pouvoir les régler.

**Chantiers.** Tout ce qui est lancé (tronçons, gares, bifurcations) passe
**en travaux** au 1ᵉʳ du mois suivant. Durée : 1 an,
plus 1 an par tranche de 1 Md€ de coût, au plus 6 ans (à caler). Le coût
est payé en mensualités égales pendant les travaux. Le coût est **complet**,
ouvrages d'art compris (profil en long calculé par le serveur) : c'est
nécessaire pour qu'un tunnel sous les Alpes ne soit pas gratuit, alors que
le tableau de bord actuel les exclut.

**Modifier l'existant.** Relever la vitesse, ajouter une voie, électrifier
un tronçon en service : travaux de mise à niveau, coût = différence entre
les deux états ; le tronçon reste en service à son ancien niveau pendant les
travaux. Changer le tracé d'un tronçon = le démolir et en construire un
nouveau. Démolir ne rapporte rien.

**Engagement.** On ne peut pas lancer des travaux dont la première annuité
(plus les rames à acheter) dépasse la trésorerie plus la capacité
d'emprunt restante ; le bandeau le dit avant l'envoi.

**Lignes.** Créées et modifiées librement, effet au 1ᵉʳ du mois suivant. Une ligne ne circule que si tout
son itinéraire est en service. Les rames sont achetées (prix du catalogue) à
l'ouverture ou quand la cadence augmente ; les rames en trop sont revendues
à leur valeur comptable.

**Prix du billet** (onglet Finances) : prise en charge + prix au
kilomètre, réglables, avec leur courbe ; ils entrent dans le coût
généralisé du modèle de demande (plus cher : plus de recette par voyageur,
moins de voyageurs) et remplacent les recettes fixes par famille de matériel.

**Demande.** Le modèle actuel (rabattement, gravitaire, logit, affectation)
avec deux ajouts : **montée en charge** de chaque ligne (50 % de sa
fréquentation l'année d'ouverture, 75 % la suivante, 100 % ensuite) et
**croissance** de la demande de 1 % par an.

**Compte du mois** (le bilan annuel en est la somme). Recettes − exploitation − entretien − intérêts =
résultat d'exploitation ; trésorerie += résultat − annuités de travaux −
achats de rames + reventes.

**Emprunt.** Plafond 4 Md€, taux 3,5 % par an, emprunt et remboursement
libres. Si la trésorerie est négative en fin de mois, le manque est emprunté
d'office. Si le plafond ne suffit pas : **faillite**, la partie s'arrête et
son score compte tel quel.

**Score : valeur créée** = trésorerie − dette + valeur comptable des actifs
− 2 Md€ de capital initial. Infrastructure amortie linéairement sur 40 ans,
rames sur 25 ans, travaux en cours comptés au montant déjà payé. Un réseau
construit tard compte donc presque à son coût ; un réseau qui ne rapporte
rien finit par peser.

**Calage (exigé par des tests).** Avec les constantes retenues :

- une stratégie de référence raisonnable (quelques lignes régionales denses,
  puis une ligne rapide financée par leurs recettes) finit avec une valeur
  créée positive ;
- « tout construire la première année » finit en faillite ;
- ne rien construire donne 0.

## 5. Approches considérées

1. **Serveur qui fait foi, au mois** *(retenue)*. Quand le joueur change
   quelque chose (et au 31 décembre), le client envoie le réseau voulu et le
   mois où il prend effet, qui ne peut pas être antérieur au dernier mois
   traité par le serveur. Le serveur calcule les mois écoulés avec l'état
   enregistré, vérifie les règles, applique les changements et enregistre.
   Comme le jeu est déterministe et sans hasard, toute suite d'envois
   respectant ces règles est une partie légitime : rien à truquer. La demande
   n'est recalculée que pour les mois où le réseau a changé. Coût : sortir
   du front le calcul des lignes et de la demande pour le partager.
2. **Le client calcule, le serveur rejoue tout à la fin.** Permet de jouer
   hors ligne, mais une incohérence n'apparaît qu'au bout de 30 ans de jeu,
   le rejeu coûte 30 calculs de demande, et la partie ne vit que dans un
   navigateur.
3. **Le client envoie son score.** Rejetée : classement falsifiable.

Pourquoi la 1 : c'est le modèle de tous les jeux de glsc.fr (le serveur fait
foi), et le moteur est déjà conçu pour être partagé entre client et serveur.

## 6. Architecture

**Nouveau paquet `packages/game`** (pur, déterministe, couverture ≥ 80 %
comme le moteur) :

- y déménagent depuis `apps/web` ce dont le serveur a besoin :
  `smoothedPath`, `analyseLine`, `demandInputs`, `FARE_PER_KM`, le calcul
  des indicateurs (`networkKpis`) ; le front les importe ensuite d'ici ;
- l'état d'une partie (année, trésorerie, dette, statut et date de mise en
  service de chaque élément, rames, historique des bilans) avec son schéma
  Zod ;
- `diffNetwork(précédent, voulu)` : nouveaux éléments, mises à niveau,
  démolitions, lignes ;
- `advanceMonths(état, jusquAuMois, changements, contexte) → { état,
  comptes }` : la règle des mois écoulés, sans entrée/sortie ; `contexte` fournit communes, coûts des
  ouvrages et profil en long ;
- `score(état)` et les constantes.

**Serveur (`apps/server`)**

- Identification par le profil glsc.fr, sur le modèle de STELLAR
  (`apps/server/src/glsc/profiles.ts` de ce dépôt-là) : cookie `glsc_sid`
  transmis à `PROFILES_URL/identify`. Toute panne = invité. Sans
  `PROFILES_URL`, la carrière est désactivée et l'accueil le dit.
- Communes lues sur disque depuis `DATA_DIR/data/current/`, altitude via le
  magasin existant ; la version des données est notée sur chaque partie.
- Migration Kysely `0002` : `careers` (id, pid, pseudo, début, fin, statut
  `en_cours|terminee|faillite|abandonnee`, année, état JSON, réseau JSON,
  score, version des données) et `career_years` (partie, année, bilan JSON).
- Routes : `GET /api/me` ; `POST /api/careers` (nouvelle partie) ;
  `GET /api/careers/current` ; `POST /api/careers/:id/changes` (réseau
  voulu, prix, mois d'effet et numéro du dernier envoi connu, 409 s'il ne
  correspond pas : deux onglets ou double clic) ;
  `GET /api/careers/:id/years/:year` (bilan) ; `POST /api/careers/:id/loan` ; `GET /api/leaderboard?period=month|all`.
- Limites : taille du corps (de l'ordre de 2 Mo), nombre d'éléments du
  réseau, débit par profil.
- Mois d'une partie = mois de sa fin, heure de Paris. À score égal, la
  partie terminée la première passe devant.
- Si les données sont régénérées pendant une partie, elle continue avec les
  données courantes ; la version est notée année par année.
- `RESULTS_FILE` (facultatif) : à chaque fin de partie, une ligne au format
  commun des jeux de glsc.fr (`v: 1`, `game: 'trains'`, `mode: 'career'`,
  joueur avec `pid`, `rank` dans le classement du mois, `won` si c'est son
  record, `score`).

**Front (`apps/web`)**

- Routes `/carriere` et `/classement` ; accueil à deux entrées.
- La carrière réutilise l'éditeur avec : surcouche de statut sur la carte,
  bandeau de l'année, historique d'annulation borné à l'année, bilan annuel,
  écran final. La prévision de l'année est calculée localement ; le chiffre
  du serveur la remplace à la réponse.
- Le Mode libre, sa sauvegarde locale et son format de fichier ne changent
  pas. Le réseau d'une carrière peut être exporté en JSON et rouvert dans le
  Mode libre.

**Déploiement.** `deploy.sh` accepte `PROFILES_URL` (défaut
`http://127.0.0.1:3301`, publié en local par le service de profils de
glsc.fr) et `RESULTS_FILE` (défaut `/var/lib/glsc-games/trains/results.jsonl`
si `/var/lib/glsc-games` existe). Documenté dans `docs/DEPLOIEMENT.md`.

## 7. Contraintes

Conventions du dépôt : une PR par fonctionnalité, Conventional Commits,
`pnpm check` vert, TypeScript strict, ESLint sans avertissement, textes
d'interface en français dans `i18n/fr.ts`, une ADR par décision dans
`docs/DECISIONS.md`, `CHANGELOG.md` tenu, version 0.5.0 à la fin. Svelte 5,
Fastify, Kysely + SQLite, MapLibre : pas de nouvelle brique sans ADR.

## 8. Laissé au constructeur

- Les valeurs exactes des constantes, tant que les tests de calage passent.
- Le rythme des envois (regroupement des changements proches).
- La mise en page du bandeau, du bilan annuel, de l'écran final et du
  classement, dans le style actuel.
- Le découpage en PR (suggestion : paquet `game` et déménagement ; règles
  d'une année ; serveur et profils ; front carrière ; classement et fin de
  partie ; déploiement et version).

## 9. Choix faits sans validation explicite

- Parties rejouables de 30 ans plutôt que réseau persistant.
- Horloge continue, changements effectifs au 1ᵉʳ du mois suivant.
- Prix du billet réglable dans ce lot.
- 2 Md€ de départ, emprunt plafonné à 4 Md€ à 3,5 %, faillite = fin.
- Score = valeur créée (actifs à leur valeur comptable).
- Profil glsc.fr obligatoire pour la carrière, Mode libre ouvert à tous.
- Une seule partie en cours par profil.
- Scénarios et affichage sur games.glsc.fr repoussés.
