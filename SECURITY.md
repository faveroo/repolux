# Security policy

## Supported versions

Security fixes target the current main branch and the current hosted deployment.
Repolux is an independent tool, not a GitHub product.

## Reporting a vulnerability

Please use **Security → Report a vulnerability** on the GitHub repository
to report suspected vulnerabilities privately. If private reporting is not yet
available, open a public issue requesting a private contact channel only;
do not include the vulnerability details.

Include affected versions or commit hashes, reproducible steps, impact,
and any relevant redacted evidence. Do not submit real access tokens, private
repository data, credentials, or personal data. Please avoid testing against
the hosted service in a way that affects other users, exhausts shared API
limits, or attempts to access private data.

## Security expectations for deployments and contributions

- Use a dedicated, expiring fine-grained GitHub token with read-only access
  to public repositories. Never assign private-repository or write access.
- Store secrets only in local untracked environment files or runtime secret
  storage. Do not put credentials in frontend bundles, build arguments, logs,
  screenshots, issues, pull requests, or workflow artifacts.
- Keep production debug output disabled and use HTTPS. Configure the runtime
  protections in [docs/operations.md](docs/operations.md).
- Tests and CI use synthetic responses and do not need access to a real token.

Please allow time for a fix and coordinated disclosure.
