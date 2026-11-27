# Sauvegardes : ce qui est garanti, ce qui ne l'est pas, et que faire

Phase corrective B (après la phase corrective A, `src/game/save.js`). Aucune règle de jeu n'a changé : combats, voyages, artisanat et équilibrage sont inchangés.

## En bref
Ta progression existe à **trois niveaux**, du plus automatique au plus sûr :

| Niveau | Ce que c'est | Qui le fait | Survit à… |
|---|---|---|---|
| 1. Sur l'appareil | `localStorage` : partie en cours, copie de sécurité, 2 parties mises de côté (phase A) | le jeu, tout seul | un redémarrage, une panne d'écriture (rien n'est écrasé). **Pas** à un effacement du stockage par iOS ou par l'appli, ni à un changement de lien / de navigateur |
| 2. Texte ou fichier d'export | `MORVANE-SAVE-1:…` : toute la partie en texte, à garder dans Notes, un message, Fichiers | **toi** (bouton 💾, fiche Héros ou écran de départ) | tout, y compris la perte de l'appareil : c'est le filet de sécurité qui ne dépend de rien |
| 3. Copie en ligne (bêta) | la même sauvegarde dans l'espace privé de l'artefact (capacité `db` des artefacts publiés) | le jeu, **si tu l'actives** (test inclus) | un effacement du stockage local, un autre appareil. Dépend de Claude (voir limites) |

**À faire une fois** : 💾 Exporter → Copier le texte → le coller dans Notes. Refais-le après une grosse avancée. C'est la seule protection que rien ne peut défaire.

## Ce que le code garantit (vérifié par `tests/save.test.js` et `tests/save-io.test.js`)
- Une écriture est toujours validée avant, relue après ; un échec est visible (bandeau rouge) et **ne remplace jamais** une sauvegarde valide par une partie vide.
- L'export marche **même si le stockage est en panne** : il vient de la mémoire du jeu, pas du stockage.
- L'import **vérifie sans rien modifier** (en-tête, taille, crc32, JSON, version, structure), refuse une sauvegarde d'une version plus récente du jeu, et accepte une sauvegarde aux valeurs abîmées en les réparant. Remplacer la partie en cours demande **deux touchers** (« Touche encore ») ; la partie remplacée est d'abord **mise à l'abri** (copie relue, bouton « Partie précédente » de l'écran de départ). Si la mise à l'abri ou l'écriture échoue, **rien n'est remplacé** et la raison s'affiche.
- La copie en ligne est **désactivée par défaut**, activée par un test d'écriture / relecture, envoyée au plus toutes les 30 s et seulement si la partie a changé. Elle relit l'existant avant d'écrire, relit ce qu'elle écrit, met de côté (`morvane_prev`) la copie d'une **autre** partie avant de la remplacer, se **met en pause** si une copie plus avancée de la même partie existe (autre appareil, ancienne copie rechargée) et **ne charge jamais rien toute seule** : reprendre est toujours un choix.
- Un défaut de la copie en ligne ne peut pas faire échouer la sauvegarde sur l'appareil (états séparés, appel isolé).
- Les 4 anciennes sauvegardes de `tests/fixtures` se chargent, s'exportent et se réimportent à l'identique. Le format reste la version 3 ; seul un champ **ajouté** (`sid`, identifiant de partie).

- **Étape I1 (SAVE_VER 3 inchangé)** : `P.res` (réserve de ressources) et `P.mt[id].sp` / `.st` sont des champs facultatifs, validés entrée par entrée au chargement (`resNorm`, `metNorm`) ; les ressources d'une ancienne partie encore dans le sac ou le butin en attente passent dans la réserve sans perte (`resSplit`). Vérifié par `tests/foundations.test.js`. Limite : une page antérieure à I1 ignorerait `P.res`.
- **Étape I2 (SAVE_VER 3 inchangé)** : aucun champ nouveau. Le Cultivateur n'utilise que `P.mt.cult.xp`, la réserve `P.res`, le sac (outils = lignes sans identifiant, consommables empilés), `P.tips.metier_cult` et `QS` (déblocage). Une sauvegarde I1 se charge sans perte (le métier reste verrouillé jusqu'à la quête) : `tests/fixtures/etape-I1/guerrier-cuir-niv4.json`, produite par le code I1 d'origine.
- **Étape I3 (SAVE_VER 3 inchangé)** : aucun champ nouveau. Le choix de spécialisation est le champ facultatif déjà prévu `P.mt.cult.sp` (`'gardien'` ou `'veilleur'`), validé au chargement par `metNorm` : un identifiant inconnu ou abîmé (ancien « herboriste » / « moissonneur », nombre, texte vide) est écarté sans perte de l'XP. La propriété `cor` des ressources est dans les données du jeu, jamais dans la sauvegarde (la réserve `P.res` ne stocke que des quantités). Une partie d'avant I3 se charge sans voie et la propose dès le niveau 15 ; le choix se sauvegarde automatiquement (`hud()`) et se restaure à l'identique (`tests/specialisations.test.js` [4] et [10], dont les sauvegardes réelles de `tests/fixtures/`).
- **Étape I3.1 (SAVE_VER 3 inchangé)** : aucun champ nouveau. La séance de récolte automatique n'est jamais sauvegardée ; chaque récolte est écrite aussitôt (`saveGame` après chaque récolte), donc une fermeture brutale ne perd que les récoltes pas encore faites. Aucune récolte hors ligne, aucun rattrapage à la reprise.
- **Étape I3.2 (SAVE_VER 3 inchangé)** : aucun changement. Le placement des récoltes (`RCASES`) est dans les données du jeu, pas dans la sauvegarde ; les anciennes sauvegardes s'ouvrent comme avant.

## Ce que le code ne peut PAS garantir (limites réelles)
1. **Un redémarrage complet de l'appli Claude sur iPhone** : aucun test automatique ne peut le reproduire (ni jsdom, ni Chromium). Seul l'essai manuel ci-dessous le dit.
2. **Le stockage local d'un artefact est propre à cet artefact** (et à ce navigateur / cette appli). Publier la même version sous **un nouveau lien** repart d'un stockage vide : ta partie « disparaît » alors qu'elle est toujours dans l'ancien lien. Voir « Règle d'or ».
3. **La copie en ligne n'est documentée par Anthropic que pour Claude web et bureau** (page d'aide « What are artifacts and how do I use them? ») ; la compatibilité avec l'appli iPhone n'est pas garantie. Le contrat de la capacité `db` (version 0.2.92 lue le 30/10/2026) la décrit comme un stockage par artefact, privé à chaque joueur (`data/users/<id>/`), 256 Kio par document, effacé si l'artefact est supprimé ; elle exige un compte connecté. Le bouton **Activer (test inclus)** vérifie sur ton appareil et affiche la raison en clair s'il échoue.
4. **La copie en ligne n'est pas un serveur de jeu** : le propriétaire de l'artefact peut lire ou modifier les lignes. Parfait pour sauvegarder ta partie, **inadapté** à un vrai multijoueur (échanges, anti-triche).
5. **Le crc32 de l'export détecte une copie abîmée, pas une triche** : le jeu est local, tu peux déjà modifier ta sauvegarde.
6. **Le bouton « Copier »** dépend du presse-papiers autorisé par l'appli : sinon le texte est sélectionné et tu le copies à la main (appui long). **« Enregistrer en fichier »** utilise la capacité `downloads` (feuille de partage de l'appli iOS d'après le contrat) : non vérifiable ici.

## Règle d'or pour ne pas perdre ta partie quand le jeu est mis à jour
- **Mets toujours à jour le MÊME artefact (même lien).** Demande « mets à jour mon artefact existant avec dist/morvane.html », jamais « publie-moi un nouvel artefact ».
- **Ne supprime pas et ne dépublie pas** l'artefact du jeu : cela supprime aussi sa copie en ligne.
- Ouvre le jeu **toujours par le même chemin** (même lien, ou toujours la même icône d'écran d'accueil).
- Avant une mise à jour importante : **exporte** (💾).

## Récupérer sa partie
| Situation | Marche à suivre |
|---|---|
| Bandeau rouge « Sauvegarde impossible » | Touche-le → « 📤 Exporter ma partie » → copie le texte. Ne force rien : ta dernière sauvegarde valide n'est pas touchée |
| Écran de départ sans « Continuer » alors que tu avais une partie | Ne lance **pas** de nouvelle partie. Regarde « Partie précédente » / « Copie de sécurité ». Puis 💾 → colle ton export → Vérifier → confirmer. Si la copie en ligne était activée : « ☁️ Reprendre la sauvegarde en ligne » (ou « Chercher une sauvegarde en ligne ») |
| Nouvel appareil | 💾 → coller l'export (ou choisir le fichier) → Vérifier → confirmer |
| « Copie en ligne en pause » | Une copie en ligne plus récente existe. 💾 → « Reprendre la copie en ligne » ou « Garder cette partie » (l'autre est mise de côté) |

## Essais manuels sur iPhone (non automatisables)
1. Ouvre le jeu par **le lien mis à jour** : « Continuer » indique ton niveau et la date 💾 (ta partie est conservée).
2. Héros → « 💾 Exporter / importer » → **Copier le texte** → colle dans Notes : le texte commence par `MORVANE-SAVE-1:`. Note si le message dit « ✅ Texte copié » ou « Copie automatique impossible ».
3. Même fenêtre → **Enregistrer en fichier** (s'il apparaît) : une feuille de partage doit s'ouvrir ; enregistre dans Fichiers.
4. **Import à blanc** : colle ton propre export → Vérifier → doit dire « même version » ou « version plus ancienne » ; ne confirme que si tu veux tester : « Partie précédente » doit alors exister à l'écran de départ.
5. **Fermeture complète** : balaie l'appli Claude dans le sélecteur d'apps, attends 1 à 2 min, rouvre le jeu : « Continuer » doit proposer la bonne partie.
6. **Copie en ligne** : 💾 → « Activer (test inclus) ». Si « ✅ » : joue 1 min, rouvre 💾 : « à jour (hh:mm) ». Si « ❌ » : recopie le message tel quel, il dit pourquoi (vue sans capacités, compte, quota…).
7. **Reprise sur un autre appareil** (si 6 est ✅) : ouvre **le même lien** dans Claude sur ordinateur : l'écran de départ doit proposer « ☁️ Chercher une sauvegarde en ligne » puis « Reprendre ». C'est la vraie preuve que la copie sert quand le stockage local est vide.
8. `python3 tests/save-check.py` (vrai Chromium) reste à lancer sur une machine qui a Playwright et Chromium.

## Préparer le futur multijoueur (sans le développer)
**Déjà en place (cette phase)**
- Une seule porte d'entrée et de sortie de l'état du joueur : `svPack()` (état → texte) et `svParse()` / `normSave()` (texte → état, avec valeurs par défaut). L'export, l'import, la copie en ligne et le stockage local passent tous par là : un futur serveur remplacera ces appels, pas le jeu.
- Format versionné (`ver`), champs additifs, identifiant de partie `sid` (même `sid` = même partie ; ne remplace pas un compte).
- Stockage derrière des fonctions (`sGet` / `sPut` en local, `cldGet` / `cldSet` en ligne) ; logique (`save-io.js`, `save-cloud.js`) séparée de l'interface (`ui/save-ui.js`) ; format d'échange (`sx*`) indépendant du jeu et du navigateur.
- Un seul système par donnée : un seul objet `P`, un seul inventaire `inv`, un seul état de métiers (`P.mt`) ; aucun doublon créé.

**À faire plus tard (pas fait, volontairement)**
1. Un serveur ne doit **pas** croire l'état envoyé par le client : il faudra des **commandes** (« fabriquer », « ramasser », « acheter ») validées côté serveur, que l'interface appelle seulement. Aujourd'hui `craftRun`, `give`, `gain`… modifient `P` / `inv` directement : c'est normal en solo, à encadrer avant les échanges.
2. Hasard (butin, combat) et heure (`Date.now()` des voyages) devront venir du serveur.
3. Séparer le **personnage** (`P`, `inv`, équipement, métiers : appartient au serveur) de la **session** (carte vue, voyage en cours).
4. Comptes et identité : `sid` n'est pas un compte. Les échanges entre joueurs exigent des transactions atomiques côté serveur : impossibles avec des sauvegardes locales ou la capacité `db`.
5. Garder `ver` / `normSave` comme contrat : un serveur appliquera les mêmes valeurs par défaut (code partageable avec Node, aucune dépendance au navigateur hors `localStorage`).

## Fichiers
| Fichier | Rôle |
|---|---|
| `src/game/save.js` | cœur : `svPack`, `svParse`, `svRead`, `normSave`, `saveGame`, `loadGame`, `backupSave`, écran de départ |
| `src/game/save-io.js` | export / import en texte : codec `sx*`, `sxCheck` (sans effet), `sxApply` (remplacement sûr) |
| `src/game/save-cloud.js` | copie en ligne optionnelle (`cld*`), boutons de l'écran de départ (`csCloud`) |
| `src/ui/save-ui.js` | fenêtre 💾 (`#sio`), « Touche encore » (`csArm`, `sioArm`) |
| `tests/save-io.test.js` | 144 vérifications (jsdom, simulation de l'API `db`) |
