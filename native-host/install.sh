#!/usr/bin/env bash
# Installe le native messaging host pour les navigateurs Chromium (macOS).
set -euo pipefail

HOST_NAME="com.t3code.page_bridge"
EXTENSION_ID="nfldalhedobpihfjmkpkiladgcnejmmd"   # fixé par la clé "key" du manifest
PROJECT_DIR="${T3_WEB_PROJECT:-$HOME/T3 Web}"
T3="$HOME/.t3/bin/t3"

SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
INSTALL_DIR="$HOME/.t3-page-bridge"
HOST_PATH="$INSTALL_DIR/t3_bridge.py"

[ -x "$T3" ] || { echo "CLI T3 introuvable ($T3). Lance T3 Code au moins une fois." >&2; exit 1; }
PYTHON="$(command -v python3)" || { echo "python3 requis." >&2; exit 1; }

# 1. Copie le host avec un shebang absolu (les navigateurs lancent le host avec un PATH minimal).
mkdir -p "$INSTALL_DIR"
{ echo "#!$PYTHON"; tail -n +2 "$SRC_DIR/t3_bridge.py"; } > "$HOST_PATH"
chmod +x "$HOST_PATH"

# 2. Déclare le host pour chaque navigateur Chromium présent.
MANIFEST=$(cat <<EOF
{
  "name": "$HOST_NAME",
  "description": "Pont entre l'extension et T3 Code",
  "path": "$HOST_PATH",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$EXTENSION_ID/"]
}
EOF
)
AS="$HOME/Library/Application Support"
for dir in \
  "Google/Chrome" "Google/Chrome Beta" "Google/Chrome Canary" "Chromium" \
  "BraveSoftware/Brave-Browser" "Microsoft Edge" "Vivaldi" "Arc/User Data"; do
  if [ -d "$AS/$dir" ]; then
    mkdir -p "$AS/$dir/NativeMessagingHosts"
    echo "$MANIFEST" > "$AS/$dir/NativeMessagingHosts/$HOST_NAME.json"
    echo "✓ $dir"
  fi
done

# 3. Crée le projet T3 Code par défaut qui recevra les threads.
if [ ! -d "$PROJECT_DIR" ]; then
  mkdir -p "$PROJECT_DIR"
  "$T3" project add "$PROJECT_DIR" --title "T3 Web" && echo "✓ Projet T3 Code ajouté : $PROJECT_DIR"
else
  echo "• Dossier projet déjà présent : $PROJECT_DIR (ajoute-le dans T3 Code si besoin : t3 project add \"$PROJECT_DIR\")"
fi

echo "Terminé. Charge le dossier extension/ via chrome://extensions → « Charger l'extension non empaquetée »."
