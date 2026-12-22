# Sprint close-out

## Team alignment

- Product strategist compared primary competitor sources, chose the evidence-first positioning and implemented bounded cross-repository comparison.
- Dependency engineer modernized Laravel/TypeScript/Vite, pinned GitHub Actions and replaced mutating CI with checks and audits.
- API engineer isolated public-only GitHub data, removed token rotation and secret logs, implemented request budgets, cache, strict input and bounded upstream responses.
- UI engineer implemented a distinctive, accessible dark explorer with search, repository details, safe Markdown and null/empty states.
- Independent QA verified API visibility, Markdown and rate-limit behavior; caught invalid branch ordering semantics. Leader removed that query, separated comparison from README retrieval and integrated tests and error pages.

## Gates

- Local integrated: 23 PHP tests, 224 assertions, PHPStan level 7, Pint, TypeScript, ESLint, Prettier, Vite production build.
- Browser using synthetic isolated GitHub responses: actual search, public profile, direct repository detail, filters and selection, strict private and missing denial, no script execution or automatic remote README image, cross-owner comparison, 320/390/768/1440px without horizontal page overflow and zero JS errors. Screenshots are real application renders, not live data.
- Public-only token with no account/private/write permissions created separately; stored as encrypted Codespaces secret `REPOLUX_GITHUB_TOKEN`, not source, Actions secret, or fixture. Live GitHub API call and public hosting were not tested with this token.
- No public source publishing, ranking of people, or fabricated security scores.

## Limits and next step

The profile view shows at most 10 owned public repositories ordered by stars; filters apply only to this fetched sample. Direct repository lookup and comparison work independently of the list. Pagination, local shortlist/export and watchlists remain pilot-driven. Preview can lag by 300 seconds. Public deployment needs bounded shared cache and production HTTP runtime; this demo's Dockerfile is intended for a controlled local environment.
