#!/usr/bin/env bash
# Prepares the database on every start, then runs the web server, the queue worker and the scheduler.
set -euo pipefail
cd /app/backend

# The volume is empty on the first start and is owned by root.
mkdir -p storage/app/public storage/app/private
chown -R www-data:www-data storage bootstrap/cache

# The key encrypts sessions. When none is configured, one is created once and kept on the volume.
if [ -z "${APP_KEY:-}" ]; then
    if [ ! -s storage/app/app.key ]; then
        (umask 077; echo "base64:$(head -c 32 /dev/urandom | base64)" > storage/app/app.key)
    fi
    APP_KEY="$(cat storage/app/app.key)"
    export APP_KEY
fi

# Railway publishes the site's address under this name.
if [ -z "${APP_URL:-}" ] && [ -n "${RAILWAY_PUBLIC_DOMAIN:-}" ]; then
    export APP_URL="https://$RAILWAY_PUBLIC_DOMAIN"
fi

# Without a mail server, e-mails are dropped instead of failing again and again in the queue.
if [ -z "${MAIL_MAILER:-}" ]; then
    export MAIL_MAILER="$([ -n "${MAIL_HOST:-}" ] && echo smtp || echo log)"
fi

artisan() { runuser -u www-data -- php artisan "$@"; }

echo "Waiting for the database"
for attempt in $(seq 1 30); do
    if artisan db:show >/dev/null 2>&1; then break; fi
    if [ "$attempt" = 30 ]; then
        echo "The database does not answer. Check DB_URL." >&2
        artisan db:show >&2 || true
        exit 1
    fi
    sleep 2
done

artisan migrate --force

artisan app:install

php artisan storage:link --force >/dev/null
artisan config:cache
artisan route:cache
artisan view:cache
artisan event:cache

# Builds the investment guide PDFs when they are missing. Slow, so the site does not wait for it.
(artisan guides:generate --if-missing || echo "The investment guides could not be generated" >&2) &

sed "s/__PORT__/${PORT:-8080}/" /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf

exec supervisord -c /etc/supervisor/supervisord.conf
