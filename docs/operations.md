# Operational notes

## Secrets

Repolux reads `REPOLUX_GITHUB_TOKEN` (legacy `GITHUB_TOKEN` and `GITHUB_TOKEN_PRIMARY` fallbacks) for a dedicated, expiring, public-only GitHub token from its server runtime environment. Do not reuse a broad personal token, select private repositories, add write permissions or create a pool to evade GitHub limits.

Keep `.env`, token files and runtime environment secrets private. Never store actual tokens in repository source, artifacts, screenshots, environment examples or Docker image layers. CI exercises fake responses and needs no API token. If a token is exposed, revoke it on GitHub promptly, rotate the runtime secret, check logs and follow GitHub remediation guidance. A GitHub token is not needed for the browser: requests go through the server.

Cache and rate budgets must be shared between concurrent request handlers; a file cache serves a single instance only. Use a shared supported cache before scaling to multiple instances. The application displays only public data and versioned cache keys prevent reuse of older unsafe payloads; no secret values in cache. A previously public result may remain in cache for up to five minutes after its GitHub visibility changes. Expired entries should be physically pruned by a controlled cleanup policy or bounded shared cache before public production. The request budget counts requests, not the actual GraphQL points; the upstream headers/reset are authoritative. On rate limits, respect Retry-After or primary reset; no token switching.

## Hosting

The Dockerfile uses non-root FrankenPHP/Caddy, serves only `public/`, caps request bodies, and reads the API credential only at runtime. Render uses one free service, HTTP listener on `$PORT` and TLS at its edge; `APP_URL` can default to `RENDER_EXTERNAL_URL`. Set `APP_KEY`, `REPOLUX_GITHUB_TOKEN`, `APP_ENV=production`, `APP_DEBUG=false`, `CACHE_STORE=file`, and `SESSION_DRIVER=file` via runtime configuration. Do not use build arguments for secrets. Single-instance file cache is ephemeral; the free service may sleep and has no availability guarantee. The container smoke test must pass before release.

The source repository is public under MIT, and the hosted demo is public. Local deployments must use their own dedicated least-privilege runtime token; publication of this source never authorizes disclosure of credentials, private data or the hosted instance's configuration.
