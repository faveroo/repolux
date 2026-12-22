# Repolux

**Explore GitHub. Choose projects with evidence.**

A privacy-focused explorer for public GitHub profiles and repositories built with Laravel, Inertia, React and TypeScript. No developer ranking or inferred seniority. Inspect the original sources for context.

## Preview

Actual app screens with **synthetic demonstration data** (not live GitHub results).

![Search](docs/screenshots/home.png)

![Repository evidence comparison](docs/screenshots/compare.png)

## Local development

PHP 8.4.1+, Composer 2, Node 24 LTS.

```bash
composer install
npm ci
cp .env.example .env
php artisan key:generate
php artisan wayfinder:generate --with-form
composer run dev
```

Set `REPOLUX_GITHUB_TOKEN` **only in the local untracked `.env` file** or as a runtime secret on your hosting service (server-only Codespaces secret is supported). Create a dedicated, expiring, fine-grained [GitHub personal access token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) with public-repository read-only access only. Never give it private repository, organization or write permissions. Do not add it to VITE_ variables, CI fixtures, Docker build arguments, shell history or the repository. Tests use synthetic GitHub responses.

```bash
php artisan test
npm run types:check
npm run build
composer audit --locked
npm audit
```

See [product strategy](docs/product.md), [engineering rules](AGENTS.md), and [operational notes](docs/operations.md). Public information may be delayed or incomplete; stars and activity are not quality or security ratings.
