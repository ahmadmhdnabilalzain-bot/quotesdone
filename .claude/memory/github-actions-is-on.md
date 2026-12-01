---
name: github-actions-is-on
description: "1 Dec 2026, ledger 1758: GitHub Actions is ON, nothing is manual, GitHub-hosted runners only, no third-party CI service. The workflows apply, deploy and run the schedules; the Claude cloud routines that stood in for them are retired."
metadata:
  node_type: memory
  type: feedback
  modified: 2026-12-01
---

**The rule (founder, 1 Dec 2026, ledger 1758):** *"github actions for me. so nothing should be manual. and anything including a service like
namespace or such stuff which was handling actions should be replaced with github actions"*, then *"stuff that we dont use in the code like
namespace or such services need to be removed. i dont want junk in my code"*.

- Every workflow in `.github/workflows` that is not on-demand by design starts itself (push, pull_request, schedule, workflow_run). Six are
  on-demand on purpose: apply-sql, conversation-continuity, conversation-quality, document-reading-qualification, supplier-document-walk,
  wa-exchange-real. `scripts/checks/the_schedules_moved_off_github_stay_on_pg_cron.test.mjs` requires the ledger 1758 note above every `on:` and an
  automatic trigger on the rest.
- Every job runs on `ubuntu-latest`. `scripts/it/workflow_audit.mjs` reports any other runner label.
- "CI green" means the GitHub checks on the PR AND `npm run gate`. Applies and deploys happen at merge (`apply-on-merge`, `deploy-functions`);
  `release-train` merges reviewed, green PRs. `docs/runbooks/release-without-ci.md` is what a session does only when Actions is unavailable.
- Paid-model jobs keep the weekly cadence of rulings 1595 and 1619 (nightly journey, seat exam). The CAD worker is hourly.
- The founder confirmed on 1 Dec 2026 that he had already cancelled the Namespace and Ubicloud accounts; nothing in the repository depends on either.
- The scheduled jobs that live in pg_cron (`dropbox_backup_second_scheduler`, `kb_embed`) stay there; they are the database's own scheduler, not a service.

**History in one line** (the details are in git): CI ran on a paid third-party runner service from 6 Oct (ledger 1135), was stopped 26 Oct (1279),
GitHub Actions came back 28 Oct (1410), went off again 10 Nov when the USD 200 budget was spent (1564), and came back on 1 Dec (1758).
Minutes were the thing that ran out both times: the release train at every 10 minutes plus the PR checks is the big consumer. Watch the
billing page.
