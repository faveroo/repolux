# Repolux — Field Notes

A focused editorial directory for browsing public developer profiles and repositories. Not a GitHub clone. Search is the main entry, the profile index prioritizes projects and local filtering, and repository details prioritize readable documentation. Dark by default, graphite surfaces, pale citron accent, serif only for the landing headline, system sans for UI and monospace for technical metadata.

- Hierarchy before decoration: repository name, description, language and stars; avoid inflated totals, fake activity, gradients, and unneeded cards.
- Responsive at 320px and larger; native controls, visible focus, descriptive labels, meaningful empty states, 44px minimum primary control height.
- Remote content is untrusted. No raw README HTML, scripts, embedded images or third-party trackers; remote avatars restricted to GitHub avatar host, referrer omitted. Links restricted to HTTPS with no credentials, external links use noopener/noreferrer.
- Use truthful labels and distinguish loaded results from total own repositories. Do not infer private information.
- Repository detail and comparison use five local, keyboard-accessible tabs: overview, issues, pull requests, activity/releases and adoption. The adoption brief displays independent criteria and evidence instead of an aggregate score. Tab selection does not trigger API requests; each expanded analysis requires explicit opt-in. Show consulted totals independently of eligibility windows, then response breakdown and the independent closing cohort. Use labelled counts instead of slash-separated numbers. Keep charts and sources only in their relevant section; unavailable values stay distinct from observed zero.
