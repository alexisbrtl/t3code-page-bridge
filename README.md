# T3 Code Page Bridge

Extension navigateur (Manifest V3, Chromium et Firefox) qui envoie la page courante à [T3 Code](https://github.com/pingdotgg/t3code) en un clic, avec un prompt adapté au type de page.

> Extension non officielle, sans lien avec l'équipe de T3 Code.

L'icône de l'extension dans la barre d'outils change selon la page ; un clic (ou le raccourci `Alt+Shift+S`, `⌥⇧S` sur macOS) ouvre un thread T3 Code :

| Page | Icône | Prompt par défaut |
|---|---|---|
| Page web quelconque | squeeze bleu | Résumé de la page, avec son texte (ou la sélection) joint au prompt |
| Vidéo sur un site supporté par yt-dlp | squeeze rouge | Résumé via les sous-titres récupérés avec yt-dlp, avec timestamps |
| Pull request / merge request | loupe verte | Lier la PR au thread et écrire un guide de review |

Après l'envoi, l'icône affiche brièvement une coche (ou une croix en cas d'échec). Le clic droit sur la page fait la même chose. Les prompts sont modifiables dans la page d'options.

## Captures

| | |
|---|---|
| ![TLDR d'une page](docs/screenshots/1-tldr.png) | ![TLDR d'une vidéo](docs/screenshots/2-video.png) |
| ![Review d'une PR](docs/screenshots/3-review.png) | ![Envoi confirmé](docs/screenshots/4-sent.png) |
| ![Options](docs/screenshots/5-options.png) | |

## La touche (optionnelle)

Désactivée par défaut, elle s'active dans les options : une touche `TLDR` / `Review` en bas à droite des pages, avec le raccourci affiché.

- Affichée dans un Shadow DOM : les styles du site ne la touchent pas et elle ne modifie pas la page.
- Masquée en plein écran et sur les pages non web.
- Suit les navigations sans rechargement (GitHub, GitLab…) : passe de `Review` à `TLDR` en quittant une PR.
- Pour la masquer sur un site : clic droit sur l'icône de l'extension → « Masquer / afficher la touche sur ce site », ou la liste des sites dans les options. - Le raccourci se change dans `chrome://extensions/shortcuts` (Chrome) ou `about:addons` → ⚙ → Gérer les raccourcis (Firefox) ; la touche affiche le raccourci actuel.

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
- pour une installation durable : téléchargez le `.xpi` signé par Mozilla depuis la [dernière release](https://github.com/alexisbrtl/t3code-page-bridge/releases/latest), puis glissez-le sur une fenêtre Firefox (ou `about:addons` → ⚙ → **Installer un module depuis un fichier…**). Autorisez ensuite l'accès à tous les sites dans les permissions de l'extension pour que l'extension puisse lire le contenu des pages.

Au premier envoi, le navigateur demande l'autorisation d'ouvrir T3 Code.

`npm run build` produit un zip dans `dist/`.

## Options

- **Prompts** des trois modes ; `{url}` est remplacé par l'URL de la page, `{content}` par son contenu (sinon il est ajouté à la fin).
- **Envoyer le contenu de la page** (activé par défaut, TLDR de page uniquement) : le texte sélectionné s'il y en a, sinon le texte principal (`<article>`, `<main>` ou `<body>`, sans navigation ni pied de page).
- **Touche dans la page** : affichée ou non, et liste des sites où la masquer.
- **Dépôt**, **provider**, **modèle** : facultatifs, transmis tels quels à T3 Code.

## Permissions

- Accès aux sites `http(s)` : au moment de l'envoi, lire le texte de la page (et afficher la touche si elle est activée). Rien n'est envoyé ailleurs qu'à T3 Code sur la machine.
- `scripting`, `contextMenus`, `storage`.

## Limites

- Firefox peut demander d'accorder l'accès aux sites séparément (`about:addons` → l'extension → Permissions) : sans lui, l'icône et le raccourci fonctionnent mais le TLDR n'envoie que l'URL, et la touche ne s'affiche pas.
- Le prompt complet est limité à 8 000 caractères par T3 Code : au-delà, le contenu est tronqué (l'agent a toujours l'URL pour lire la suite).
- Le contenu ne peut pas être lu sur les pages protégées du navigateur (Chrome Web Store, addons.mozilla.org…) : seule l'URL est alors envoyée.

## Tests

```bash
npm test
```

## Licence

[MIT](LICENSE)
