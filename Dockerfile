# Demo/self-host image. Do not supply application secrets as build arguments.
FROM node:24-bookworm-slim AS node-runtime
FROM php:8.4-cli-bookworm AS build

RUN apt-get update && apt-get install -y --no-install-recommends git unzip libzip-dev libicu-dev \
    && docker-php-ext-install intl zip pcntl \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2.11 /usr/bin/composer /usr/bin/composer
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
COPY --from=node-runtime /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
WORKDIR /app
COPY . .
RUN composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist \
    && php artisan wayfinder:generate --with-form \
    && npm ci && npm run build \
    && rm -rf node_modules /root/.composer /root/.npm \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs \
    && chown -R www-data:www-data storage bootstrap/cache
ENV APP_NAME=Repolux APP_ENV=production APP_DEBUG=false CACHE_STORE=file SESSION_DRIVER=file QUEUE_CONNECTION=sync PORT=10000
EXPOSE 10000
USER www-data
CMD ["sh", "-c", "test -n \"$APP_KEY\" && test -n \"${REPOLUX_GITHUB_TOKEN:-${GITHUB_TOKEN:-}}\" && exec php artisan serve --host=0.0.0.0 --port=\"${PORT:-10000}\""]
