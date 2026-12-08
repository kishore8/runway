#!/bin/bash
# Builds the UI harness into $1 (default /tmp/ui): the real game UI and engine, three.js stubbed out.
set -e
OUT=${1:-/tmp/ui}; mkdir -p $OUT; cd "$(dirname "$0")/../.."
ESB=${ESBUILD:-$(command -v esbuild || echo /opt/npm-tools/node_modules/@esbuild/linux-x64/bin/esbuild)}
A=""; for m in three three/addons/geometries/RoundedBoxGeometry.js three/addons/environments/RoomEnvironment.js three/addons/postprocessing/EffectComposer.js three/addons/postprocessing/RenderPass.js three/addons/postprocessing/UnrealBloomPass.js three/addons/postprocessing/OutputPass.js three/addons/postprocessing/GTAOPass.js; do A="$A --alias:$m=./tests/ui/three-stub.js"; done
$ESB tests/ui/entry.ts --bundle --format=iife --outfile=$OUT/bundle.js $A --alias:@supabase/ssr=./tests/ui/empty-stub.js --alias:@=. --resolve-extensions=.ts,.js --log-level=error '--define:process.env.NODE_ENV="test"'
cat app/globals.css app/theme-v4.css app/ui-system.css > $OUT/app.css
printf '%s' '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="bundle.js"></script></body></html>' > $OUT/index.html
