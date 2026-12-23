#!/usr/bin/env bash
# Starts the API on Vercel. Copies start often, so this does as little as possible.
set -euo pipefail
cd /app/backend

serve_nginx() {
    sed "s/__PORT__/${PORT:-80}/" "docker/vercel/$1" > /etc/nginx/nginx.conf
    exec nginx -g "daemon off;"
}

# Names used by the TiDB Cloud integration.
export DB_HOST="${DB_HOST:-${TIDB_HOST:-}}" DB_PORT="${DB_PORT:-${TIDB_PORT:-4000}}"
export DB_USERNAME="${DB_USERNAME:-${TIDB_USER:-}}" DB_PASSWORD="${DB_PASSWORD:-${TIDB_PASSWORD:-}}"
export DB_DATABASE="${DB_DATABASE:-${TIDB_DATABASE:-}}"
# The integration can hand over one of the database server's own databases, where nothing can be created.
case "$DB_DATABASE" in
    ""|sys|mysql|information_schema|performance_schema|INFORMATION_SCHEMA|PERFORMANCE_SCHEMA) export DB_DATABASE=aframedream ;;
esac

if [ -z "$DB_HOST" ]; then
    echo "No database is connected yet." >&2
    serve_nginx no-database.conf
fi
# Preview deployments must not change the live data.
if [ "${VERCEL_ENV:-production}" != production ] && [ "${ALLOW_PREVIEW_DATABASE:-}" != 1 ]; then
    echo "Preview deployment: the live database is not used." >&2
    serve_nginx no-database.conf
fi

export MYSQL_ATTR_SSL_CA="${MYSQL_ATTR_SSL_CA-/etc/ssl/certs/ca-certificates.crt}"
export APP_URL="${APP_URL:-https://${VERCEL_PROJECT_PRODUCTION_URL:-aframedream.vercel.app}}"
# The key encrypts sessions and must be the same in every copy. It follows from the database password unless it is set.
if [ -z "${APP_KEY:-}" ]; then
    APP_KEY="base64:$(printf 'aframedream-app-key:%s' "$DB_PASSWORD" | openssl dgst -sha256 -binary | base64)"
    export APP_KEY
fi
if [ -z "${MAIL_MAILER:-}" ]; then
    export MAIL_MAILER="$([ -n "${MAIL_HOST:-}" ] && echo smtp || echo log)"
fi

runuser -u www-data -- php artisan config:cache

php-fpm8.3 --daemonize
serve_nginx nginx.conf
