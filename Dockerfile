# One container for the whole site: built React pages + Laravel API and /admin, queue worker and scheduler.
# Needs a MySQL 8 database and a persistent volume mounted at /app/backend/storage/app. See docs/DEPLOYMENT.md.

FROM node:22-bookworm-slim AS frontend
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM ubuntu:24.04
RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        ca-certificates nginx supervisor unzip \
        php8.3-cli php8.3-fpm php8.3-bcmath php8.3-curl php8.3-gd php8.3-intl php8.3-mbstring php8.3-mysql php8.3-xml php8.3-zip \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY deploy/container/php.ini /etc/php/8.3/fpm/conf.d/99-aframedream.ini
COPY deploy/container/php.ini /etc/php/8.3/cli/conf.d/99-aframedream.ini
COPY deploy/container/php-fpm.conf /etc/php/8.3/fpm/pool.d/www.conf
COPY deploy/container/nginx.conf /etc/nginx/nginx.conf.template
COPY deploy/container/supervisord.conf /etc/supervisor/supervisord.conf
COPY deploy/container/start.sh /usr/local/bin/start-aframedream

WORKDIR /app/backend
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress
COPY backend/ ./
RUN mkdir -p storage/app storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && composer dump-autoload --no-dev --optimize --no-interaction
COPY --from=frontend /src/dist /app/frontend/dist

# Defaults for production; the hosting service only sets the address, the database, the administrator and e-mail.
ENV APP_NAME="A-FRAME DREAM" APP_ENV=production APP_DEBUG=false \
    APP_LOCALE=fr APP_FALLBACK_LOCALE=fr LOG_CHANNEL=stderr LOG_LEVEL=warning DB_CONNECTION=mysql \
    SESSION_LIFETIME=480 SESSION_ENCRYPT=true SESSION_SECURE_COOKIE=true MAIL_FROM_NAME="A-FRAME DREAM" PORT=8080
EXPOSE 8080
CMD ["start-aframedream"]
