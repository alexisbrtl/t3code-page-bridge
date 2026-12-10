# T3 Code Page Bridge

Extension navigateur (Manifest V3) qui envoie la page courante à [T3 Code](https://github.com/pingdotgg/t3code) avec le prompt :

> Fais moi un résumé du contenu de cette page: {url}

Un clic sur l'icône (ou clic droit → « Résumer cette page avec T3 Code ») ouvre un nouveau thread dans T3 Code.

## Fonctionnement

L'extension ouvre simplement le lien profond de T3 Code :

```
t3code://new?prompt=<prompt encodé>[&repo=owner/repo][&provider=…&model=…]
```

Aucun composant local à installer. T3 Code doit être installé (il enregistre le protocole `t3code://`).

## Installation

`chrome://extensions` → mode développeur → **Charger l'extension non empaquetée** → dossier `extension/`.

Au premier envoi, le navigateur demande l'autorisation d'ouvrir T3 Code.

## Options

- **Prompt** : `{url}` est remplacé par l'URL de la page (8 000 caractères max, limite de T3 Code).
- **Dépôt**, **provider**, **modèle** : facultatifs, transmis tels quels à T3 Code.

## Limites / suite

- Seule l'URL est envoyée pour l'instant (pas le contenu de la page).
