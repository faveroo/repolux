# Repository contributor activity

The optional repository-local Contributors page answers: "Who authored commits in the observed default-branch sample?" It does **not** measure developer skill, quality, effort, seniority or employability; never combine counts across repositories.

## Method

- Only after explicitly opening the Contributors view: verify public repository visibility, fetch one fixed GraphQL query with the first 100 commit history nodes, then verify visibility again. The ordinary repository detail and comparison do not retrieve this leaderboard.
- The [GitHub GraphQL commit history](https://docs.github.com/en/graphql/reference/commits) follows Git log traversal order from the default branch tip. It is not a fixed time-window count. Report distinct commits examined, total returned by GitHub, coverage, recorded min/max commit dates and collection time. Do not imply activity between the date limits was entirely captured.
- Count once per commit object ID under its primary author's linked public GitHub account login. Deduplicate case-insensitively; include merge and empty commits. Co-authors and contribution types such as issues, reviews and pull requests are not counted. Linked automated accounts count too; do not classify a human based solely on a login. Missing or malformed accounts are unlinked and only counted in aggregate.
- Sort observed counts descending, use alphabetical order for equal counts with equal competition ranks (1, 1, 3). Shares divide by all distinct valid examined commits, including unlinked authors, not just linked commits.
- Never return names, emails, raw commit IDs or messages. A fork can include inherited history. GitHub account linkage and collection cache may change; the [native contributors graph](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-a-projects-contributors) has different exclusions and may not match these counts. No polling or cross-repository person index.

The existing five-minute public cache, global rate budgets, time/size limits and fixed GitHub API endpoint are reused. The new route has its own visitor throttle (10 requests/minute); no additional tokens or storage.

Tests cover ties, case normalization, duplicate and invalid nodes, unlinked identities, missing versus empty history, malformed dates, sample cap, two-stage public guards and separate cache key.
