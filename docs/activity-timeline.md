# Activity timeline

Repolux uses the existing optional health and contribution radar queries. No new GitHub requests, identities, database or periodic tasks are introduced.

The chart counts observations in the exact 90-day UTC window ending at collection time, split into an initial six-day interval and 12 seven-day intervals. Internal boundaries belong to the later interval; the final collection instant is included. Issues count creation and current closure independently; PRs also distinguish merge from closure without merge. PRs with bot or unknown authors and invalid records are excluded, following Contribution Radar's existing eligibility policy. An issue or PR created before the window can be finalized within it.

Each graph uses at most 30 records ordered by most recent update. Counts in a partial sample are observations, not estimates of repository-wide activity, and sampled zero is not a claim that nothing happened. Reopened issues are not recorded as closed, and prior closes/reopens cannot be reconstructed from current record fields. A missing page or invalid issue sample yields unavailable, not zero. Invalid PR dates are excluded and partial coverage is marked; a sample containing only invalid PRs is unavailable. Comparisons use the same vertical scale within a category, but each project has its own collection time and thus slightly different period boundaries.

The graphs are supplementary to exact tabular values. They do not report cumulative growth of stars, contributors, or backlog; those require reliable historical observations, which are not available from the existing query. GitHub provides point-in-time `createdAt`, `closedAt`, `mergedAt` and state fields, and ordering/pagination options:

- [GitHub GraphQL issues reference](https://docs.github.com/en/graphql/reference/issues)
- [GitHub GraphQL pulls reference](https://docs.github.com/en/graphql/reference/pulls)
