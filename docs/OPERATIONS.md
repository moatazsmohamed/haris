# HARIS: production readiness and measurement

This checklist is for the owner. It is not a claim of verified production readiness. No public site or live customer account is tested by the local smoke command.

## Before every release

- [ ] Review the PR and require successful CI (lint, typecheck, unit/integration tests, build and local production-build smoke).
- [ ] Confirm the production database is persistent, migrations have been reviewed in staging, and a backup can be restored to an isolated database. Record the actual restore time.
- [ ] Check DB, email, payment and cron configuration through deployment settings without copying secret values into source, CI or logs.
- [ ] Keep test email and payments isolated from real customers. Confirm true delivery/failure behavior in staging.
- [ ] Ensure the production rate-limit design matches the number of replicas; per-process limits are not a shared store.
- [ ] Keep the documented ownership-only, surface-level product scope and explain the measured evidence clearly.
- [ ] Set alerts for application availability, elevated 5xx responses, database connection failures, failed cron runs and mail-delivery failures. Never send credentials, tokens, email content or scan reports to telemetry.
- [ ] Record the deployed commit and last known good release. If the release fails, roll back application code; any schema rollback requires a reviewed recovery plan.

## Repeatable local baseline

Use a clean temporary checkout **without** any .env files or real credentials:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run test:smoke
```

The smoke script starts the built application only on an allocated loopback port, selects the ephemeral in-memory repository, and uses synthetic credentials with mail disabled. It exercises the real signup, login, site registration, listing and logout endpoints, plus public Arabic HTML. It never verifies ownership or starts a scan. It reports p50 and p95 elapsed HTTP times across 12 sequential warm requests to each route; these measure local request completion, including body consumption, not browser performance or production capacity.

Record the actual run, commit, Node version, environment and output. Compare only like-for-like runs and investigate meaningful regressions. Do not publish p95 or availability as an SLA from this sample.

## Staging baseline and follow-up work

Separately, obtain explicit approval before testing live infrastructure. In an isolated staging environment, record requests, errors and p95 latency under representative authorized usage; verify actual mail/payment in sandbox mode; exercise backup recovery and integration failures. Measure frontend Core Web Vitals with real browser instrumentation, and use real user counts and feedback where consented. Set production SLOs from that evidence, rather than inventing utilization or latency claims.
