# Repolux

**Explore GitHub. Choose projects with evidence.**

A privacy-focused explorer for public GitHub profiles and repositories built with Laravel, Inertia, React and TypeScript. No cross-repository developer ranking, quality score or inferred seniority. Inspect the original sources for context.

[Try the hosted demo](https://repolux.onrender.com) (free hosting may take a moment to wake up).

- Explore public profiles and repositories without ranking developers across projects.
- Optional repository-local [contributor activity](docs/contributor-ranking.md): observed primary-author commit counts, with coverage and limitations.
- Compare up to three GitHub projects and inspect issues, pull requests, observed activity over 90 days and releases.
- Prepare an [adoption brief](docs/adoption-brief.md) with configurable requirements, evidence and a shareable link or Markdown snapshot; no universal score.
- Discover contribution opportunities under `good first issue` and `help wanted`, with filters and source links.
- Optional repository health and contribution analyses show sample coverage and distinguish unknown observations from zero.

## Preview

Earlier app screens with **synthetic demonstration data** (not live GitHub results); the current UI has separate analysis tabs.

![Search](docs/screenshots/home.png)

![Repository evidence comparison](docs/screenshots/compare.png)

## Local development

```bash
git clone https://github.com/faveroo/repolux.git
cd repolux
```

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

## License and security

Project source is [MIT licensed](LICENSE). The Laravel starter and other dependencies retain their own licenses; consult upstream package notices and lockfiles ([Composer](composer.lock), [npm](package-lock.json)). The GitHub API and public repository content remain subject to their respective terms and licenses. See the [security policy](SECURITY.md) for private vulnerability reporting.
