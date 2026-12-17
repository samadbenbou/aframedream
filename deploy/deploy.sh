#!/usr/bin/env bash
# Zero-surprise deployment script for a single Ubuntu server (nginx + PHP 8.3-FPM + MySQL 8 + Node 20+).
# Usage: ./deploy/deploy.sh   (run from the repository root on the server, as the deploy user)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "→ Pulling latest code"
git pull --ff-only

echo "→ Backend dependencies"
cd "$ROOT/backend"
composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction

php artisan down --render="errors::503" --retry=30 || true
php artisan migrate --force
php artisan guides:generate --if-missing
php artisan storage:link || true
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

echo "→ Frontend build"
cd "$ROOT/frontend"
npm ci --no-audit --no-fund
npm run build

echo "→ Restarting workers"
cd "$ROOT/backend"
php artisan queue:restart
php artisan reverb:restart || true
php artisan up

echo "✓ Deployed $(git -C "$ROOT" rev-parse --short HEAD)"
