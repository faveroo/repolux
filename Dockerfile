# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS node
FROM composer:2 AS composer
FROM dunglas/frankenphp:1-php8.4-bookworm AS php-base
RUN install-php-extensions intl zip opcache pdo_sqlite \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
WORKDIR /app

FROM php-base AS build
COPY --from=composer /usr/bin/composer /usr/local/bin/composer
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/npm
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
ENV COMPOSER_ALLOW_SUPERUSER=1 APP_ENV=production APP_DEBUG=false APP_NAME=Repolux CACHE_STORE=file SESSION_DRIVER=file
COPY . .
RUN composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader --no-progress \
    && npm ci \
    && npm run build

FROM php-base AS runtime
ENV APP_NAME=Repolux APP_ENV=production APP_DEBUG=false CACHE_STORE=file SESSION_DRIVER=file \
    SESSION_ENCRYPT=true SESSION_SECURE_COOKIE=true LOG_CHANNEL=stderr LOG_LEVEL=warning \
    QUEUE_CONNECTION=sync MAIL_MAILER=log PORT=10000
COPY . .
COPY --from=build /app/vendor /app/vendor
COPY --from=build /app/public/build /app/public/build
COPY docker/Caddyfile /etc/frankenphp/Caddyfile
COPY docker/start.sh /usr/local/bin/repolux-start
RUN groupadd --gid 10001 repolux \
    && useradd --system --uid 10001 --gid 10001 --no-create-home --shell /usr/sbin/nologin repolux \
    && setcap -r /usr/local/bin/frankenphp \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache /config/caddy /data/caddy \
    && chown -R repolux:repolux storage bootstrap/cache /config/caddy /data/caddy \
    && chmod 0755 /usr/local/bin/repolux-start
USER 10001:10001
EXPOSE 10000
ENTRYPOINT ["/usr/local/bin/repolux-start"]
