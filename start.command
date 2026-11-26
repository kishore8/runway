#!/bin/bash
# Pink Slip to IPO: install and run on this Mac. Double-click to start.
cd "$(dirname "$0")"
echo "== Pink Slip to IPO =="
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Install the LTS version from https://nodejs.org and run this again."
  read -n 1 -s -r -p "Press any key to close"; exit 1
fi
echo "Node $(node --version)"

role_of() { node -e 'try{const p=process.argv[1].split(".");if(p.length!==3)throw 0;console.log(JSON.parse(Buffer.from(p[1],"base64url")).role)}catch(e){}' "$1"; }
fix_double() { local k="$1" n=${#1}; if [ $((n % 2)) -eq 0 ] && [ "${k:0:$((n/2))}" = "${k:$((n/2))}" ]; then echo "${k:0:$((n/2))}"; else echo "$k"; fi; }
CUR=""
[ -f .env.local ] && CUR="$(grep '^SUPABASE_SERVICE_ROLE_KEY=' .env.local | cut -d= -f2-)"
FIXED="$(fix_double "$CUR")"
if [ "$FIXED" != "$CUR" ] && [ "$(role_of "$FIXED")" = "service_role" ]; then
  echo "The key was pasted twice; fixing it."
  sed -i '' "s|^SUPABASE_SERVICE_ROLE_KEY=.*|SUPABASE_SERVICE_ROLE_KEY=$FIXED|" .env.local
  CUR="$FIXED"
fi
if [ "$(role_of "$CUR")" != "service_role" ]; then
  echo ""
  [ -n "$CUR" ] && echo "The saved Supabase key is not the service_role key. Let's fix it."
  echo "Paste your Supabase service_role key."
  echo "(Supabase > Project Settings > API Keys > Legacy API keys > service_role > Reveal > Copy)"
  while true; do
    read -r -s -p "service_role key: " SRK; echo ""
    SRK="$(fix_double "$(echo "$SRK" | tr -d '[:space:]')")"
    [ "$(role_of "$SRK")" = "service_role" ] && break
    echo "That doesn't look like the service_role key (it's a long text starting with eyJ). Copy it again and paste."
  done
  umask 077
  cat > .env.local <<ENV
NEXT_PUBLIC_SUPABASE_URL=https://fkuwlydvyqtjzfxnmste.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZrdXdseWR2eXF0anpmeG5tc3RlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2Nzk4MzYsImV4cCI6MjExMTI1NTgzNn0.vIwN4sF7wK_hjT83fM4JVamPnh3D87fRb3LzdpE03uI
SUPABASE_SERVICE_ROLE_KEY=$SRK
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# ANTHROPIC_API_KEY=   (optional: turns on the AI game master and Wildcards)
ANTHROPIC_MODEL=claude-haiku-5-5
AI_DAILY_LIMIT=40
FREE_WILDCARDS_PER_DAY=3
NEXT_PUBLIC_ADS_MODE=demo
NEXT_PUBLIC_ADSENSE_CLIENT=
PAYMENTS_ENABLED=false
ENV
  echo "Saved settings to .env.local"
fi

if [ ! -d node_modules ]; then
  echo "Installing packages (first run only, 1-2 minutes)..."
  npm install || { read -n 1 -s -r -p "npm install failed. Press any key to close"; exit 1; }
fi
npm test 2>&1 | grep -E "^# (pass|fail)"
( sleep 8; open http://localhost:3000 ) &
echo "Starting the game at http://localhost:3000 (keep this window open; Ctrl+C to stop)"
npm run dev 2>&1 | tee dev.log
