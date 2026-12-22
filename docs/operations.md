# Operational notes

## Secrets

Repolux reads `REPOLUX_GITHUB_TOKEN` (legacy `GITHUB_TOKEN` and `GITHUB_TOKEN_PRIMARY` fallbacks) for a dedicated, expiring, public-only GitHub token from its server runtime environment. Do not reuse a broad personal token, select private repositories, add write permissions or create a pool to evade GitHub limits.

Keep `.env`, token files and runtime environment secrets private. Never store actual tokens in repository source, artifacts, screenshots, environment examples or Docker image layers. CI exercises fake responses and needs no API token. If a token is exposed, revoke it on GitHub promptly, rotate the runtime secret, check logs and follow GitHub remediation guidance. A GitHub token is not needed for the browser: requests go through the server.

Cache and rate budgets must be shared between concurrent request handlers; a file cache serves a single instance only. Use a shared supported cache before scaling to multiple instances. The application displays only public data and versioned cache keys prevent reuse of older unsafe payloads; no secret values in cache. A previously public result may remain in cache for up to five minutes after its GitHub visibility changes. Expired entries should be physically pruned by a controlled cleanup policy or bounded shared cache before public production. The request budget counts requests, not the actual GraphQL points; the upstream headers/reset are authoritative. On rate limits, respect Retry-After or primary reset; no token switching.

## Hosting

For a demo, use the supplied Dockerfile with runtime env vars (APP_KEY, APP_ENV=production, APP_DEBUG=false, APP_URL=https://...), REPOLUX_GITHUB_TOKEN, CACHE_STORE=file and SESSION_DRIVER=file. Use the provider's secret mechanism rather than Docker build arguments; the image is built without credentials. The PHP development server in the demo image is not a hardened production server. For public production, use an appropriately hardened TLS/reverse-proxy/PHP runtime, resource limits, and shared rate/cache state. Free hosted services can sleep; no uptime promises.

No public deployment or source-publication is implied by this repository. Confirm the hosting environment and permissions separately before publishing externally.
