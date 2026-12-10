# T3 Code Page Bridge

Extension navigateur (Manifest V3, Chromium) qui envoie la page courante à [T3 Code](https://github.com/pingdotgg/t3code) en un clic, avec un prompt adapté au type de page :

| Page | Badge | Prompt par défaut |
|---|---|---|
| Page web quelconque | `TLDR` (bleu) | Résumé du contenu de la page |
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

`chrome://extensions` → mode développeur → **Charger l'extension non empaquetée** → dossier `extension/`.
Au premier envoi, le navigateur demande l'autorisation d'ouvrir T3 Code.

## Options

- **Prompts** des trois modes ; `{url}` est remplacé par l'URL de la page (8 000 caractères max, limite de T3 Code).
- **Dépôt**, **provider**, **modèle** : facultatifs, transmis tels quels à T3 Code.

## Limites

- Un bouton d'extension Chromium ne peut afficher qu'une icône : le libellé passe par le badge (4 caractères max), d'où `REV` au lieu de « Review ». Le libellé complet est dans l'infobulle.
- Seule l'URL est envoyée (pas le contenu de la page).

## Tests

```bash
npm test
```
