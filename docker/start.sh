#!/bin/sh
set -eu

: "${APP_KEY:?APP_KEY must be supplied at runtime}"
APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-}}"
: "${APP_URL:?APP_URL must be supplied at runtime (public HTTPS URL on Render)}"
export APP_URL
case "$APP_URL" in
    https://*)
        APP_HTTPS=on; SESSION_SECURE_COOKIE=true
        test -n "${REPOLUX_GITHUB_TOKEN:-${GITHUB_TOKEN:-}}" || { echo "Public GitHub read token is required at runtime" >&2; exit 1; } ;;
    http://localhost:*|http://127.0.0.1:*) APP_HTTPS=off; SESSION_SECURE_COOKIE=false ;;
    *) echo "APP_URL must use HTTPS outside local testing" >&2; exit 1 ;;
esac
case "${PORT:-10000}" in
    *[!0-9]*|'') echo "Invalid PORT" >&2; exit 1 ;;
esac
PORT="${PORT:-10000}"
if [ "$PORT" -lt 1024 ] || [ "$PORT" -gt 65535 ]; then
    echo "PORT must be an unprivileged TCP port" >&2
    exit 1
fi
export APP_HTTPS SESSION_SECURE_COOKIE PORT
# Discover the production-only Composer packages using the immutable source.
# Do not persist runtime credentials in a config cache.
php artisan package:discover --ansi
exec frankenphp run --config /etc/frankenphp/Caddyfile --adapter caddyfile
