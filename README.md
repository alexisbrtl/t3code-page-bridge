# T3 Code Page Bridge

Extension navigateur (Manifest V3) qui envoie la page courante à [T3 Code](https://github.com/pingdotgg/t3code) avec le prompt :

> Fais moi un résumé du contenu de cette page: {url}

Un clic sur l'icône (ou clic droit → « Résumer cette page avec T3 Code ») démarre un nouveau thread dans T3 Code et ramène l'app au premier plan.

## Fonctionnement

```
Extension (service worker) ──native messaging──▶ t3_bridge.py ──▶ t3 thread start <projet> -
```

Une extension ne peut pas lancer de commande locale ; elle passe donc par un *native messaging host* (`native-host/t3_bridge.py`) qui appelle la CLI `t3` installée avec T3 Code (`~/.t3/bin/t3`). L'app T3 Code doit être lancée.

## Installation (macOS, navigateurs Chromium)

```bash
./native-host/install.sh
```

Le script :
1. copie le host dans `~/.t3-page-bridge/` ;
2. le déclare pour Chrome, Chromium, Brave, Edge, Vivaldi et Arc s'ils sont installés ;
3. crée le dossier `~/T3 Web` et l'ajoute comme projet T3 Code (les threads de résumé y atterrissent). Autre dossier : `T3_WEB_PROJECT=/chemin ./native-host/install.sh`.

Puis dans le navigateur : `chrome://extensions` → mode développeur → **Charger l'extension non empaquetée** → dossier `extension/`.

L'ID de l'extension est fixe (`nfldalhedobpihfjmkpkiladgcnejmmd`) grâce à la clé `key` du manifest, ce qui permet au host de l'autoriser.

## Options

Page d'options de l'extension : chemin du projet T3 Code et modèle de prompt (`{url}` est remplacé par l'URL).

## Limites / suite

- Seule l'URL est envoyée pour l'instant (pas le contenu de la page).
- Firefox n'est pas encore pris en charge (manifest de host différent).
