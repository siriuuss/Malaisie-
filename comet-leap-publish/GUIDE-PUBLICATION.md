# Comet Leap : guide pour publier sur CrazyGames

## Ce qu'il y a dans ce dossier

| Fichier | À quoi il sert |
|---|---|
| `comet-leap.zip` | **Le jeu à envoyer** à CrazyGames (contenu du dossier `comet-leap/`) |
| `covers/cover-landscape-1920x1080.png` | Couverture paysage (obligatoire) |
| `covers/cover-portrait-800x1200.png` | Couverture portrait (obligatoire) |
| `covers/cover-square-800x800.png` | Couverture carrée (obligatoire) |
| `videos/preview-landscape-1920x1080.mp4` | Vidéo d'aperçu paysage, 17 s, sans son (obligatoire) |
| `videos/preview-portrait-1080x1620.mp4` | Vidéo d'aperçu portrait, 17 s, sans son (obligatoire) |
| `tools/cover.html` | Générateur des couvertures (si tu veux les modifier) |

## Le jeu en bref

**Comet Leap** est un jeu d'arcade spatial à un seul bouton. Ta comète tourne autour d'une planète. Tu cliques au bon moment pour sauter, et tu dois atterrir sur la planète suivante avant que la tienne s'effondre. Plus tu avances, plus il y a d'astéroïdes qui te chassent et de trous noirs qui dévient ta trajectoire. Les étoiles ramassées servent à acheter 8 comètes et 2 améliorations dans la boutique.

## Les règles CrazyGames déjà respectées

- **SDK CrazyGames v3 intégré** : chargement, début et fin de partie, sauvegarde, pubs, réglage « couper le son » du site.
- **Taille** : le jeu fait moins de 100 Ko, très loin de la limite (50 Mo, ou 20 Mo pour la page d'accueil mobile). Les sons et la musique sont générés par le code, donc aucun fichier audio.
- **On joue tout de suite** : la partie démarre dès l'ouverture, sans menu à traverser.
- **PC et mobile** : souris, clavier (ESPACE, Z/W, flèche haut, Entrée) et écran tactile, en paysage comme en portrait. Les touches interdites (Échap, Ctrl+W) ne sont pas utilisées.
- **Même vitesse sur tous les écrans** : à 60, 144 ou 165 Hz, le jeu se comporte pareil.
- **Langues** : anglais (obligatoire) et français. La langue est choisie automatiquement d'après les infos du SDK.
- **Pubs conformes aux règles** :
  - Pub entre deux parties (« midgame ») seulement quand on clique sur « Rejouer », après au moins 45 secondes de jeu, et jamais juste après une pub récompensée.
  - Pubs récompensées toujours au choix du joueur, avec une icône vidéo bien visible et une autre option de même taille et de même couleur :
    - « Continuer » : proposé au plus une partie sur deux, et payable aussi avec 40 étoiles.
    - « Doubler les étoiles » à la fin d'une partie.
    - « +30 étoiles » dans la boutique.
  - Les deux derniers ont un minuteur de 2 minutes affiché à l'écran.
  - Si la pub ne charge pas, aucune récompense n'est donnée et le jeu continue normalement.
  - Le son est coupé pendant la pub et le jeu est en pause.
  - En phase de test (« Basic Launch »), les pubs sont désactivées par CrazyGames. Les boutons de pub disparaissent alors d'eux-mêmes et le jeu marche sans.
  - Avec un bloqueur de pubs, le jeu reste jouable à 100 % et un petit message explique que les récompenses par pub sont coupées.
- **Pas de bouton plein écran**, pas de lien vers l'extérieur, pas de publicité pour d'autres sites.
- **Contenu tout public**, conforme à la classification PEGI 12.
- **Pas de collecte de données personnelles**, donc pas besoin de politique de confidentialité.
- **Mobile** : pas de sélection de texte, pas de loupe au double-tap, marges pour les encoches d'écran, et le son reprend après un appel sur iPhone.

## Étapes pour publier

1. **Vérifie le nom.** Cherche « Comet Leap » sur crazygames.com et sur Google. S'il est déjà pris, choisis un autre nom. Il faut alors le changer dans `comet-leap/index.html` (balise `<title>`) et refaire les couvertures (`tools/cover.html`). Je peux le faire pour toi.
2. **Crée ton compte développeur** sur le portail développeur de CrazyGames : developer.crazygames.com.
3. **Soumets un nouveau jeu** de type **HTML5** et envoie le fichier **`comet-leap.zip`**.
4. **Remplis la fiche** :
   - **Nom** : Comet Leap
   - **Catégorie** : Arcade (ou Casual)
   - **Tags conseillés** : one button, space, arcade, casual, skill, planets
   - **Appareils** : ordinateur + mobile ; orientations paysage **et** portrait
   - **Progress Save** : choisis **« Yes, using the Data Module from the CrazyGames SDK »**. C'est important : sinon la sauvegarde ne marchera pas sur le site.
   - **Description** (en anglais, à copier-coller) :
     > Comet Leap is a one-button space arcade game. Your comet orbits a planet: tap at the perfect moment to leap and land on the next one before your planet collapses! Dodge chasing asteroids, watch out for black holes that bend your path, collect stars and unlock colorful comets and upgrades. How far across the galaxy can you go?
   - **Contrôles** (à copier-coller) :
     > Click, tap or press SPACE to leap. P to pause, M to mute.
5. **Ajoute les visuels** : les 3 couvertures du dossier `covers/` et les 2 vidéos du dossier `videos/`.
6. **Teste avec l'outil de prévisualisation** de CrazyGames (« Preview ») avant d'envoyer. Il simule le vrai site, avec des pubs de démonstration.
7. **Renseigne tes infos de paiement** dans le portail développeur.

## Comment tu gagnes de l'argent (à lire, c'est important)

- **Phase 1, Basic Launch** : CrazyGames montre ton jeu à une partie de son public pour le tester. **Pendant cette phase, les pubs sont désactivées et tu ne gagnes rien.**
- **Phase 2, Full Launch** : si les joueurs aiment le jeu (ils restent, ils reviennent), CrazyGames le passe en lancement complet. Les pubs s'activent et tu touches une part des revenus publicitaires.
- **Rien n'est garanti** : beaucoup de jeux restent en Basic Launch ou rapportent peu. Pour augmenter tes chances :
  - Regarde les statistiques dans le portail : temps de jeu, joueurs qui reviennent.
  - Mets le jeu à jour avec du contenu nouveau : nouvelles comètes, nouveaux types de planètes, événements de saison.
  - Publie d'autres petits jeux : chaque jeu est un nouveau ticket.

## Tester le jeu sur ton ordinateur

Ouvre un terminal dans le dossier `comet-leap/` puis lance :

```
python3 -m http.server 8000
```

Ensuite ouvre http://localhost:8000 dans ton navigateur. Hors de CrazyGames, le SDK n'est pas actif : les boutons de pub sont cachés et la sauvegarde se fait dans le navigateur. Tout le reste marche normalement.
