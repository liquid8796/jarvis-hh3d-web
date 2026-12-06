# Miner on GitHub Actions

Each Miner repository has one operational workflow. New repositories default to
`qrl-miner.yml`; existing registered filenames are retained and their CI content is replaced.

- Cron: every four hours, with manual dispatch available.
- One active run per repository; an existing run is never cancelled by deploy.
- Runtime lifetime: 290 minutes; job timeout: 350 minutes.
- Each run downloads the current bundle from the application and reads wallet, pool and CPU settings from the repository.
- Every minute the supervisor checks the runtime version, repository revision and workflow state.
- Runtime/configuration updates stop XMRig and return exit code 90; the workflow dispatches a fresh run.
- Disabling the workflow stops the miner at the next successful state check and prevents chaining.
- SIGTERM has a 30-second shutdown bound. Early startup failures do not chain; cron can retry later.
- Deploy starts only idle, enabled workflows and preserves manual pauses.
- The backend repository check recovers workflows disabled for inactivity by enabling them and recording a heartbeat. Manual pauses are preserved, including forced checks. Active Miner checks remain read-only.
- A valid public QRL payout address must be saved before mining can start.
- New Miner registrations use the same profile enrichment as Worker registrations, including deferred primaries. Deferred activation does not repeat enrichment, and accounts with multiple registered stations are skipped. Profile failures are warnings and do not undo repository creation.
- Normal and deferred Miner registrations start the shared companion nurture engine. Scheduled runs include enabled Miner stations with a positive daily quota, using the configured AI provider and companion count.
- Miner forms expose the same per-companion daily push limits as Worker. Zero pauses companion work; existing zero values are preserved. The Miner tab's nurture button is scoped to Miner stations.
- Companion Actions remain disabled. AI maintenance targets companion source and leaves the Miner primary runtime repository unchanged.

The build emits `public/qrl-miner/runtime.tgz` and `version.json`; both are generated artifacts.
No source-check workflow is generated. Local verification remains available with `npm run verify:miner`.

Deletion applies only to the selected station. A deferred primary is removed from the registry
without opening PATs or calling GitHub. Other primaries on the account and companion repositories
are retained. Reload older admin pages before using the selected-station confirmation.
