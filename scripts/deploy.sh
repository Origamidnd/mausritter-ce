#!/bin/sh
# Copies the built system to the Foundry server. Foundry picks up template, style and
# language changes on reload; new or changed packs and system.json need a server restart.
set -eu

HOST="${FOUNDRY_HOST:-}"
TARGET="${FOUNDRY_SYSTEMS:-}/mausritter-ce/"

rsync -az --delete --chown=1000:1000 dist/mausritter-ce/ "$HOST:$TARGET"
echo "Deployed to $HOST:$TARGET"
