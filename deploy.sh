#!/bin/bash
set -euo pipefail

if [ "$(id -un)" != "ubuntu" ]; then
  echo "Run deploy.sh as ubuntu."
  exit 1
fi

cd "$(dirname "$0")"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source <(sed 's/\r$//' .env)
  set +a
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is missing."
  exit 1
fi

echo "Pull latest code..."
git pull origin main

echo "Installing packages..."
npm ci --include=dev

echo "Generating Prisma..."
npx prisma generate

echo "Backing up database..."
mkdir -p db-backups
CNF_FILE="$(mktemp)"
chmod 600 "$CNF_FILE"
trap 'rm -f "$CNF_FILE"' EXIT
DB_NAME="$(
  CNF_FILE="$CNF_FILE" node --input-type=module -e '
    import fs from "node:fs";
    const url = new URL(process.env.DATABASE_URL);
    const user = decodeURIComponent(url.username);
    const password = decodeURIComponent(url.password);
    const host = url.hostname;
    const port = url.port || "3306";
    const db = decodeURIComponent(url.pathname.replace(/^\//, ""));
    if (!db) {
      console.error("DATABASE_URL is missing a database name.");
      process.exit(1);
    }
    fs.writeFileSync(
      process.env.CNF_FILE,
      `[client]\nuser=${user}\npassword=${password}\nhost=${host}\nport=${port}\n`,
    );
    process.stdout.write(db);
  '
)"
STAMP="$(date +%Y%m%d-%H%M%S)"
# The dump holds access tokens, so only the ubuntu user may read it.
(umask 077 && mysqldump --defaults-extra-file="$CNF_FILE" --no-tablespaces --single-transaction --routines "$DB_NAME" > "db-backups/adbuffs-$STAMP.sql")
rm -f "$CNF_FILE"

echo "Updating database..."
npx prisma migrate deploy

echo "Building project..."
npm run build

echo "Restarting PM2..."
pm2 startOrReload ecosystem.config.cjs --update-env

echo "Saving PM2..."
pm2 save

echo "Securing secret files..."
chmod 600 .env .env.production ~/.pm2/dump.pm2

echo "Deployment completed."
