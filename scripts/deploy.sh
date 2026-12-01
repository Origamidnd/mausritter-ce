#!/bin/sh
# Copies the built system to a Foundry server. Foundry picks up template, style and language
# changes on reload; new or changed packs and system.json need a server restart.
# FOUNDRY_HOST (user@host) and FOUNDRY_SYSTEMS (the server's Data/systems folder) come from the
# environment or a local .env file.
set -eu

[ -f .env ] && . ./.env
: "${FOUNDRY_HOST:?Set FOUNDRY_HOST, e.g. in .env}"
: "${FOUNDRY_SYSTEMS:?Set FOUNDRY_SYSTEMS, e.g. in .env}"

rsync -az --delete --chown=1000:1000 dist/mausritter-ce/ "$FOUNDRY_HOST:$FOUNDRY_SYSTEMS/mausritter-ce/"
echo "Deployed to $FOUNDRY_HOST:$FOUNDRY_SYSTEMS/mausritter-ce/"
