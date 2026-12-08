# Depth Driller : guide pour publier sur CrazyGames

## Ce qu'il y a dans ce dossier

| Fichier | À quoi il sert |
|---|---|
| `depth-driller.zip` | **Le jeu à envoyer** à CrazyGames (contenu du dossier `depth-driller/`) |
| `covers/cover-landscape-1920x1080.png` | Couverture paysage (obligatoire) |
| `covers/cover-portrait-800x1200.png` | Couverture portrait (obligatoire) |
| `covers/cover-square-800x800.png` | Couverture carrée (obligatoire) |
| `videos/preview-landscape-1920x1080.mp4` | Vidéo d'aperçu paysage, environ 18 s, sans son (obligatoire) |
| `videos/preview-portrait-1080x1620.mp4` | Vidéo d'aperçu portrait, environ 18 s, sans son (obligatoire) |
| `tools/cover.html` | Générateur des couvertures (si tu veux les modifier) |

## Le jeu en bref

**Depth Driller** est un jeu d'amélioration (« upgrade game »). Tu pilotes une foreuse qui creuse vers le centre de la Terre.

1. **Tu creuses.** La foreuse descend toute seule. Tu la diriges à gauche et à droite pour ramasser les gemmes et les bidons d'essence. Tu évites les rochers rouges, trop durs pour ta foreuse, et les poches de lave.
2. **La partie s'arrête** quand tu n'as plus d'essence ou que ta coque est cassée.
3. **Tu améliores ta foreuse au garage** avec les pièces gagnées. Il y a 8 améliorations : réservoir, moteur, coque, puissance de forage, valeur des gemmes, aimant, maniabilité et refroidissement.
4. **Tu repars** et tu vas un peu plus loin à chaque fois.

**Le but : atteindre le noyau, à 5 000 m.** Il faut traverser 6 couches : terre, argile, granite, basalte, magma et noyau. Chaque couche demande une puissance de forage plus élevée.

### Pourquoi on a envie d'y revenir

- **Améliorer, c'est facile** : les premières améliorations coûtent 8 à 25 pièces. On en achète une ou deux après presque chaque partie, et on sent tout de suite la différence.
- **Le but est dur à atteindre** :
  - Les prix augmentent à chaque niveau.
  - La puissance de forage coûte cher : 40, puis 400, 2 500, 12 000, 45 000 et 150 000 pièces.
  - Le refroidissement, indispensable contre la lave, ne se débloque qu'à 1 800 m.
  - D'après mes simulations, il faut une cinquantaine de parties bien jouées pour atteindre le noyau.
- **Cadeau quotidien** :
  - Chaque jour, le joueur reçoit des pièces.
  - Le montant augmente avec son record et avec sa série de jours consécutifs, jusqu’à ×3 au 7e jour.
  - Un compte à rebours dans le garage indique quand le prochain cadeau sera prêt.
  - C'est ce qui fait revenir les joueurs « de jour en jour ».
- **Progression visible** :
  - Une jauge sur le côté montre la profondeur, ton record et le noyau.
  - Chaque nouvelle couche atteinte déclenche une petite fête.
  - Atteindre le noyau déclenche une grande fête, avec le « happytime » du SDK.

## Les règles CrazyGames déjà respectées

- **SDK CrazyGames v3 intégré** : chargement, début et fin de partie, sauvegarde, pubs, réglage « couper le son » du site, moment de joie (« happytime »).
- **Taille** : le jeu fait environ 110 Ko, très loin de la limite (50 Mo, ou 20 Mo pour la page d'accueil mobile). Les sons et la musique sont générés par le code, donc aucun fichier audio.
- **On joue tout de suite** : à la première visite, la partie démarre dès l'ouverture, avec une petite aide à l'écran. Les fois suivantes, le joueur arrive dans le garage pour dépenser ses pièces, et un seul clic sur « FORER ! » relance une partie.
- **PC et mobile** :
  - Contrôles : souris (la foreuse suit le curseur), clavier (flèches, A/D, Q/D) et écran tactile (glisser le doigt).
  - Le jeu marche en paysage comme en portrait.
  - Les touches interdites (Échap, Ctrl+W) ne sont pas utilisées.
- **Même vitesse sur tous les écrans** : à 60, 144 ou 165 Hz, le jeu se comporte pareil.
- **Langues** : anglais (obligatoire) et français. La langue est choisie automatiquement d'après les infos du SDK.
- **Pubs conformes aux règles** :
  - **Pub entre deux parties (« midgame »)** :
    - Seulement quand on clique sur « FORER ! » pour relancer.
    - Seulement après au moins 60 secondes de jeu.
    - Jamais juste après une pub récompensée.
  - **Pubs récompensées** : toujours au choix du joueur, avec une icône vidéo bien visible, et l'autre option a la même taille et la même couleur. Il y en a trois :
    - « Faire le plein » quand l'essence est vide. On peut aussi payer en pièces, et c'est proposé au plus une partie sur deux.
    - « Doubler les pièces » à la fin d'une partie, avec un minuteur de 2 minutes affiché.
    - « Doubler le cadeau du jour ».
  - **Si la pub ne charge pas**, aucune récompense n'est donnée et le jeu continue normalement.
  - **Pendant la pub**, le son est coupé et le jeu est en pause.
  - **En phase de test (« Basic Launch »)**, les pubs sont désactivées par CrazyGames. Les boutons de pub disparaissent alors d'eux-mêmes et le jeu marche sans.
  - **Avec un bloqueur de pubs**, le jeu reste jouable à 100 % et un petit message explique que les récompenses par pub sont coupées.
- **Pas de bouton plein écran**, pas de lien vers l'extérieur, pas de publicité pour d'autres sites.
- **Contenu tout public**, sans violence, adapté à tous les âges.
- **Pas de collecte de données personnelles**, donc pas besoin de politique de confidentialité.
- **Mobile** : pas de sélection de texte, pas de loupe au double-tap, et marges pour les encoches d'écran.

## Étapes pour publier

1. **Vérifie le nom.** Cherche « Depth Driller » sur crazygames.com et sur Google. S'il est déjà pris, choisis un autre nom. Il faut alors le changer dans `depth-driller/index.html` (balise `<title>`) et refaire les couvertures (`tools/cover.html`). Je peux le faire pour toi.
2. **Connecte-toi** au portail développeur de CrazyGames (developer.crazygames.com), avec le même compte que pour Comet Leap.
3. **Soumets un nouveau jeu** de type **HTML5** et envoie le fichier **`depth-driller.zip`**.
4. **Remplis la fiche** :
   - **Nom** : Depth Driller
   - **Catégorie** : Casual (ou Arcade)
   - **Tags conseillés** : upgrade, mining, drill, casual, progression, digging
   - **Appareils** : ordinateur + mobile ; orientations paysage **et** portrait
   - **Progress Save** : choisis **« Yes, using the Data Module from the CrazyGames SDK »**. C'est très important pour ce jeu : toute la progression est dans la sauvegarde.
   - **Description** (en anglais, à copier-coller) :
     > Dig all the way to the Earth's core! Steer your drill through 6 underground layers, collect gems and fuel cans, and avoid rocks that are too hard for your drill. Every run earns coins: upgrade your fuel tank, engine, hull, drill power, gem magnet and more in the garage, then dig deeper. Claim a daily gift and keep your streak going. Upgrading is easy, but can you reach the core at 5000 m?
   - **Contrôles** (à copier-coller) :
     > Move the mouse, drag your finger or use the arrow keys / A-D to steer the drill. P to pause, M to mute.
5. **Ajoute les visuels** : les 3 couvertures du dossier `covers/` et les 2 vidéos du dossier `videos/`.
6. **Teste avec l'outil de prévisualisation** de CrazyGames (« Preview ») avant d'envoyer. Il simule le vrai site, avec des pubs de démonstration.

## Comment tu gagnes de l'argent

C'est le même système que pour Comet Leap :

- **Basic Launch** : c'est une phase de test, sans pubs et sans revenus.
- **Full Launch** : si les joueurs restent et reviennent, les pubs s'activent et tu touches une part des revenus.
- **Rien n'est garanti.**

Ce type de jeu (amélioration + cadeau quotidien) est fait pour que les joueurs reviennent. C'est justement ce que CrazyGames regarde pour décider du Full Launch.

## Tester le jeu sur ton ordinateur

Ouvre un terminal dans le dossier `depth-driller/` puis lance :

```
python3 -m http.server 8000
```

Ensuite ouvre http://localhost:8000 dans ton navigateur. Hors de CrazyGames, le SDK n'est pas actif : les boutons de pub sont cachés et la sauvegarde se fait dans le navigateur.
