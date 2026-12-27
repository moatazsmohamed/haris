# HARIS product expansion — owner-authorized website health

## Current evidence

The code already has signup/login, email confirmation/reset, three ownership-verification methods, five external surface categories, scoring/rules, Arabic RTL reports, stored scan checks and findings, scheduled scans/notifications, billing and an admin-only activation snapshot. This is a foundation, not evidence of current customer adoption, compliance, uptime or full security.

The existing database stores full scan records but the site page previously displayed only a score sparkline and the latest report. This milestone exposes the saved history and comparison without changing collection, scanner scope or production schema. Tests use synthetic fixtures, not live target URLs.

## Milestones (proposed; no implied delivery beyond the current PR)

| Phase | Product deliverable | Acceptance evidence |
| --- | --- | --- |
| 1 — Report history and change explanations (merged #23) | Owner-only saved report navigation, previous-report comparison, comparable measurement coverage, explicit unknown states, print and readable Arabic history | Memory + isolated PGlite owner checks, stable report IDs, no cross-account access, no inferred fixes where measurement failed, accessible table headings |
| 2 — Onboarding and verification usability (this PR) | Clear three-method instructions, resumable ownership flow without surprising token regeneration, explicit validation/expiry errors, first-report progress, keyboard/mobile checks | New account can register and understand verification on an owner-controlled disposable site; local UI regression tests and accessibility review |
| 3 — Reporting and remediation workflow | User-owned action checklist linked to observed evidence; category trends with scope limitations; owner-requested report export (non-public) and redaction defaults; report comparison with scoring-version metadata | Historical/partial report fixtures, export privacy checks, user confirmation before any fixes; no command execution against customer systems |
| 4 — Owner-approved website health extensions | Only clearly scoped non-invasive checks, such as availability, expiry reminders and public metadata/accessibility snapshots; rate/budget limits, opt-in scheduling, failure and freshness states | Synthetic local fixtures, verification gate unchanged, explicit consent and rate budgets; no hidden paths, exploitation, credential collection or unauthorized scanning |
| 5 — Reliability and retention | Reviewed staging backup/restore, persistent rate limiting if replicas need it, durable jobs and idempotent status, operational alerts without sensitive payloads; transparent retention/deletion | Load/schedule tests against isolated environments, restore drill, audit of deleted content and least-privilege access; separately approved migrations |
| 6 — Accessibility and localization | RTL/English design QA, semantic reports, contrast, keyboard/focus, text alternatives, narrow-screen layouts and reduced-motion support | Automated accessibility checks, manual keyboard/reflow review, testing with voluntary users and no invented satisfaction numbers |
| 7 — Adoption and feedback | Existing admin activation cohort, voluntary feedback prompts and first-user interviews with explicit permission; clear subscription/limits and measured product outcomes | Only counts actually observed, optional qualitative feedback, no third-party trackers without separate reviewed opt-in, no public exposure of individual cohorts |
| 8 — Production release readiness | Secure configuration, staging checks, rollback, honest status and version notes, independent review of auth and data handling | Release gate green, recovery tested, production deployment only through owner-approved path; claims supported by measurements |

## Product boundaries

HARIS is an owner-authorized website health and surface-security tool, not a penetration test, exploit framework, compliance certificate, or comprehensive security guarantee. A missing result is not proof of a fix. Do not add port probing, hidden-route discovery, payload injection, password guessing, exploitation or scanning unauthorized targets. Do not add real payment actions, outreach, migrations, credentials, tracking scripts or deployment automation without separate approval.

## First-release metrics and next action

Use only the admin 30-day cohort: distinct owners who register, add a site, verify ownership and receive a stored report. This is not engagement or retention. For report understandability, ask volunteers which action was clear and whether they understand the difference between an observed finding and a verified fix. Do not ask them to share security details, URLs, credentials or report contents. See [early adoption](EARLY_ADOPTION.md), [operations](OPERATIONS.md).

This onboarding milestone removes surprise token rotation when reopening a pending site or adding a duplicate domain. A pending site now renders directly from its authenticated owner's safe summary, allowing verification of proof already installed. Explicit confirmation is required before renewing a proof; it remains hash-only on the server and is never stored by this client on disk. The three method instructions, copy feedback, expiry, rate-limit and network failure states were redesigned for accessibility and recovery. Tests include a loopback production-build page check and an explicit renewal of a synthetic pending site only, not live-site verification. No schema migration or scanner change. Next recommended milestone: owner-approved reporting exports and operational reliability, then consensual onboarding usability testing.
