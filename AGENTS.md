# Repolux engineering rules

**Priority order: security and privacy, correctness, maintainability, performance, then presentation.** Never weaken an earlier priority to meet a later one.

- Only public GitHub data is in scope. Validate public visibility server-side before reading details; never expose account-private organizations, repositories, API responses or credentials. Treat upstream Markdown, URLs, IDs and errors as untrusted. Do not render raw HTML or load remote README images automatically. Validate and constrain identifiers and links.
- One server-side least-privilege GitHub token, supplied at runtime only. Never commit, echo, log, build into images, expose via VITE_ variables, or return it in Inertia/API props. Never rotate tokens to circumvent upstream rate limits. Respect Retry-After/reset, budget concurrent calls, cache public data with versioned keys, and distinguish missing/rate-limited results from zero values.
- Use official GitHub URLs and fixed, parameterized, read-only GraphQL queries; bound response size, request time, concurrency, cache lifetime and browser input. No arbitrary user-supplied outbound URLs or speculative calls.
- Use native accessible controls; prioritize repository decisions over vanity metrics. Display data scope, source, timestamps and uncertainty; no hiring score, security grade, or ranking based on GitHub activity alone.
- Test with synthetic responses: public/private/no-result, rate-limit, invalid IDs, hostile README, cache, errors, responsive/keyboard. Never put real tokens in tests or screenshots.
- Work in separate small branches and incremental commits; require dependency audits, type checks, build and tests before merging. Review untrusted dependency and action updates, pin CI actions and use read-only default permissions.
