# Publier sur Firefox (addons.mozilla.org, non listé)

L'extension est distribuée **non listée** : Mozilla la signe, on obtient un fichier `.xpi` installable dans n'importe quel Firefox, mais elle n'apparaît pas dans la recherche d'addons.mozilla.org (AMO). La validation est automatique et prend en général quelques minutes.

## Une seule fois : clés d'API AMO

1. Se connecter (ou créer un compte) sur https://addons.mozilla.org.
2. Accepter l'accord de distribution développeur si AMO le demande.
3. Générer les identifiants sur https://addons.mozilla.org/developers/addon/api/key/ :
   - **Émetteur JWT** → `WEB_EXT_API_KEY`
   - **Secret JWT** → `WEB_EXT_API_SECRET`

Ces deux valeurs sont personnelles : ne jamais les commiter.

## À chaque version

1. Augmenter `version` dans `extension/manifest.json` (AMO refuse deux fois la même version).
2. Vérifier :
   ```bash
   npm test
   npm run lint:firefox   # 0 erreur ; l'avertissement « service_worker is not supported » est attendu
   ```
3. Signer :
   ```bash
   WEB_EXT_API_KEY=… WEB_EXT_API_SECRET=… npm run sign:firefox
   ```
   Le `.xpi` signé est téléchargé dans `dist/`.
4. Distribuer : joindre le `.xpi` à une release GitHub. Pour l'installer, ouvrir le fichier dans Firefox (ou le glisser dans une fenêtre), puis accepter les permissions.

## Bon à savoir

- **ID de l'extension** : `t3code-page-bridge@alexisbrtl.github.io` (dans `browser_specific_settings.gecko.id`). Il est rattaché au compte AMO à la première signature et ne doit plus changer, sinon Firefox la verrait comme une autre extension.
- **Code source** : le code n'est ni minifié ni empaqueté, AMO n'a donc pas besoin d'une archive de sources séparée.
- **Mises à jour** : une extension non listée ne se met pas à jour toute seule. Pour l'activer, il faudrait héberger un fichier `updates.json` (par exemple sur GitHub Pages) et l'indiquer dans `browser_specific_settings.gecko.update_url`.
- **Accès aux sites** : Firefox peut demander d'accorder l'accès aux sites dans `about:addons` → l'extension → Permissions. Sans lui, la touche dans la page ne s'affiche pas (l'icône et le raccourci fonctionnent).
- **Collecte de données** : déclarée `none` (`data_collection_permissions`). L'extension n'envoie rien à un serveur : l'URL et le texte de la page ne partent que vers l'application T3 Code locale, via le lien `t3code://`, quand l'utilisateur le demande.
