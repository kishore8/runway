#!/bin/bash
# Pink Slip to IPO: install and run on this Mac. Double-click to start.
cd "$(dirname "$0")"
echo "== Pink Slip to IPO =="
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install the LTS version from https://nodejs.org and run this again."
  read -n 1 -s -r -p "Press any key to close"; exit 1
fi
echo "Node $(node --version)"
if [ ! -f .env.local ]; then
  echo "Missing .env.local (Supabase keys). Ask Claude to finish the setup first."
  read -n 1 -s -r -p "Press any key to close"; exit 1
fi
if [ ! -d node_modules ]; then
  echo "Installing packages (first run only, about a minute)..."
  npm install || { read -n 1 -s -r -p "npm install failed. Press any key to close"; exit 1; }
fi
npm test 2>&1 | grep -E "^# (pass|fail)"
( sleep 6; open http://localhost:3000 ) &
echo "Starting the game at http://localhost:3000 (keep this window open; press Ctrl+C to stop)"
npm run dev
