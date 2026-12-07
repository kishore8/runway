#!/bin/bash
# Builds the rebuilt game's UI into $1 (default /tmp/ui2) with the engine running in the page.
set -e
OUT=${1:-/tmp/ui2}; mkdir -p $OUT; cd "$(dirname "$0")/../.."
ESB=${ESBUILD:-$(command -v esbuild || echo /opt/npm-tools/node_modules/@esbuild/linux-x64/bin/esbuild)}
NM=${NODE_PATH_REACT:-/opt/npm-tools/node_modules}
$ESB tests/ui2/entry.tsx --bundle --format=iife --outfile=$OUT/bundle.js --jsx=automatic --alias:@=. --alias:react=$NM/react --alias:react-dom=$NM/react-dom --resolve-extensions=.tsx,.ts,.js --log-level=error '--define:process.env.NODE_ENV="production"' --alias:three=./tests/ui2/no-three.js
cp app/play/game.css $OUT/v2.css
printf '%s' '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="v2.css"></head><body style="margin:0"><div id="root"></div><script src="bundle.js"></script></body></html>' > $OUT/index.html
