# Fond d'écran vidéo pour Brave

Extension qui remplace la page **Nouvel onglet** de Brave par un fond d'écran vidéo,
avec horloge et barre de recherche.

## Installation (2 minutes)

1. Télécharge `brave-video-wallpaper.zip` et décompresse-le dans un dossier que tu ne supprimeras pas
   (par exemple `Documents/Extensions`). Brave lit l'extension depuis ce dossier : s'il disparaît, l'extension aussi.
2. Dans Brave, ouvre `brave://extensions`.
3. Active le **Mode développeur** (interrupteur en haut à droite).
4. Clique sur **Charger l'extension non empaquetée** et choisis le dossier `brave-video-wallpaper`.
5. Ouvre un nouvel onglet. Si Brave demande s'il faut garder la page modifiée par l'extension, choisis **Conserver**.

Ça marche aussi dans Chrome, Edge, Opera et Vivaldi (même procédure, via leur page d'extensions).

## Mettre à jour

Remplace les fichiers du dossier par la nouvelle version, puis clique sur ↻ dans `brave://extensions`.
Tes vidéos et tes réglages sont conservés.

## Utilisation

- **Ajouter une vidéo** : glisse un fichier vidéo (MP4, WebM…) directement sur la page,
  ou clique sur ⚙ en bas à droite → *Ajouter des fichiers vidéo*.
  Tu peux aussi coller un lien direct vers une vidéo (`https://…/video.mp4`).
- Les fichiers sont copiés dans le stockage de l'extension : pas besoin de garder l'original.
- **Modes de lecture** : une vidéo en boucle, une vidéo au hasard à chaque onglet, ou une playlist qui s'enchaîne.
- **Réglages** : vitesse, son, assombrissement, flou, cadrage, horloge, barre de recherche et moteur (Brave Search, Google, DuckDuckGo, Bing, Ecosia).
- La vidéo se met en pause quand l'onglet n'est pas affiché, pour économiser la batterie.

## Vie privée

- **Aucune collecte de données** : pas de statistiques, pas de traqueur, pas de serveur. Tout reste sur ton ordinateur.
- Permissions demandées : uniquement `storage` et `unlimitedStorage`, pour garder tes réglages et tes vidéos en local.
  L'extension n'a **aucun accès** à ton historique, à tes onglets, à tes cookies ou aux sites que tu visites.
- Une politique de sécurité (CSP) dans `manifest.json` **bloque toute connexion sortante** de la page.
  Seule exception : les vidéos dont tu colles toi-même un lien, qui sont chargées depuis ce lien.
- La barre de recherche t'envoie simplement sur le moteur choisi, comme si tu tapais dans la barre d'adresse.

## Conseils

- Préfère des vidéos en **1080p, sans son, de quelques Mo à ~100 Mo** : elles démarrent plus vite.
- Les liens YouTube ne fonctionnent pas (ce ne sont pas des fichiers vidéo). Télécharge la vidéo ou utilise un lien direct `.mp4`/`.webm`.
- Brave peut bloquer le son en lecture automatique : la vidéo démarre alors en muet.
