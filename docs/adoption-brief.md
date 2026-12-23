# Parecer de adoção

## Product decision

Repolux is a decision aid for developers evaluating public GitHub projects, not a
second GitHub interface, a package scanner or an automatic recommendation engine.
The [CHAOSS viability practitioner guide](https://www.chaoss.community/practitioner-guide-viability/)
explains why tolerable risk varies with how software will be used. GitHub already
provides a [dependency graph](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-graph);
[deps.dev](https://deps.dev/) provides package dependency and vulnerability
information, [OpenSSF Scorecard](https://github.com/ossf/scorecard) examines
security practices and [LibHunt](https://www.libhunt.com/site/find_alternatives)
helps find alternatives. [LFX Insights](https://insights.linuxfoundation.org/docs/introduction/what-is-insights/index.html)
provides open-source project health and trust analytics. We do not assert that
these products lack overlapping features. Repolux's practical focus is a
lightweight, self-hostable review that turns public evidence for selected
repositories into user-configured criteria and an exportable decision record.

## Evidence and limitations

Each criterion is independently marked **Atende**, **Não atende** or **Evidência
insuficiente**. No aggregate score, ranking, hiring inference or certification is
computed. The suggested 180-day push threshold is only an illustrative starting
point. A user can turn off requirements, change the time horizon or select their
own SPDX identifiers from the supported common IDs.

- **Not archived:** use the explicit public GitHub repository flag, with null
  treated as unknown. Source: repository page.
- **Push recency:** compare GitHub's repository-level pushedAt with its collection
  timestamp, not the viewer's current clock. A push can occur on any branch; it
  is not proof of a default-branch code change. Source: repository page.
- **Release recency:** use the publication date of the release designated latest
  by GitHub; this designation may not be chronological and does not certify
  stability. Missing releases remain unknown. Source: releases page.
- **License:** compare the SPDX ID declared in repository metadata against the
  user's allowlist. A missing, ambiguous or unsupported identifier stays unknown;
  other recognized IDs outside the selected list do not meet the user's rule.
  This does not interpret license terms or inspect dependencies. Source:
  repository page.
- **Observed issue response:** optional, using Repository Health's 90-day cohort
  of recently created issues with observed responses of another account.
  Positive observations count even for a bounded partial sample. No observation
  can fail the criterion only when all queried issues/comments are classified,
  the issue connection is complete, there are no malformed/inconclusive rows
  and at least one issue is eligible. Otherwise unknown. This measures public
  observations, not support promises. Source: issues page and
  [repository-health methodology](repository-health.md).

Age is measured with exact 24-hour intervals, inclusive at the threshold, and
presented rounded upward to whole days alongside its ISO UTC event timestamp.
Invalid calendar dates, future relative to the collection, and missing
collection evidence are unknown. A deferred or inaccessible comparison result
never evaluates as passing or failing. Original GitHub sources may change
after collection; Markdown records the observed timestamp, each result and
its evidence.

The policy lives in client state and, when explicitly requested, can be copied
in the URL fragment from a strict bounded vocabulary. No policy data is sent
to PHP or GitHub, no personal information is saved, and toggling criteria or
tabs makes no API requests. Loading the optional Health evidence requires the
same explicit opt-in action and retains the existing public-only query and
rate/size/time budgets. Share URLs rebuild only known internal routes, public
owner/repo paths and existing analysis flags. A share refreshes evidence,
whereas the Markdown is a snapshot of the current observations. Raw upstream
HTML, titles, user-supplied URLs and credentials are not exported; output links
are derived from validated GitHub paths.

## Validation

Test precise UTC threshold boundaries, dates that cannot be classified, null
versus false versus known violation, incomplete observations, disabled criteria,
two/three-project comparison and share link round-trip/invalid payloads.
Validate Markdown output and fixed source links against malicious metadata.
There is no new backend service or dependency. Review the UI at desktop and
320px using keyboard navigation, controls and explicit health opt-in.
