# T3 Code Page Bridge

Extension navigateur (Manifest V3, Chromium et Firefox) qui envoie la page courante à [T3 Code](https://github.com/pingdotgg/t3code) en un clic, avec un prompt adapté au type de page :

| Page | Badge | Prompt par défaut |
|---|---|---|
| Page web quelconque | `TLDR` (bleu) | Résumé de la page, avec son texte (ou la sélection) joint au prompt |
| Vidéo sur un site supporté par yt-dlp | `TLDR` (rouge) | Résumé via les sous-titres récupérés avec yt-dlp, avec timestamps |
| Pull request / merge request | `REV` (vert) | Lier la PR au thread et écrire un guide de review |

Les prompts sont modifiables dans la page d'options.

## Détection

- **PR / MR** : détectée par le chemin, quel que soit l'hôte (cloud ou auto-hébergé) : GitHub et GitHub Enterprise (`/owner/repo/pull/N`), GitLab (`/group/…/project/-/merge_requests/N`), Gitea / Forgejo / Codeberg (`/owner/repo/pulls/N`), Bitbucket.
- **Vidéo** : liste des sites les plus courants supportés par yt-dlp (YouTube, Vimeo, Dailymotion, Twitch, TikTok, Instagram Reels, Facebook, Rumble, Odysee, Bilibili, Niconico, TED, Arte, france.tv, VK, Streamable, Loom, Kick, SoundCloud, Apple Podcasts). Voir `extension/classify.js`.

## Fonctionnement

L'extension ouvre le lien profond de T3 Code :

```
t3code://new?prompt=<prompt encodé>[&repo=owner/repo][&provider=…&model=…]
```

Aucun composant local à installer ; T3 Code doit être installé (il enregistre le protocole `t3code://`).

## Installation

Un seul dossier `extension/` pour tous les navigateurs (le manifest déclare `service_worker` pour Chromium et `scripts` pour Firefox).

**Chrome, Edge, Brave, Arc, Vivaldi** : `chrome://extensions` → mode développeur → **Charger l'extension non empaquetée** → dossier `extension/`.

**Firefox (140+)** :
- pour essayer : `about:debugging#/runtime/this-firefox` → **Charger un module complémentaire temporaire** → `extension/manifest.json` (retiré au redémarrage de Firefox), ou `npm run start:firefox` ;
- pour une installation durable, l'extension doit être signée par Mozilla (`npx web-ext sign`, compte addons.mozilla.org requis, possible en distribution non listée).

Pense à épingler le bouton dans la barre d'outils (menu des extensions).
Au premier envoi, le navigateur demande l'autorisation d'ouvrir T3 Code.

`npm run build` produit un zip dans `dist/`.

## Options

- **Prompts** des trois modes ; `{url}` est remplacé par l'URL de la page, `{content}` par son contenu (sinon il est ajouté à la fin).
- **Envoyer le contenu de la page** (activé par défaut, TLDR de page uniquement) : le texte sélectionné s'il y en a, sinon le texte principal (`<article>`, `<main>` ou `<body>`, sans navigation ni pied de page).
- **Dépôt**, **provider**, **modèle** : facultatifs, transmis tels quels à T3 Code.

## Limites

- Un bouton d'extension (Chromium comme Firefox) ne peut afficher qu'une icône : le libellé passe par le badge (4 caractères max), d'où `REV` au lieu de « Review ». Le libellé complet est dans l'infobulle.
- Le prompt complet est limité à 8 000 caractères par T3 Code : au-delà, le contenu est tronqué (l'agent a toujours l'URL pour lire la suite).
- Le contenu ne peut pas être lu sur les pages protégées du navigateur (Chrome Web Store, addons.mozilla.org…) : seule l'URL est alors envoyée.

## Tests

```bash
npm test
```
