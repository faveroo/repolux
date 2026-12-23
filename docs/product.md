# Repolux: product strategy

**Explore, compare and choose public repositories with evidence.**
Instead of rating people or creating vanity profile cards, make public repository information easier to evaluate for software developers. Repolux is public under MIT; deployment credentials and private GitHub data remain out of scope.

## Market evidence

| Product | What it already does |
|---|---|
| [GitHub profiles](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile) | Pinned items and contribution history |
| [GitHub README Stats](https://github.com/anuraghazra/github-readme-stats) | Shareable generated statistics cards |
| [GitRoll](https://gitroll.io/) | Developer and stack profiles |
| [Gitstar Ranking](https://gitstar-ranking.com/) | Popularity rankings |
| [OpenSSF Scorecard](https://scorecard.dev/) | Automated checks for specific OSS security practices |

The proposed niche: comparing a small set of alternatives using concrete, sourced fields such as license, releases, archived/fork status, recent pushes and declared languages. Do not confuse stars or recency with quality, popularity with safety, or activity with seniority. This is a product hypothesis, not proof of demand. The name Repolux combines repository and light; preliminary exact search did not establish a clear conflict, not trademark clearance.

## Roadmap

| Sprint | Outcome | Exit gate |
|---|---|---|
| 1 (P0) | Fix public-only boundary; secure Markdown, token, cache and rate limits; modernize dependencies and CI | Public/private/missing mocks, bounded calls, no token in code or logs, audit, build, tests |
| 2 (P1) | A coherent accessible responsive explorer; public user/repo/organization evidence, search by URL, bounded top-10 list by stars and local filters | Desktop/mobile keyboard, empty/error/unknown states, actual browser flows |
| 3 (P2) | Compare up to three public repositories via observable facts, source and retrieval time | No invented values or scores, missing side handled explicitly, no secret or private data |
| Later (P3) | Pagination, local shortlist, snapshot/export, optional watches | Real pilot evidence and privacy review; avoid unnecessary polling and storage |

Contribution discovery enriches the existing bounded radar with two separate issue-label samples (`good first issue`, `help wanted`), exact assignment and discussion counts, local filtering and source links. GitHub's native recommendations and [Good First Issue](https://github.com/DeepSourceCorp/good-first-issue) already discover labels; Repolux's product hypothesis is to pair them with transparent repository activity evidence so a contributor can shortlist and verify opportunities, without inferring task availability or personal quality.

Validate with five consenting developers choosing among three libraries: find evidence to support their choice in under 60 seconds and open original sources. Measure usability and clarify what data is incomplete; no external outreach without approval.

## Engineering decision for issue #2

Multiple PATs created by the same GitHub user share the main GraphQL budget. A token pool is not a quota bypass. The intended resilience comes from bounded cache, coalescing work, request budgets, and honoring upstream reset or Retry-After. See the [GraphQL rate-limit documentation](https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api) and [GitHub terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service).

The production client uses one runtime token, a five-minute public-data cache, serialized cache misses, and separate global limits of 30 requests/minute and 1,200 requests/hour. The retry header for a local capacity limit represents only the exhausted window(s); an active but unused hourly budget cannot lengthen a minute-only cooldown. A successful response received when the primary remaining balance reaches zero is still cached, and cached hits do not consume another upstream request during cooldown. Synthetic tests check the user-facing 429 header and zero extra outbound calls.

The original multiple-token rotation proposal is intentionally not planned. The supported alternative avoids defeating GitHub’s upstream limits and preserves the security boundary. Actual usefulness and behavior under live quota consumption still require a consented pilot.
