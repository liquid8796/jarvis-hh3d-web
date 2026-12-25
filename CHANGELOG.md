# Changelog

Lịch sử phát hành của Auto HH3D — Web (tên cũ: Jarvis HH3D). Mới nhất ở trên.

Mỗi mục nói **cái gì đổi và vì sao**, thường là kể đích danh lần hỏng việc đã buộc phải đổi.
Đó là chủ ý: đây là chỗ duy nhất lý do còn sống sót: mã nguồn chỉ giữ được kết quả của một
quyết định, không giữ được cái giá đã trả để biết. Và cái giá ấy mới là thứ ngăn người sau —
kể cả chính mình sáu tháng nữa — phạm lại đúng lỗi đó.

Xem [README.md](README.md) để biết hệ thống chạy thế nào.

## 1.3.303 — Fix Khoang Mach captcha fade-in race, anti-bot tap timing, lock wait, and hint mode (25/12/2026)

- Fix immediate `unavailable: image_not_ready` abort caused by `.kmxm-pic img { opacity: 0; transition: opacity .2s }`: `waitForFunction` resolved at `t = 0ms` when `.is-play` was added while computed `opacity` was still `0`, causing `image.checkVisibility({ checkOpacity: true })` to return `false`. Check opacity on `#kmxm` and layout/natural dimensions on `<img>` instead.
- Fix HH3D server anti-bot rejection (`{"code":"no","wait":15}` on correct clicks when `pointerdown`→`pointerup` hold duration `t[i][4]` was `0–1ms`): add natural human-paced reaction delay (`800–1250ms`), real press-hold duration (`68–132ms` via Playwright `click({ delay })`), inter-tap pause (`320–620ms`), and slight centroid jitter (verified live on `hoathinh3d.si` returning `{"code":"ok"}`).
- Add support for `.kmxm-hint.is-on` ordered-sequence challenges, multi-round (`need > 1`, `code: "next"`) continuation, automatic `.kmxm-veil b` lock-countdown waiting (`timeoutMs: 45000`), and diagnostic debug logging.

## 1.3.302 — Autonomous local Khoang Mach captcha solver (25/12/2026)

- Replace the server LLM captcha provider (`captchaSolve`, `src/lib/services/khoangMachCaptcha.ts`) and 120s manual-user wait with a pure in-browser computer-vision solver (`src/lib/quest-engine/khoangMachCaptchaSolver.mjs`) and bounded multi-attempt retry loop (`src/lib/quest-engine/khoangMachVerification.mjs`).
- Fix the core empty-cell bug: inspect all 9 cells via sharp gradient density instead of skipping cell 4, segment bright 2D front faces in CIE Lab with 4-corner background interpolation and bidirectional edge seeding (stripping 3D extrusion and shadows), match via coarse-to-fine 4-directional oriented Chamfer + bitpacked IoU + soft hole topology against embedded OS-independent 32×32 multi-font templates, and solve exact global 7-distinct + 1-duplicate assignment (25/25 real HH3D samples solved at 100%, 10/10 at 512px, ~255ms solve time).
- Remove manual verification wait messaging and `solveKhoangMachCaptcha` plumbing across `profile.json`, `engine.mjs`, `runCycle.mjs`, `scripts/worker.mjs`, and `src/app/api/worker/route.ts`.

## 1.3.301 — Extra Reflection reasoning for captcha (24/12/2026)

- Set the Reflection captcha request to `xhigh` reasoning effort with a larger response budget, as configured for this provider.
- Keep the two-answer consensus gate and manual fallback when the provider rejects the value or returns conflicting pairs.

## 1.3.300 — Reflection captcha consensus (24/12/2026)

- Ask Reflection to check the ASCII masks twice with independent wording and click only when both answers identify the same pair. Conflicting answers return to manual verification.
- Allow the bounded provider call enough time for both short decisions.

## 1.3.299 — Reflection captcha response budget (24/12/2026)

- Give the text-only Reflection captcha call enough output budget to finish its short decision. The configured VM key returned a valid pair from the recorded ASCII masks with this setting.
- Keep the provider call bounded and parse only the validated pair before native input.

## 1.3.298 — Short Reflection response for captcha verification (24/12/2026)

- Use a low reasoning budget for the short Reflection captcha decision so Beam returns the required JSON instead of consuming the whole output budget on hidden reasoning.
- Keep the ASCII glyph masks and strict pair validation unchanged.

## 1.3.297 — ASCII input for Reflection captcha verification (24/12/2026)

- Convert each captcha glyph into a normalized ASCII mask in the browser and send those masks as text when Reflection is selected. Reflection no longer receives an image request, while Ollama continues to receive the original image.
- Validate the ASCII payload and keep the same uncertain-result fallback before any native click.

## 1.3.296 — Reflection fallback for Khoang Mach verification (24/12/2026)

- Detect the text-only Reflection provider before sending a challenge image. Reflection now goes directly to the existing manual verification path instead of receiving an unsupported image request.
- Keep image solving enabled for configured Ollama vision models and preserve the same bounded validation and fallback behavior.

## 1.3.295 — Provider AI for Khoang Mach verification (23/12/2026)

- Send the Khoang Mach image to the configured Ollama or Reflection provider on the server and validate its two-cell answer before native browser input. Provider keys stay server-side, challenge images and raw provider replies are not stored.
- Keep the bounded manual verification path when the provider is unavailable or uncertain. The existing VIP and ordinary entry, stale-roster and changed-image safeguards remain in place.

## 1.3.294 — Khoang Mach verification and entry handoff (23/12/2026)

- Recognize the new matching-character verification dialog from the December 23 recording. Compare the rendered glyphs locally, select a confident pair through native input, wait for the confirm button, and let HH3D resume the original entry. Unsupported or ambiguous images keep the bounded manual fallback; the entry request is never replayed.
- Replace the fixed 20-second leave-button wait with target mine admission and visible verification states for VIP and ordinary accounts. Pending verification defers the quest without a daily completion mark.
- Reject stale or hidden rosters before claiming rewards or taking ownership, including the interval where the current mine card updates before its player list. Cover the recorded image, resized images, delayed button activation, changed images, native clicks and both entry flows offline.

## 1.3.293 — Khoang Mach December UI and mining rules (22/12/2026)

- Update both VIP and ordinary Khoang Mach flows from the December 22 video, recorded DOM, probe verdicts and request/response state transitions. Recognize the selected tier and usable mine grid while the shop remains open after buying Linh Quang Phu.
- Re-identify the current mine and the player's roster row after UI rerenders, ownership changes and purchases. Preserve configured mine, bonus gates and daily purchase limits.
- Follow the December 13 tier eligibility intervals (1/2/4 minutes) for bounded revisits; the live claim button and daily counters remain authoritative. The supplied recording covers VIP; ordinary behavior is verified with offline fixtures.

## 1.3.292 — Bounded batched companion research (16/12/2026)

- Handle model responses containing more than two web calls without aborting companion creation. Execute at most six validated read-only calls across the run; return explicit not-executed results for excess calls and request the final source decision.
- Preserve every replayed tool-call ID, original Reflection reasoning and native Ollama result order. Validate the entire batch before any execution and retain disabled-tool, four-round, deadline, credential and source boundaries.
- Reproduce the live silver-meridian failure and cover three-call batches, excess batches, cumulative limits, matched skipped results and invalid calls beyond the execution budget.

## 1.3.291 — Restore scheduled companion creation on OCI (16/12/2026)

- Recognize the centralized OCI backend (empty SITE_ID) before requiring the legacy active-station control document. The five-minute timer previously returned success while skipping every companion run when that document was unavailable.
- Preserve fail-closed behavior for named stations, runner leases, daily quotas and deferred-primary behavior. Existing registrations resume from their persisted schedules.
- Cover missing, empty and whitespace control identities on OCI and retain rejection of unknown or inactive named stations.

## 1.3.290 — Selected GitHub primary deletion (07/12/2026)

- Replace account-group deletion with a single selected-station plan and registry mutation. A deferred Miner is removed locally without opening PATs or sending GitHub requests, even when the owner has a live Worker.
- Confirm only the selected row's versioned identity with one-line JSON. Reject old owner-group forms and changed selected identities while preserving unrelated concurrent sibling updates.
- Keep remote ID verification, exact-target absence proof, same-owner credential fallback and durable retry checkpoints for a materialized primary. Other primaries and companion repositories are retained.
- Update confirmation text and regression coverage for Worker/Miner isolation, suspended-account handling, stale forms, multipart transport, identity races and retries.

## 1.3.289 — GitHub deletion confirmation transport (07/12/2026)

- Normalize multipart CRLF line endings before comparing the owner-group deletion confirmation. A Worker plus a newly deferred Miner previously produced a false stale-list error after the browser normalized the hidden field.
- Preserve full account-group identity, stale-list, lock and ownership checks; deferred names remain local reservations and never become GitHub DELETE targets. Clarify deferred-primary confirmation text.
- Reproduce the original failure with an encoded FormData round-trip, verify altered groups are rejected before mutation, and cover native browser multipart encoding for mixed Worker/Miner and multi-primary forms.

## 1.3.288 — Miner companion creation and nurture parity (07/12/2026)

- Run the shared companion engine after normal and deferred Miner registration and include Miner in scheduled nurture. Apply the same default daily push quota and bounds as Worker; preserve explicit zero and existing paused registrations.
- Expose the daily quota and nurture status in Miner forms and scope manual nurture by repository kind. Retain cross-kind ownership checks, durable creation state, leases, per-repo limits and disabled Actions on companions.
- Keep Miner primary runtime repositories outside AI maintenance targets; companion work remains on registered companion repositories.
- Verify Miner/legacy creation, deferred operation, maintenance, quota pause/caps, cross-kind collisions and scope, provisioning, forms and responsive UI.

## 1.3.287 — Miner GitHub profile enrichment parity (07/12/2026)

- Run the shared profile enrichment after initial Miner registration in both normal and deferred-primary provisioning, including the legacy adViewer kind. Preserve deferred-activation and multi-station account guards.
- Preserve configured provider selection and non-fatal, sanitized profile warnings without undoing repository creation or registration.
- Verify Worker/Miner profile parity, post-registration ordering, failure boundaries, first-Miner updates, cross-kind account protection and GitHub profile rejection.

## 1.3.286 — Miner inactive schedule recovery (06/12/2026)

- Share the existing enable-then-heartbeat recovery between Worker and Miner repositories after Miner identity, configuration and operational workflow validation. Recover disabled_inactivity immediately, independent of force or the recorded heartbeat age.
- Preserve disabled_manually without mutations and report the Admin pause explicitly. Keep active Miner checks read-only; recovery does not dispatch, cancel runs or alter workflow source.
- Verify custom workflow filenames, new/existing heartbeat SHAs, normal/forced checks, identity/workflow guards, API failure boundaries and existing Worker behavior.

## 1.3.285 — Miner action description (06/12/2026)

- Correct the Run Miner tooltip left over from source-only CI and assert the operational description in the responsive UI fixture.

## 1.3.284 — Operational QRL miner on GitHub Actions (06/12/2026)

- Replace Miner source-check CI with one operational workflow: four-hour cron, manual dispatch, one active run, a 290-minute lifetime, bounded shutdown and guarded self-dispatch. Preserve existing registered workflow filenames.
- Publish a versioned miner runtime bundle during builds. Each run downloads the current runtime; the supervisor checks release version, repository revision and workflow state every minute, restarts for updates, and stops when disabled. Native XMRig receives no GitHub credentials.
- Dispatch newly provisioned Miner workflows and idle enabled Miner repositories after fleet deployment. Preserve active/queued runs and manual pauses, update controls and configuration messages, and retire recognized obsolete source-check workflows without touching unrelated source.
- Cover native launch, CPU/configuration limits, update and stop behavior, source staging, workflow controls, lifecycle, promotion and deployment.

## 1.3.283 — Miner wallet, pool and CPU configuration (06/12/2026)

- Add per-repository payout wallet, pool (default de.qrl.herominers.com:1166), and automatic or fixed CPU threads to Miner creation/editing. Validate QRL checksums, host/port syntax and 1–256 thread values before mutations; preserve legacy registrations and existing Worker forms.
- Persist the configuration through deferred creation, promotion and normal repository deployment. Generate qrl-miner/settings.json and load it in the standalone launcher, with nonempty local environment values taking precedence.
- Publish saved edits under the repository lease with identity checks, non-force commits and newer-edit protection. Retain desired settings on publication failure, expose an explicit retry, and detect repository/configuration mismatches during health checks. Applying changes on the mining host requires pulling source and restarting its miner.
- Verify create/edit/retry behavior, responsive form defaults and prefill, runtime defaults/overrides, staging, validation failures, repository identity, concurrent edits and existing Worker behavior. GitHub CI continues to run software checks only.

## 1.3.282 — Miner repository creation and standalone QRL runtime (06/12/2026)

- Add the complete Miner repository form, public/private choice, deferred creation, independent page size, editing, account-wide delete confirmation, repository checks and links to runtime instructions. Preserve cross-kind account fingerprints and existing worker behavior.
- Normalize legacy adViewer registrations to miner. Create clearly named QRL source repositories without HH3D WORKER_TOKEN secrets, AI profile changes or automatic companion commits. Include miner repositories in the existing visibility scheduler.
- Generate a standalone Linux x64 XMRig 6.27.0 launcher with pinned SHA-256 verification, QRL wallet checksum validation, quota-aware CPU settings, local statistics and signal forwarding. Wallet/pool/CPU settings live in the operator's local environment.
- Generate bounded GitHub CI that checks source syntax and runs configuration tests only. Native mining rejects the GitHub Actions environment. Manual CI enable/dispatch checks the exact software-test workflow and does not enroll miners in HH3D autoscaling.
- Publish miner source and CI through a separate deployment path, preserving unrelated files and Git history, refusing unmanaged directories or mismatched identities, and never dispatching or restarting mining during deployment.
- Verify offline UI flows, creation rollback/secret boundaries, production-style payload staging, legacy data, CI controls, source deployment and existing worker/visibility behavior.

## 1.3.281 — Miner repository tab (06/12/2026)

- Add the Miner tab to Kho GitHub with a filtered, read-only repository list, count, metadata and repository links.
- Restore selection from githubPanel=miner and legacy githubPurpose links. Clear legacy selection when switching tabs so refresh follows the selected tab.
- Cover empty and populated Miner views, keyboard navigation, URL restoration, absence of mutation controls, and responsive layouts in the offline UI fixture.

## 1.3.280 — Stable workflow endpoint (05/12/2026)

- Pin both workflow endpoints to the canonical domain; migrate existing workflow declarations without replacing project code or restarting runs. Use the same domain for new provisioning and future updates.
- Update the VM deployment hostname and cap runtime connection/download retries.

## 1.3.279 — OCI release retention (03/12/2026)

- Serialize backend promotion and rollback. After the new slot passes readiness and the public login responds, keep the two slot targets and remove superseded release directories. Skip directories referenced by a process or mount.

## 1.3.278 — Wedding Hall confirmation readiness (02/12/2026)

- The December 2 recording and matching public UI script/CSS show that wed2 creates a modal with zero parent opacity before its is-in transition. The engine's old visible probe could accept a sized child before its parent was visible. Reproduced with an offline Chromium regression.
- Poll the actual modal, action, heading, and exact 30 Tien Ngoc prompt for at most 3.5 seconds before marking the unique confirmation target. Reject unrelated actions and record the precise failed condition. Never retry a confirmation click.
- Retain both room types, existing quick-envelope flow, and hall reconciliation. Test thirteen scenarios and the saved-profile migration.

## 1.3.277 — Wedding Hall: both recorded room types (02/12/2026)

- Recording hy-su-duong-20261202-223549 confirms both Dao Lu and Hong Nhan enter the wed2 interface in embedded mode. Apply the recorded mode to both room types instead of only Dao Lu; retain legacy links without tdwf-open.
- Recognize the wed2 confirmation layer without assuming its parent, require one visible enabled confirmation and the exact 30 Tien Ngoc prompt, and verify that a real nonempty blessing fits the 200-character field.
- Test both recorded room endpoints via an isolated Chromium fixture, with no live requests or currency spending. Preserve the existing hall reconciliation, duplicate-spend guards and quick-envelope flow.

## 1.3.276 — Remove deferred GitHub registrations safely (02/12/2026)

- Include deferred registrations in the confirmation fingerprint and lock every registered row for the selected account.
- Remove deferred-only registrations locally without contacting GitHub or requiring a valid PAT; never delete a repository by its reserved name.
- Retain explicit confirmation, concurrent-change checks and existing remote repository identity protections. Report the actual number of removed registrations.

## 1.3.275 — Khoang Mach tier-selection recovery (01/12/2026)

- Recording khoang-mach-20261201-220818 confirms the semantic gold/silver/copper tier attributes and the selected-tab state; the old positional selector still matches after a successful manual selection, so the exact live cause of the ignored transition remains unproven.
- Select the visible configured tier, skip clicks when the correct grid is ready, and verify that the returned mine cards belong to that tier. Retry only tier selection up to three times; stop rather than enter the wrong mine when the grid remains invalid.
- Reuse the same guard after shop return. Preserve VIP/ordinary options, legacy UI, and existing claim and purchase gates. Real Chromium regression reproduces the previous timeout and covers eight selection scenarios without live traffic.

## 1.3.274 — Khoang Mach UI update for both account tiers (01/12/2026)

- Handle the roster opened automatically after entering a mine and recognize the new confirmation dialog.
- Re-identify current mine controls after purchasing; preserve configured bonus gates, daily quotas and legacy UI support.
- Read the post-claim countdown when available; otherwise revisit the new UI within three minutes while mining. Add targeted Chromium checks for both account tiers.

## 1.3.273 — Restore Vietnamese web journal (29/11/2026)

- Preserve original Vietnamese messages when reporting worker events to the web journal. Keep GitHub Actions console diagnostics and workflow files in English.
- Verify both logging destinations independently; do not rewrite existing journal history.

## 1.3.272 — English worker and workflow logs (29/11/2026)

- Translate worker debug output, quest status events, profile-script messages, and quest names at the logging boundary; preserve selectors, IDs, game-facing strings, and quest behavior.
- Translate GitHub Actions workflow comments, step labels, and shell messages without changing schedules, secrets, or deployment behavior.
- Add source-level regression coverage for profile-script outputs and include the translator in the packaged worker runtime.

## 1.3.271 — Hoang Vuc previous-round reward (29/11/2026)

- Recognize the recorded v2 claim seal and separate reward modal for VIP and ordinary accounts.
- Confirm credited reward tiles, close the dialog once, and wait for the next boss before reading attack/cooldown state. Never replay a request or claim twice in the same visit.
- Extend local browser regression coverage to 24 scenarios; preserve the legacy quest flow.

## 1.3.270 — Randomized GitHub profile locations (28/11/2026)

- Replace the generic Remote location on newly enriched GitHub profiles with a randomly selected city from a worldwide list spanning Asia, Africa, Europe, North and South America, and Oceania.
- Keep location selection server-side and independent from AI output; do not use or disclose the account owner's real location. Existing GitHub profiles remain untouched.
- Verify the chosen city is always from the curated list and the profile update still uses the configured AI provider without fallback.
## 1.3.269 — Admin Scheduler and workflow repository visibility (28/11/2026)

- Rename the Admin Quest tab to Scheduler, preserving old tab=quest links and existing quest schedules.
- Add an independent daily UTC+7 visibility schedule for registered workflow repositories across all GitHub stores. Multiple windows, overnight ranges and an inverse state outside the windows are validated; the schedule starts disabled.
- Require github_station.manage for schedule changes, preserve concurrent settings edits, and reconcile on the active backend every minute through a dedicated authenticated OCI timer.
- Check registered repository identity and workflow before a visibility-only GitHub update, verify the final state, isolate failures per repository and show the latest results in Scheduler.
- Cover timing boundaries, repository scope, permissions, safe persistence, retries and real-browser form interactions on desktop and mobile.

## 1.3.268 — Fishing basket via trusted Chromium input (26/11/2026)

- Authorize one basket control per tick and execute it using the existing guarded Chromium mouse click step. No synthetic DOM clicks for card selection, sale/release, rare-fish confirmation, auto-sale switch or basket controls.
- Record pending sale/release intent before dispatch; wait for the site's acknowledgement or inventory update before attempting further transactions. Confirm the basket has closed before advancing its check interval.
- Verify sale precedence, thresholds, rare confirmations, multi-selection, quota and interval behavior on Chromium with fixtures rejecting untrusted bag clicks.

## 1.3.267 — Hoang Vuc arena v2 for both tiers (26/11/2026)

- Follow the recorded hv2 seal: wait for arena loading, validate ready state and five remaining-attack pips, then click Xuất Chiêu once.
- Require exactly one fewer remaining attack and the post-hit cooldown or final-hit evidence; read the displayed timer and log observed damage/loot before closing the result. Uncertain responses are not replayed.
- Preserve the original Hoang Vuc reward, element and attack steps as a separate legacy-UI branch. The recording does not establish the v2 element-swap or end-of-boss reward interactions.
- Add 15 offline real-browser scenarios and retain the legacy daily-cap regression.

## 1.3.266 — Wedding room v2 for both account tiers (25/11/2026)

- Follow the recorded Tiên Duyên hall and wedding v2 room controls: choose an available template, send, verify the exact 30 Tiên Ngọc confirmation, and refresh the hall to verify the room's server-backed blessed state.
- Preserve the old Đạo Lữ/Hồng Nhan controls and the existing VIP quick gift / per-room gift flow. Skip already-blessed rooms and never infer success from a hidden/disabled button.
- Add offline real-browser cases for the recorded interface, both tiers, old UI, failed requests and price changes.

## 1.3.265 — Daily review of GitHub project source (25/11/2026)

- Bound source-maintenance decisions for both primary software projects and companion repositories to a maximum of 24 hours; creation decisions retain the existing seven-day limit.
- Reconsider previously saved repository waits longer than 24 hours and select due primary and companion work in a shared oldest-due queue.
- Retain per-repository daily commit caps, provider selection, source validation, protected workflow paths and the five-minute scheduler. Commit only meaningful source changes; a valid wait remains possible.

## 1.3.264 — Open the fishing basket before casting (24/11/2026)

- Open Giỏ cá through scoped browser input in both quest variants. A direct DOM click did not open the dialog on the live fishing HUD.
- Wait for the basket before checking the inventory; retain the same sale, release, and fishing limits.

## 1.3.263 — Confirm Tiên Giới fishing entry (24/11/2026)

- For both quest variants, use the scoped public room's Vào control through the browser, matching the observed manual route. Confirm the fishing UI before reporting a successful entry.
- Bound the join and lobby waits. When entry is not confirmed, retry eligible rooms or report the reason rather than waiting indefinitely.

## 1.3.262 — Tiên Giới fishing room recognition and recovery (23/11/2026)

- Select available rooms only from the current fishing lobby when the game labels its panels, for both VIP and normal quest variants.
- Wait for the fishing lake to load before issuing a cast; if a room stalls, leave it and temporarily try another open room. Keep existing access, sale and release rules.

## 1.3.261 — 24-hour timers and scoped quest schedule exemptions (21/11/2026)

- Use explicit zero-padded 24-hour controls in Admin Quest and Auto Scaling, with the same control for personal Auto timers while preserving seconds.
- Exempt authenticated personal workers and current admin owners from administrator quest windows; keep personal timers and unrelated quest access policies intact.
- Resolve exemptions from authenticated scope/current roles, preserve scoped legacy claims and activation safety, and reconsider obsolete schedule waits for exempt runs. A cooperative legacy role-revocation requeue preserves explicit user stops.
- Extend actual Chromium form-save coverage and focused policy/API/storage/job-transition regressions; validate both TypeScript targets and production build.

## 1.3.260 — Administrator quest availability windows (21/11/2026)

- Add /admin?tab=quest with a validated editor for daily UTC+7 windows, multiple intervals and overnight ranges across all 15 logical quests. VIP/free variants share policy; user switches and personal timers remain independent.
- Persist the global branch atomically. Serialize legacy claims against activation, preserve schedules during unrelated settings saves and refuse activation while unsupported jobs are still running instead of cancelling them.
- Send authoritative policy on worker claim and heartbeat. Evaluate time with a monotonic server clock, conservative request latency and bounded snapshot freshness; recheck queued starts and browser actions, stop only the restricted quest, and retain daily side-effect marks.
- Requeue at the next opening and revise schedule-specific waits after edits without bypassing daily quota. Add offline model, storage, API, worker/interpreter and Chromium admin regressions.

## 1.3.259 — Respect selected provider for GitHub profile enrichment (20/11/2026)

- Fix githubProfileEnrichment calling Ollama unconditionally even when githubNurture.provider is Reflection. Select the configured client without fallback and request JSON mode with enough output tokens for Reflection.
- Keep GitHub profile validation and the existing avatar notice; distinguish provider-generation errors from GitHub PATCH failures, and remove misleading Ollama labels in provisioning messages.
- Add an offline regression with injected settings/HTTP fixtures to verify Reflection endpoint, JSON output, GitHub PATCH fields and no fallback when Reflection keys are unavailable.

## 1.3.258 — Fishing first-start dialog and retry (16/11/2026)

- Revoke stale cast/entry markers before every early return so failed casts honor the five-second retry instead of clicking every tick.
- Dismiss only the observed weekly fishing-result information sheet before casting; preserve other dialogs. Shared controller covers VIP and ordinary fishing quests.
- Add browser regression cases for backoff, retry recovery, weekly results and unknown dialogs on web and PC controllers. Live dialog closure verified; full live catch remains blocked by game server loading.

## 1.3.257 — Remove privacy page and public links (15/11/2026)

- Delete /quyen-rieng-tu; remove footer and landing CTA links, unused translations and ad exclusion entries. Preserve the standalone copyright.
- Remove the sitemap entry and inaccurate policy references from landing/FAQ text and schema; keep old changelog history.
- Update AdSense, Adsterra and SEO verifications for the removed page without changing other ad integration.
- Removing a public privacy disclosure may affect advertising-provider cookie/privacy obligations; review compliance separately.

## 1.3.256 — VIP Sect Trial flow follows 15/11/2026 recording (15/11/2026)

- Based on the 20.32-second local VIP Thí Luyện Tông Môn video, recorded DOM states and HTTP request/response evidence in thi-luyen-tong-mon-20261115-004159; recording network.json contains private session headers, so none are committed.
- Remove the stale Nhiệm Vụ Hằng Ngày hub preflight from VIP only: navigate straight to /thi-luyen-tong-mon-hh3d/?nv_embed=1 and check #tlPage[data-state], #tlLeft, #tlScroll and #tlClock. The ordinary-tier flow remains unchanged.
- Only click a visible scroll when the page is ready. Require cooldown or done confirmation after the click (the game displays rewards during a short animation); treat cooldown as a revisit, done as daily exhaustion and locked as deferred, not daily-capped.
- The captured VIP POST successfully granted 68 Tinh Thạch, reduced the daily count from 3 to 2 and a separate cooldown request returned 07:26. Use the visible real clock, with a 450-second fallback, rather than the old 30-minute ordinary-tier assumption.
- Add local real-browser tests using isolated HTTP fixtures for successful opening, final daily turn, cooldown, done, locked and rejected server responses. No live HH3D account was used in tests.
- PC source has a separate VIP definition and a targeted migration of existing saved VIP profiles, preserving all switches, user options and other quest definitions.

## 1.3.255 — Reuse ordinary quest flows for six VIP daily activities (14/11/2026)

- Replace the VIP step trees with copies of the existing ordinary-tier flow for Điểm Danh, Phúc Lợi Đường, Thí Luyện Tông Môn, Vòng Quay Phúc Vận and Tế Lễ Tông Môn. Phần Thưởng Hoạt Động already uses identical steps in both tiers; retain this exact behavior.
- Copy each ordinary quest's own-page route and fallback cooldown as well, so quest selection and worker concurrency lanes match the actions actually performed. Retain the original VIP quest IDs, tier restrictions, user-enabled states, options, notes and order, and do not alter any ordinary or unrelated quest definition.
- Web default profile remains on schema 93, retains exact JSON formatting and all 29 quest definitions. Add deterministic deep flow parity verification with critical dedicated-page selectors.
- PC locally mirrors the same ordinary steps for these six VIP quests in both new defaults and persisted profiles, including a narrow load-time migration that saves corrections without resetting custom user toggles or unrelated in-progress PC work.
- Release using systemd/Caddy blue/green and distribute the updated Web runtime to registered GitHub worker repositories without canceling active runs.

## 1.3.254 — Release-version correction for Chromium CI DNS recovery (12/11/2026)

- Correct the release bookkeeping after the same-version OCI deployment of 1.3.253: every new production release must have a distinct version, matching package.json, package-lock.json, the user-facing release notes and this technical changelog.
- Include Chromium installer hotfix b2c7e57: the canonical Tông Môn GitHub Actions workflow downloads the browser revision pinned by the bundled playwright-core without invoking apt-get/Ubuntu mirrors, retries bounded download failures and smoke-tests actual headless Chromium before claiming any jobs.
- Preserve the v1.3.252 hook diagnostics and v1.3.253 multi-fishing-spot functionality already running on OCI. Retain native systemd/Caddy blue/green slots, without Docker or cancellation of ongoing worker actions.
- GitHub worker workflows were already synchronized 8/8 separately; do not redeploy or restart those jobs as part of this Web release.

## 1.3.253 — Multiple selected fishing spots (10/11/2026)

- Replace the single Điểm câu dropdown with four checkboxes, retaining at least one selection. A single selected habitat stays fixed; multiple selections are sampled uniformly before each cast, only within that set.
- Persist all selected values through the form, configuration schema and both fishing quest profiles. Read old single-spot configurations as one selection and old random configurations as all four, without a separate random option.
- Preserve active Cá Săn targeting, trusted habitat selection and failed-selection safety. Add configuration round-trip, real action, worker subset-randomization and browser UI regressions.
- OCI release scope: application and downloadable worker bundle only. Do not start a worker on OCI, push GitHub, or interrupt running home workers; they receive the update at their normal restart/update.

## 1.3.252 — Bounded fishing hook-click diagnostics (10/11/2026)

- Record sanitized chronological Playwright actionability reasons and fixed-schema button bounds, styles and hit-test evidence when a trusted hook click fails. Preserve the original failed result without retrying or changing fishing behavior; the intermittent failure cause remains unconfirmed.
- Keep at most four local JSON/PNG pairs in diagnostics/fishing, one capture per minute across sessions, with 96 KB image and 800 ms caller budgets. Crop and mask screenshots, discard images on navigation or unsafe generated/shadow/media content, and isolate stalled capture work without interrupting the quest.
- Add offline regressions for real blocked clicks, sensitive-pixel masking, generated/shadow visuals, navigation races, hostile observation data, grouped call logs, fixed retention, closed pages, disk errors and hung reads/screenshots. Types, build, packaging and existing fishing checks pass.
- Release the application and downloadable worker bundle to OCI only. Do not start a worker on OCI, push GitHub, or interrupt currently running home workers. Existing workers gain the diagnostics after their normal update/restart.

## 1.3.251 — Independent user-tag expiry and viewport edit dialog (07/11/2026)

- Add optional per-tag deadlines, defaulting existing and newly selected tags to unlimited. Store UTC instants and display the admin date/time controls explicitly in Vietnam time (UTC+7), independent of browser timezone. Keep expired assignments available for renewal and remove stale deadlines when tags are removed.
- Filter expired labels on user reads and enforce VIP fishing expiry at server and worker boundaries, with safe checks inside long-running fishing. Keep administrator role privileges independent of decorative tag expiry.
- Replace the table-contained fixed overlay with a native top-layer dialog. The card backdrop-filter no longer anchors the dialog to a long table. Bound dialog height, scroll contents internally, trap focus, restore focus/scroll, and support Escape/Cancel. Preserve edits after failed saves instead of native action-form reset.
- Add isolated service/action/worker regressions and real React browser checks covering 100 rows, scrolled tables, 1440/390/320px viewports, independent deadlines, timezone conversion, unlimited reset, expiry renewal, failed saves and dismissal. Release locally plus OCI, without GitHub pushes or interrupting active jobs.
- Apply additive migration 0035 against the VM shared database before building the new release; old labels remain unlimited. Include the live expiry gate in the downloadable worker bundle. Already-running old workers acquire in-flight expiry enforcement only after their normal update/restart; do not stop them for this release.
- Verification: targeted expiry, fishing-access, worker and browser tests, both typechecks and production build pass. The broad engine smoke run still reproduces the pre-existing check-in and Bi Canh failures recorded in 1.3.248; it was stopped after 245 seconds and is not claimed as passing. Worker self-update checks pass 51/51; worker-env retains its unrelated Oracle proxy-fallback assertion failure in unchanged setup/test files.

## 1.3.250 — Allow fishing for admins and VIP-tagged users (07/11/2026)

- Replace the fishing row hint with the exact requested text, “Chỉ dành cho các user VIP”. Enable its checkbox and options only for web users with an existing administrator role or a whole VIP tag (case/outer whitespace insensitive), not merely a VIP game account.
- Derive UI access from the authenticated user. Recheck the current database user during config saves and the current job owner for both personal and sect worker claims, so forged requests or old snapshots cannot bypass access after a tag is removed. Existing in-flight jobs are not interrupted.
- Explain a denied fishing toggle separately from the Maze-cap policy. Add isolated tests of the real config action, worker POST, dashboard and rendered controls for administrators, VIP membership, missing users, tag changes and forged access fields.
- Keep this release local plus OCI; do not push GitHub or redeploy/cancel running workers.

## 1.3.249 — Remove fishing option helper notes (07/11/2026)

- Remove only the three explanatory notes below the sale interval, release threshold and release interval inputs shown in the user's screenshots.
- Preserve option labels, input attributes, stored values and fishing behavior. Keep the release local plus OCI, without GitHub pushes or worker deployment.

## 1.3.248 — Daily sale allowance and opt-in fish release (07/11/2026)

- Manual Chrome capture shows a successful response can reject every requested sale with sold:[], stop:cap and total:0. A +4 fish cannot fit the remaining allowance 1 even while the displayed total is 999/1000. Correlate passive bag/sell/release acknowledgements and deliver only sanitized summaries to the controller.
- Apply the remaining sale allowance before selecting fish, prefer sales for overlapping thresholds, and handle cap receipts without the misleading unconfirmed-sale timeout. Reopen blocked full baskets after backoff so renewed allowance can be learned; discard stale receipts and refresh inventory after reconnect.
- Add releaseBelow (0–30, default 0/off) and releaseEveryCasts (1–10000, default 5) to schema, form parsing, shared dashboard and both quest profiles. Count accepted casts independently, inspect before first cast and handle near/full baskets early. Never release unknown or above-threshold fish, and never release the pending catch directly.
- Use the captured Thả về hồ control; revalidate rare-fish confirmation and wait for inventory acknowledgement without duplicate submission. Journal only server-confirmed release counts and known ngư lực, without invented sale proceeds.
- Add focused regressions for unchanged cap rejection, known allowance/reset, opt-in release, overlap priority, rare confirmation, cadence, unknown fish, unresolved responses, reconnect queue invalidation and full-basket recovery. Preserve the no-GitHub-push deployment restriction.
- All 18 fishing checks, application/scripts typechecks and production build pass. The aggregate smoke was stopped after 412 seconds after reproducing the already documented check-in and boss-hub fixture failures; it is not claimed green.

## 1.3.247 — Configure casts between basket sales (07/11/2026)

- Complete the requested sale interval setting omitted from 1.3.246: sellEveryCasts accepts 1–10000 with a legacy-compatible default of 5 through the shared form, server validation, both quest profiles and worker runtime.
- Process the basket before the first automated cast. A missing or delayed opener cannot mark the first basket check complete. Later checks count accepted casts since the last processed basket and wait for idle after the current result, rather than interrupting a fight or using a global modulo.
- Disable the game's immediate star-based auto-sale so it cannot bypass the selected interval or ngư lực threshold. Near/full baskets may sell early to free space, then start a fresh interval; protected fish and daily-cap safety remain unchanged.
- Add isolated real-browser integration from config through profile, engine and session for n=1, n=2, legacy n=5, full-basket overrides, interval reset after an early sale, and delayed/missing initial basket opening. Update the existing worker fixture to model its required initial basket check.

## 1.3.246 — Reliable basket sales and selectable fishing habitats (07/11/2026)

- Passive capture of the user's manual sale proved that rare fish need a second confirmation click. Revalidate threshold-safe selections, handle immediate or delayed confirmation, and wait for an inventory change instead of resubmitting while the sale is pending. Selection changes alone are not a receipt.
- Wait for basket data before judging it empty. Reopen a full basket even without another successful cast, open the basket from the pending-fish dialog, and retain fish with a clear retry when daily buying capacity or the configured threshold prevents freeing space. Close only the inspected basket sheet.
- Add a fishing habitat config across dashboard, server schema/actions and both quest profiles: Bờ nông, Bãi sen, Giữa hồ, Dưới cầu đá, or a uniformly random habitat for each cast. Existing configs default to Giữa hồ; active Cá Săn keeps the current aim.
- Recheck readiness immediately before trusted pointer input and Space fallback, without resampling a random habitat. Late dialogs, spectators, loading and accepted casts cannot trigger an unsafe duplicate input.
- Add real-browser sale regressions and extend habitat/config/cast tests. All 13 fishing checks plus application and script typechecks pass. The old aggregate smoke's Điểm Danh and hub-only Bí Cảnh expectations predate existing game/profile changes; their identical failures are recorded in 06/11 baseline logs.

## 1.3.245 — Catch details and requested ngư lực labels (07/11/2026)

- Follow the user's explicit journal terminology: label each fish's observed +N as ngư lực, and reserve Linh Thạch for confirmed sale proceeds. The underlying game field remains price; no separate power value is invented.
- Trace the user's manual Chrome catches: catch omits price, while bag.got identifies the newly stored fish. Read the regular basket once and match that exact ID plus species/measurements, including the captured Ngân Lý +4 without a previous basket snapshot. When the ID is absent, require an unambiguous new ID against the previous snapshot. Also use same-fight immediate auto-sale and pending-fish details. Unknown or ambiguous values stay explicit.
- Log non-fish catches by name as vật phẩm, including the captured Đèn hoa đăng and Trúc thư. Do not read the fish basket or assign a fish classification to them.
- Keep detail-only basket inspection separate from sale controls: hold the controller while reading, do not select/sell fish or toggle settings, preserve existing panels, and close only the panel opened for this read. Preserve existing sale thresholds and server-confirmed receipt totals.
- Add regressions for stale/ambiguous fish, same-batch pending data, delayed/failed basket loads, hidden launcher panels and a complete session/UI/WebSocket acknowledgement path.

## 1.3.244 — Detailed, server-confirmed fishing receipts (07/11/2026)

- Resolve exact caught species and variant names from the 398-entry live game catalog. Record the catch price only when supplied by the server; unknown future names and missing values stay explicit rather than invented.
- Passively correlate Socket.IO bag/sell/settle requests and acknowledgements. Group only sold IDs by their observed price and use the server's transaction total, including partial sales, automatic sales and full-basket settlement. Clear receipt state on reconnect and suppress repeated acknowledgements.
- Remove the premature sale-success message at button click. Preserve all fishing controls, sale selection rules and thresholds.
- Verified in the user's current Chrome: the card's +N is item.price in Linh Thạch, not a separate ngư lực field. Use the accurate price label in these new logs. Sources: /game/assets/chunks/fish-TLBXRWCJ.js and chunk-QZZBBVNM.js at hoathinh3d.pw.
- Add a real Chromium/WebSocket regression covering fish variants, missing metadata, foreign catches, binary frames, pending/failed/partial sale receipts, actual totals, duplicates, auto-sale and reconnects.

## 1.3.243 — Select the middle-lake fishing habitat (07/11/2026)

- Before a normal cast, use trusted clicks on the official Điểm câu → Giữa hồ controls and require the visible selection and sheet dismissal before casting. The game calculates a legal target for the current seat; no guessed screen/world coordinate or unproven within-habitat hotspot.
- Reuse the selected habitat on later casts. Preserve the current aim during an active Cá Săn announcement; an upcoming-hunt countdown does not suppress normal optimization. Do not add special-hunt control.
- Keep legacy aim when the spot UI is unavailable. Refuse casts behind unrelated sheets, while spectating/non-idle, or after rejected/unconfirmed selections; close only the spot sheet opened by the driver before retry. Preserve cast/hook/reel timing, sale thresholds and limits.
- Real Chromium regression was red on the old worker (cast at Ven bờ), then green for trusted selection, delayed confirmation, repeat casts, hunt handling, unavailable controls, rejection and overlay safety.

## 1.3.242 — Simplify the fishing quest journal (07/11/2026)

- Replace technical journal entries with short Vietnamese cast, catch, escape, bag and retry messages. Keep catch confirmation scoped to the authenticated player and emit an escape message once per active fight.
- Keep controller timing, samples, overlap and progress summaries in debug output instead of the player journal. Do not change fishing input, controller math, limits, sale thresholds or retry timing.
- Extend real Chromium/WebSocket and full-profile regressions to check concise results, duplicate suppression and retained diagnostic evidence.

## 1.3.241 — Respect unfinished quest cooldowns (07/11/2026)

- Replace the unconditional completed-cycle one-hour floor with per-quest eligibility: unfinished daily quests use their own cooldown; capped daily fallback timers cannot win; monthly welfare checks remain runnable.
- Recheck exhausted Bí Cảnh hourly without adding a daily ledger entry. Inspect exhaustion immediately after the last attack so a fresh boss on a later visit restores the actual attack timer. Keep the existing five-minute summon-state retry.
- Hỷ Sự contributes its existing timer outside hub/hourly floors. Preserve the shared earliest-wake job architecture and explicit clock schedules.
- Add pure scheduler cases plus real Chromium regressions for both boss tiers through last hit, exhausted boss, summon wait, and a new boss.

## 1.3.240 — Attach files in the floating conversation dock (06/11/2026)

- Add a shared file picker and external drag/drop flow for private and public-room composers. Stage up to six files, 8 MB each, with upload state, image/file previews, removal, retry, and attachment-only messages. Preserve failed-send drafts and cancel unfinished uploads when switching conversations.
- Store private attachment bytes separately on the OCI backend and serve them through authenticated participant-only routes. Validate upload ownership and recipient at send time; recipient access starts only after the message is sent. Public-room media storage and purge remain unchanged.
- Preserve legacy text-only direct messages and show attachment names in recent-conversation previews. Reject unsafe file links at upload/send/render boundaries.
- Add isolated Mongo authorization tests and real React/Chromium interaction regressions for picker/drop, file limits, failure/retry, repeat selection, draft reset and compact mobile layout.

## 1.3.239 — Match fishing ruler edges and measure every fight (06/11/2026)

- Manual capture confirms the right force interval must contain the fish; the left circle is accumulated catch progress. Keep aiming for the fish center with predictive hold/release control, not a copied fixed tapping rhythm.
- Match the public client's boundary velocity correction. Position clamping alone retained outward momentum and mispredicted the rebound near either end of the ruler. Both edge regressions failed before the correction and pass after it.
- Record a bounded, credential-free summary at each private escape or authenticated-self catch: controller entry/delay, valid snapshot count, overlap fraction, and peak progress. This distinguishes missing controller entry from poor tracking without recording packets or player IDs.
- Add a real Playwright/local WebSocket regression through the loaded fishing profile, quest engine, and session for three consecutive cast/hook/reel cycles. It proves routing and trusted input, not live catch physics or a production success-rate improvement.

## 1.3.238 — Use real Playwright frame envelopes and select launcher Games tab (06/11/2026)

- The worker fed Playwright's `{payload: string | Buffer}` frame event wrapper into the wire parser. Every real gauge was rejected as `[object Object]`, so the reel loop never held the mouse. Unwrap both received and sent frames. Prior raw-string mocks and the native Space harness bypassed this boundary and did not establish worker end-to-end success.
- A real Chromium plus local WebSocket regression reproduced valid incoming text/binary frames with zero trusted holds before the fix. It also covers outgoing cast acknowledgment, duplicate fallback prevention, and authenticated-self catch evidence. Update older mocks to the real envelope contract.
- The Tiên Giới launcher defaults to recruitment when adverts exist. Its fishing entry remains hidden behind the Games tab; select `.rc-tab[data-t="games"]` before looking for Câu Cá. A real DOM fixture reproduced the missed-tab failure before the fix.
- Log bounded reel summaries and only server catch events matching the authenticated player's ID within an active fight. Do not log full packets, credentials or IDs; ignore other players and duplicate/late catch events. Keep controller math, sales thresholds and cast limits unchanged.

## 1.3.237 — Reset fishing telemetry at authoritative fight boundaries (06/11/2026)

- A short previous fight or a late first snapshot could poison the next fight's clock baseline: every new gauge was rejected as out of order or stale, leaving the controller releasing continuously. Reset telemetry on the game's private reel/escaped events, including ordered g:evts batches, rather than relying only on a t < 0.4 heuristic.
- Reset on the current Socket.IO connection's creation/close and ignore obsolete socket frames or close events. Ignore other players' broadcast status/catch events; special hunts do not reuse the normal bar servo. Keep controller math, trusted input and quest options unchanged.
- Preserve sanitized failed and successful live captures as regression fixtures. Tests cover consecutive fights, terminal events, delayed packets, batches and reconnection ownership.
- Verified a real Cua Vang catch in the user's existing logged-in Chrome using the actual telemetry/servo modules and trusted native Space holds. Server progress reached 1.000 at 3.564 seconds, the catch matched authenticated self identity, and the bag increased from 11/30 to 12/30. This confirms one normal catch, not every fish or special hunt.
- Seven focused fishing checks and both TypeScript checks passed. The local production build passed with webpack; default Turbopack reported an unrelated generated Google-font import failure. The broad smoke suite is not claimed green.

## 1.3.236 — Keep fishing ticks responsive before reel phase (06/11/2026)

- The fishing profile invokes fishingReel on every tick. Its reel-only locator previously waited for Playwright's default 30-second timeout during idle, loading, wait and bite phases, blocking the controller from checking the brief hook window.
- Check the current reel phase without locator auto-wait; return immediately when not reeling. Bound the subsequent bounding-box lookup to 150ms in case the phase ends between checks. Preserve native input, telemetry, servo behavior and quest options.
- Add a real-Playwright regression covering missing, idle, loading, wait and bite states. It failed at 910ms with the test timeout reduced to 900ms, then passed after the fix; measured idle/wait/bite probes took 7/2/4ms.
- All seven fishing checks, both TypeScript checks and production build passed. The broad smoke suite was stopped after 327 seconds and was not green: existing ordering/schema expectations and check-in/boss-hub cases failed. Live Chrome accepted cast, bite and hook into reel; a successful catch was not verified.

## 1.3.235 — Restore 1-hour cooldown after finishing a full quest round (06/11/2026)

- Fixed the live 06/11 report: after "Đi hết một vòng — 6 nhiệm vụ thuận lợi", worker cooldown could be about 7 minutes because completed-cycle scheduling reused the shortest per-quest cooldown and removed the earlier 10-minute daily floor once daily quests were capped.
- A fully traversed Web/GitHub worker round now has a minimum 3,600-second rest (plus 0–25 seconds of existing jitter). Longer genuine per-quest cooldowns still win; individual quest timer metadata is not rewritten.
- Keep special paths separate: an unfinished or blocked round uses its original recovery; daily reset and explicitly configured quest-clock activation times retain their dedicated scheduling behavior; Thu Đàn / restart_after_stop remain unchanged.
- Applied the same completed-board minimum to the local PC CooldownPlanner (not included in the Web commit). Tests guard 7-minute, 1-hour, 2-hour, failed, empty and jitter conditions, plus the call-site at the end of runCycle.
- The existing local integration DB lacks game_accounts.worker_pref_override and cannot run all integration verifiers; do not auto-migrate production as part of this fix.

## 1.3.234 — Enter Tiên Giới before fishing, reject background input (05/11/2026)

- Reproduced the screenshot issue on the live game: the full-screen preload gate displays Vào Ngay while the hub and Trò chơi menu have already been mounted behind it. The fishing controller was calling synthetic DOM click on background controls without ever entering through the official gate.
- REA-analyzed preload-gate-O4IU7EXX.js: its pl-go button binds onclick to enter(); the game's displayed gate disappears only after entry. Verified on the actual page by activating the button and checking the overlay's removal.
- VIP and normal fishing now detect the visible preload gate, mark its Vào Ngay control, perform a trusted Playwright click and wait for the actual overlay to disappear before interacting with the fishing game or inventory. Loading gates without an actionable button stay in a diagnostic wait state.
- Add safety checks in native cast and reel drivers: never bypass the loader using Space while real mouse reel input remains obstructed. Clear stale retry backoff after successful cast to avoid missing the bite window.
- Reproduce with Playwright fixtures for gateway blocking, game entry, click order and protected fishing input. Mirror logic into the local PC client without incorporating unrelated work. Production fish-catching remains to be proven by a real worker session.

## 1.3.233 — REA-backed fishing cast and hook input recovery (05/11/2026)

- Analyzed current Tiên Giới fishing JavaScript plus four dependencies with REA: 63,124 AST nodes, 434 findings. Confirmed trusted pointerdown/up, selected spot guard, outgoing g:act cast, and built-in Space key fallback.
- Web/GitHub workers now emit trusted mouse events, observe the real transition to wait/bite/reel and try Space only if the pointer event produced no game cast. Do not forge network messages.
- Only a confirmed cast sets pendingCast. Previously it was set when an optional click had merely been requested, creating false 12s idle timeouts. Report concrete input/transition failures and retry with short backoff.
- Skip generic 700–1800ms human delay for just the two fishing quests: the hook window can be brief. All other quest input delays stay unchanged.
- Add browser test coverage for pointer cast, Space fallback, no-ack recovery and hook timing; patch equivalent PC local input flow. Catching a real fish after deployment still requires observation.

## 1.3.232 — Câu Cá: đọc g:snap nén trong Tiên Giới (05/11/2026)

- Capture thao tác tay qua Chrome MCP: 530 g:snap, 66 g:input và 12 g:act. Game đã đổi g:snap từ object sang mảng v3 có mã -3.
- Giải mã đúng đồng hồ, tâm thanh lực, vị trí/vận tốc cá, tiến độ, và vùng hợp lệ; giữ hỗ trợ gói cũ, từ chối phiên bản lạ hoặc số không hợp lệ.
- Khắc phục bộ điều khiển giữ/thả chuột thật không nhận dữ liệu từ game; có bản vá tương ứng cho PC. Giữ nguyên quyền admin, VIP/thường, logic thoát và chống lag.
- Test Playwright servo bằng frame thật từ capture; chưa xác minh khôi lỗi đã bắt cá trên server live sau phát hành.

## 1.3.231 — Randomize GitHub worker auto-scaling transitions (05/11/2026)

- Select random *eligible* active workflows for scale-in and random eligible inactive workflows for scale-out using unbiased Fisher-Yates sampling, instead of always choosing the earliest registered stations.
- Keep existing active workers when the target is unchanged or scaling out: a minute-by-minute reconcile must not swap runners solely to get a different random sample.
- Respect explicit manual pauses and manual-run priority holds. Account for already-active held workflows when calculating extra capacity, so a randomized sample cannot over-provision capacity due to omitted priority.
- Retain graceful draining before GitHub disable, original cooldowns, safety checks and no cancellation of in-progress jobs. Add deterministic injected-RNG regression tests for both directions, retained capacity, paused workers and holds.

## 1.3.230 — Run sect hidden realm on every worker cycle (02/11/2026)

- Both VIP and free Bí Cảnh Tông Môn use the dedicated boss page each worker cycle. Stop using the VIP hub quick-attack button and remove hub navigation from the raid scripts.
- Remove both tiers from the worker's persisted daily_done quota filter. Legacy daily marks do not prevent later boss reward claims, 50 TT contribution, or a newly summoned boss.
- Preserve the game's true five-attack daily limit and cooldown, but keep checking rewards and summoning states on subsequent cycles. Ignore legacy quest timer gates for Bí Cảnh and hide their inactive schedule option.
- Cover the 02/11 recording's claim/donation acknowledgements and both tier flows with npm run verify:bi-canh. No worker is run on OCI.

## 1.3.229 — Preserve quest form changes after saving (31/10/2026)

- Fix React 19 form-action automatic reset on Admin/Auto Quest Config: after a successful save, uncontrolled inputs previously reverted to their initial defaults until the page was refreshed.
- Prevent the default native submit, capture all FormData (including hidden VIP/free tabs), and dispatch the existing useActionState server action in startTransition. Preserve dirty values, validation feedback, the pending state, and single-submit behavior.
- Add a Chromium/Chrome React 19 regression for controlled and uncontrolled checkboxes, visible and hidden fields, and duplicate submissions. The backend validation/policy and DB storage remain unchanged.
## 1.3.228 — Bulk stop active jobs after N claimed cycles (29/10/2026)

- In Admin / Bảo trì / Tên Miền Game add an independent bulk-stop form with an integer threshold N between 1 and 1,000,000. The counter is the same attempts number labeled vòng on the Hàng Đợi board.
- Authorized Admin roles with job.force_stop can request one atomic cross-user stop of all queued/running jobs whose attempts >= N. Queued jobs stop immediately; running jobs enter stopping and finish at the worker's next safe point. Already stopping and terminal jobs are untouched.
- Clear restart_after_stop so a daily-reset marker never resurrects a manually stopped job. Keep historical jobs, account data, and per-job audit records; notify affected owners without running any worker on OCI.
- Guard the action on the server and in the UI, require explicit confirmation, provide success counts, and add non-destructive regression tests. Deployment does not trigger a bulk stop.
## 1.3.227 — Allow Run workflow when Scheduler has disabled the repository (28/10/2026)

- Reproduced on OCI: scheduler mode has 2 active and 5 disabled_manually GitHub worker workflows, but manualDisabledSlugs is empty. GitHub reports disabled_manually for the scheduler API's own disables, so it does not mean the operator explicitly paused a repo.
- Run workflow now stays enabled for all eligible, unpaused registered workers. For scheduler-disabled workflows it displays Bật & chạy, checks GitHub state, enables with the encrypted PAT, dispatches through the existing guarded manual runner, and persists the state.
- Hold explicitly enabled/manual-run workflows in autoscale priority for up to six hours so the next scheduler tick cannot disable their runner before it starts. The priority is additive only when outside the baseline selection; unrelated active runners are retained. Explicit Admin pauses remain protected.
- The separate toggle shows Bật workflow for any disabled workflow, rather than misleadingly showing Tắt workflow. Status labels no longer misattribute a scheduler-issued disable to an Admin click.
- Mock API + pure regression tests verify enable/dispatch order, paused-worker rejection, capacity preservation, and expiration. No GitHub run is automatically dispatched as part of deployment.
## 1.3.226 — Per-repository disable/enable GitHub workflow controls (28/10/2026)

- Provide Tắt workflow / Bật workflow controls beside Run workflow for each registered GitHub worker repo.
- Gate changes with github_station.manage, reuse the encrypted PAT only inside the server, confirm GitHub state, then use its official PUT enable/disable API; no cancel or force-cancel is issued.
- Persist explicit manualDisabledSlugs and exclude paused repos from every autoscaling mode, including when their count leaves fewer than minWorkers eligible. Lock against the minute autoscale scheduler so the user action is not immediately reversed.
- On manual disable, mark the worker ID as draining. The worker finishes in-flight work but accepts no new jobs, even if autoscaling itself is disabled. Bật workflow removes the persistent pause and permits future scaling.
- Add isolated GitHub API and state/guard regression tests; never expose PAT in a response and never run any worker on OCI.
## 1.3.225 — Manual Run workflow button on each GitHub station (28/10/2026)

- Add a per-station Run workflow button to Admin / Kho GitHub, gated by the existing github_station.manage permission and never disclosing stored encrypted PAT.
- The server action decrypts only the matching station PAT and calls GitHub Actions workflow_dispatch using the repository default branch.
- Manual run bypasses old GitHub queued runs, unlike dynamic autoscale; it refuses disabled/deferred stations, active/waiting runs and queued runs created in the last 60 seconds to avoid accidental duplicate dispatch.
- Show GitHub HTTP confirmation and a link to a newly observed run ID (or the workflow Actions page while GitHub is still indexing).
- Test with a fake GitHub API: queued bypass, active-run guard, cooldown and secret boundary. No worker runs on OCI.
## 1.3.224 — Surface externally stuck GitHub queues in Admin (28/10/2026)

- Real production test confirmed that five GitHub workflow runs were queued for hours with no jobs, and GitHub returned HTTP 409 to both normal cancellation and force cancellation.
- Record a persistent, actionable autoscaler error while a selected GitHub repository remains queued for over thirty minutes without a live runner. Previously, the next successful no-op reconciliation cleared the error and misleadingly appeared healthy.
- Continue checking every minute and maintain previous no-job/no-live-run guardrails. Do not rewrite workflow concurrency groups, because old runs could later resume and duplicate worker IDs.
- GitHub Support is required to clear externally stuck/out-of-sync Actions runs if neither cancellation endpoint works.
## 1.3.223 — GitHub Actions force-cancel fallback on HTTP 409 (28/10/2026)

- Production revealed all five zero-job, multi-hour queued Actions runs return HTTP 409 when the standard cancel API is used.
- Per official GitHub API documentation, retry only those verified non-started runs with `POST /actions/runs/{run_id}/force-cancel` after ordinary cancel returns HTTP 409.
- Never force-cancel an executing run or any run that has created GitHub jobs; preserve per-repository one-hour recovery throttle.
- If force-cancel also fails with 409, the out-of-sync queue is an external GitHub Actions issue and requires GitHub Support; surface the error instead of fabricating online capacity.
## 1.3.222 — Gracefully recover GitHub Actions queues and allow zero Scale-In cooldown (28/10/2026)

- Dynamic scaling still counts only immediately eligible queued jobs and fresh running jobs; jobs on cooldown remain excluded.
- Set `downscaleCooldownMinutes` minimum to 0 in Zod validation and Admin input, retaining the existing default of 30 minutes and each user's saved value until edited.
- The scaler no longer equates an enabled workflow with a provisioned runner: detect a GitHub dispatch stuck queued for over 30 minutes while no worker is online, no GitHub job has started, and there is no other active run. Ask GitHub to cancel this not-started run and re-dispatch only after cancellation is observed.
- Bound recovery to once per hour per repo in persisted control-plane settings, never cancel running jobs, and report GitHub cancellation errors instead of blocking recovery in other repositories.
- This cannot bypass external GitHub Actions account limits or platform outages.
## 1.3.221 — Fix GitHub new-repository provisioning payload (27/10/2026)

- Root cause: after GitHub Actions self-dispatch was changed to use `$wf_file` inferred from `GITHUB_WORKFLOW_REF`, `renderWorkflow()` still required the old literal `linh-su.yml/dispatches` text. Local preflight classified the template mismatch as `payload_unavailable` before any GitHub repo creation.
- Support both legacy literal self-dispatch and current dynamic self-dispatch, while rejecting ambiguous/missing target markers and retaining exact public identity and endpoint checks.
- Add production-style helper regression tests, including custom workflow filename and gitless release source; no token or repository creation needed.
## 1.3.220 — Cooperative graceful scale-in for active GitHub workers (27/10/2026)

- Persist a worker drain allow-list tied to each registered GitHub worker ID, including already-disabled workflows whose existing runners are still online.
- Stop assigning new jobs to these GitHub operators; respond to their next claim with `drain=true`, while leaving job heartbeat/event/complete fully functional.
- Worker runtime drains its in-flight jobs and exits itself (does not cancel the GitHub Actions run); an active scale-out clears drain markers before reenabling workflows.
- Preserve Min/Max, job cooldown exclusions, and the 10-minute scale-in hysteresis. Private PC workers are never placed on the drain list.
- Admin displays the number of marked workers; unit and source regression tests cover drain identities and the worker protocol.
## 1.3.219 — Dynamic: exclude job cooldown completely (27/10/2026)

- Scale solely on queued jobs ready for an immediate claim (`status=queued AND next_run_at<=now()`) and fresh running jobs eligible for sect GitHub workers.
- Do not include future-scheduled jobs in demand, even those due within the next ten minutes; remove rolling peak forecasting.
- Keep Min/Max, jobs-per-workflow, scale-in cooldown, and serialized GitHub Actions reconciliation unchanged. Job cooldown and scale-in cooldown are different concepts.
- Update Admin explanation and add regression tests asserting job cooldown is never included.
## 1.3.218 — Dynamic: scale on predicted overlap, not entire queue (27/10/2026)

- Forecast GitHub worker capacity using jobs eligible for sect workers only. Jobs pinned to personal PC workers no longer inflate GitHub demand.
- Look ahead 10 minutes but count the peak demand in rolling 3-minute windows, plus overdue and fresh running work. Confirmed recent job cycles had median 40 seconds and p90 around 182 seconds.
- Keep shared Min, Max and scale-in cooldown unchanged. Scheduled jobs far in the future never contribute; a substantial imminent burst still prevents premature scale-in.
- Report both the scheduled 10-minute total and the predicted peak in cron responses, so operators can explain why scale-in did or did not occur. Existing GitHub Actions runs are never cancelled.
## 1.3.217 — Scale Out: actual GitHub runs and 10-minute demand (27/10/2026)

- Dynamic includes jobs due in the next ten minutes, not merely overdue jobs.
- A workflow enabled on GitHub is not proof that a worker exists. Reconciler inspects actual Actions runs and dispatches selected idle workflows with an explicit 15-minute retry backoff, without cancelling live jobs.
- GitHub worker's self-dispatch uses its actual workflow filename from GITHUB_WORKFLOW_REF (registries have different .yml file names, not always linh-su.yml).
- Admin shows the real scaling ceiling from the available repository count. OCI is only an API orchestrator and must never run a worker.
## 1.3.216 — Điểm Danh thường: giao diện 26/10 (27/10/2026)

- Sửa flow Điểm Danh tài khoản thường dựa trên video /watch và bản ghi DOM/request-response ngày 26/10: ô ngày dùng `.ddg-day.is-today`; nút `#ddStamp` sau khi nhận chuyển sang `is-done[disabled]`.
- Bỏ selector `.dd-tile` và kiểm chứng `.is-claimed` cũ. Giữ bước bỏ qua nếu đã nhận và chờ xác nhận server trước khi kết thúc; không thay đổi quest VIP.
- Thêm regression test với Web/PC và kiểm chứng không lộ cookie hay token từ recording.
## 1.3.215 — Auto Scaling Khôi Lỗi GitHub (26/10/2026)

- Tab Auto Scaling cho Gia chủ: Manual (số workflow), Scheduler (giờ Việt Nam hằng ngày), Dynamic (nhu cầu job) với minimum chung mặc định 2.
- Chỉ thao tác GitHub workflow của kho Khôi Lỗi đã đăng ký. Có khoá đồng bộ và kiểm tra trạng thái thật trước khi thay đổi; không tạo Khôi Lỗi trên OCI.
- Cron GitHub Actions mỗi 10 phút, bảo vệ bằng CRON_SECRET; mặc định chưa bật, không thay đổi workflow cũ trước khi admin kích hoạt.
## 1.3.214 — Tên miền: chỉ còn auto-hh3d.online (26/10/2026)

- Trang công khai Tên miền chỉ liệt kê một địa chỉ chính thức auto-hh3d.online. Đã xoá thẻ auto-hh3d.vercel.app mang trạng thái đã chết và nút xem thông báo đóng cửa khỏi danh bạ.
- Cập nhật trạng thái tổng thành "1 tên miền đang hoạt động"; hiển thị một thẻ rộng duy nhất, thích ứng mobile.
- Giữ nguyên nhận diện hostname cũ ở proxy (HTTP 410 và trang hướng dẫn chuyển sang domain chính) để ngăn endpoint cũ phục vụ lại ngoài ý muốn; không thay đổi DNS, Vercel, routing worker hoặc tài khoản.
- Cập nhật verify:domains bảo đảm catalog chỉ có địa chỉ chính thức, không còn card dead, và test responsive SiteHeaderNav đang dùng thực tế.

## 1.3.213 — Nhật Ký từng bước Mê Cung Thành viên (24/10/2026)

- Fixed missing per-step user-facing Info logs for Maze participant (VIP/free, web and PC worker); controller was returning an empty string from every poll, while the engine only promotes leading !-prefixed status lines to Info.
- Participant now reports real, observable transitions (lobby, room entered/returned, battle, Boss 5 chest reward, cap reached and safe completion), room-code search fallback, timeout waiting for host, and a throttled 90-second heartbeat while waiting for rooms. Stage and once-only stamps persist in the account's sessionStorage, avoiding a flood across roughly 950 repeat iterations.
- Each explicitly tagged navigate/click step now adds an Info entry only after the browser successfully navigates/clicks: join, enable auto-ready/next/chest, ready, auto attack, next stage, leave, and confirm. Repeated unsuccessful toggles are log-throttled at 30 seconds; guard-skipped or failed optional actions never claim success.
- The existing quest engine ! Info channel is reused, so entries go through the normal Web/PC worker journal pipeline, not browser console or sensitive HTTP logs. All other quests and the host Maze flow retain their prior behavior.
- Added offline regression covering VIP/free profile projection, stage dedup, heartbeats, chest rewards, host AFK, real newline splitting, successful vs. skipped clicks, and log throttling. No account data, API keys, endpoints, worker routing or database changes.

## 1.3.212 — Mê Cung: role-specific configuration panels (24/10/2026)

- Selecting Chủ phòng now shows only host-specific controls (HP kick, minimum ready players, idle kick, opening/battle messages). Selecting Thành viên shows only its room code and maximum host wait; difficulty and Huyền Tinh daily-cap toggle remain shared.
- The role selector updates client-side immediately without page refresh or saving. Both sections remain mounted but hidden to preserve uncontrolled input values and ensure switching roles never silently overwrites stored settings upon submission. This honors existing noValidate semantics and applies to VIP and free accounts.
- Added AST-based regression asserting which named inputs belong to host/member/shared groups, visibility switching expressions, maintained FormData fields, and no accidental disabled inputs. No quest execution, schema, secret or account permission changes.

## 1.3.211 — Mê Cung: vai trò thành viên cho VIP và thường (24/10/2026)

- Recording me-cung-20261024-134035: analyzed 8+ minutes of actual WebM using local /watch (frame timestamps), 34 screenshots, DOM, probes and HTTP/WebSocket traces; cookies and session data were never copied to the repository. Installed and verified FFmpeg/FFprobe/yt-dlp on the Windows host for future /watch runs.
- Both VIP and free Maze twins can host (old flow preserved) or join (new opt-in): six-digit room code (optional), difficulty, maximum host wait.
- Participant searches public rooms, joins through available site button, enables all three auto toggles, marks ready (never cancel ready), advances and claims the final chest. On kick/disband/AFK it leaves and seeks another room, temporarily avoiding the previous room even when initially pinned by code.
- Huyen Tinh cap comes from daily widget and chest claim response; prior-day session cache is ignored using Vietnam-day boundaries. Below cap, continue within quest visit limit.
- Quest engine now respects up to 950 participant poll iterations within the 35-minute budget instead of silently clamping them to 200. Daily cap must wait until the fight finishes and the room has actually been left/confirmed before completing; added regression for those transitions, both account tiers and kick recovery. No real game write request or recorded credential shipped.

## 1.3.210 — Five-minute Ollama and Reflection request timeouts (24/10/2026)

- Increased DEFAULT Ollama and Reflection chat request timeout from 60,000 to 300,000 ms (5 minutes) for both web-research tool rounds and final source decisions. The request still respects the remaining task deadline and explicit shorter callsite overrides; no hanging/unbounded calls.
- The companion Github nurture runner now allows up to 420 seconds per run, including setup, model request, checkpoints and GitHub commits, instead of a 240-second upper bound. Manual admin trigger and automatic cron pass the matching total budget.
- Raised /api/cron maxDuration to 480 seconds and the OCI hourly companion polling service limits to curl 480 seconds and systemd TimeoutStartSec=510, avoiding an outer termination before the five-minute AI request. The dedicated naming flow keeps its intentional shorter bound and other unrelated provisioning deadlines remain unchanged.
- Added offline regression validating BOTH providers' actual AbortController timers (300 seconds), deadline clipping, explicit shorter timeouts and consistency across cron, manual triggers and OCI systemd service. No API key, model choice, quota, GitHub content or database changes.
- OCI unit must be installed from the new active release (deploy:backend does not install it automatically).

## 1.3.209 — Final compact mobile tier sizing (21/10/2026)

- Live Chrome viewport audit confirmed account choice rail was usable at 320px, but too narrow at 360px because the normal-tier badge retained global unlayered padding.
- Use compact familiar tier labels (VIP, Free, ?) on phones and an explicit CSS mobile override for badge padding/size. Full Vietnamese tier labels remain intact on desktop and accessible title/name.
- Preserve one-row username/checkboxes/edit and the existing selected-chip swipe behavior, without any changes to account or worker data.
- Extend static responsive regression for CSS layer-override contract.

## 1.3.208 — Mobile badge visibility and choice alignment (21/10/2026)

- Rendered production QA at 320/360/390 px exposed an unlayered .badge display:inline-flex rule defeating Tailwind hidden on the two tier-badge variants, showing both at once and starving the checkbox rail of space.
- Fix by keeping exactly one badge surface while applying responsive visibility to its nested plain-text spans; preserves VIP/free/pending statuses and desktop appearance.
- For narrower-than-a-chip rails, selected worker choice scrolls to its START rather than its end, ensuring the actual checkbox remains visible and tappable.
- Extend mobile regression to protect badge visibility structure and selected-checkbox start alignment. No changes to routing, backend or user account state.

## 1.3.207 — Fix extra-narrow account choice rail (21/10/2026)

- Verified live 320/360/390/768/1024/1280/1440 viewport behavior and found that the existing normal-tier badge starved mobile inline worker checkbox rail to 0px at 320–360 widths.
- Tier badge now uses compact mobile text at >=360px, and yields space entirely below 360px; normal tablet/desktop tier text is unchanged.
- Retains the single-row account name → tier → 3 mutually exclusive checkbox choices → Sửa composition. Worker choice rail remains horizontally swipeable, now automatically reveals the selected location when loading or changing a worker selection.
- Extended responsive contract to guard minimum-width behavior and selected-chip visibility. No worker runtime, account data, or business logic changes.

## 1.3.206 — Mobile-first responsive navigation and core workspaces (21/10/2026)

- Refactor site-wide header into a compact mobile/tablet one-row brand + accessible menu disclosure; desktop navigation stays visible at xl and above. Menu has all signed-in/out/authorized destinations, language control, sign out, current-page indicators, Escape/outside dismissal and large touch targets.
- Preserve site's distinctive ink/jade/gold identity and intentional panorama-panning backdrop, while containing interactive content to the mobile foreground viewport.
- Admin tab bar becomes an independently horizontally scrollable snap rail, with 44px targets rather than compressed tab labels.
- Auto workspace keeps account-level exclusive checkboxes, enlarges mobile tap areas and improves worker routing choices. Quest scheduler uses a readable full-width quest picker, three equal-width time fields, and a full-width delete button on phones instead of five vertical rows.
- Introduce shared mobile.css behavior for responsive card spacing, viewport-contained main content, iOS 16px inputs (avoid focus zoom), 44px primary actions, safe-area footer and code wrapping; unchanged desktop styles.
- Add verify:mobile-responsive static route/interaction contract and maintain all existing project rules. No worker dispatch, secrets or database changes.

## 1.3.205 — Single-row account worker choices (21/10/2026)

- Account list now places the three worker-assignment checkboxes on the SAME horizontal row as account enabled/username, tier and edit button; no second line or "Khôi lỗi phụ trách" caption.
- The account toolbar is nonwrapping. On narrow viewports, only the choices region can scroll sideways, leaving username, tier and edit action in the same visible row without clipping the action.
- Preserves mutually exclusive checkbox selection, immediate per-account persistence and save-failure rollback. No changes to worker dispatch or database.
- Added regression assertions for inline order, nowrap toolbar, responsive overflow, and existing accessible checkbox behavior.
- Deployment hardening: SCP retries SSH transport failures (exit 255) up to four times, matching existing remote shell retries; no retry for source/application failures.

## 1.3.204 — Inline checkbox worker assignment inside each account (21/10/2026)

- Ngọc Giản Cấu Hình now shows the account's worker assignment inside the visible account card, alongside its enabled state, tier and edit button, without requiring Sửa.
- Three compact native checkbox controls replace the edit-only dropdown: Mặc định, Khôi lỗi tông môn, Máy nhà. They are mutually exclusive (exactly one checked at a time), accessible via an explicit fieldset/group label, and wrap on narrow screens.
- Selection saves immediately per account using the existing authenticated setAccountWorkerPrefAction. Each card owns its own pending state; it updates optimistically and restores the previous choice if the request fails, without changing other accounts, cookies or global preference.
- The Sửa section continues to handle renaming, cookie replacement and account deletion. No database or worker-routing changes required.
- Added render regression for all three choices, one-selection invariant, disabled/saving state, inline placement and error rollback. Preserved existing dark ink/jade visual tokens and untracked local files.

## 1.3.203 — Per-account worker assignment (20/10/2026)

- Ngọc Giản → Tài khoản → Sửa now provides three worker routing choices per game account: Mặc định (inherit the live global "Giao đàn cho"), Khôi lỗi tông môn (sect only), and Máy nhà (owner worker only). Each account's choice persists independently; creating accounts preserves the default behavior.
- New nullable game_accounts.worker_pref_override column, migration 0034. NULL means inherit; only sect/mine overrides are accepted by the guarded server action. No changes to cookie encryption, credentials, enabled flags, or existing account rows.
- Both claimNextJob's live queued-job routing and the public queue board now resolve the exact same account preference, falling back to global workerPref. Changing an assignment takes effect at the next claim/worker-cycle boundary without interrupting an in-progress browser session.
- Khai Đàn and admin resume provide availability messages based on each account's effective preference rather than a misleading shared warning.
- Realtime account feed reflects per-account assignment; existing user config save remains untouched. Offline tests cover inheritance, separate sect/mine jobs under one owner, queue isolation, invalid values, and SQL override precedence. Existing unrelated local files preserved.

## 1.3.202 — Fix Reflection missing reasoning_content in multi-round web research (20/10/2026)

- Fix HTTP 400 missing_required_parameter at messages[2/4].reasoning_content when Beam tool-calling responses omit the nonempty reasoning_content required on every replayed assistant turn.
- The Reflection client refuses invalid assistant replay locally instead of sending null reasoning to the API; original nonempty model reasoning is sent back unchanged with the matching tool_call_id where available.
- When Beam omits reasoning from a read-only tool-call response, web search/fetch results are delivered as untrusted reference data in a new user turn without inventing reasoning or replaying orphaned assistant/tool messages. Tool-call and result safety boundaries, secret redaction, quota checks and tool limits remain enforced.
- On JSON validation repair, Reflection receives a user repair instruction quoting sanitized prior output rather than a synthetic assistant message lacking reasoning; Ollama retains its original behavior.
- Reflection history packing now drops whole tool rounds when above context budget instead of truncating linked tool-call/result history. No private reasoning, API keys or raw provider error payloads are written to DB or logs.
- Regression: reproducible two missing-reasoning WebSearch rounds, original reasoning replay, invalid-history fail-fast, JSON repair, and Ollama behavior checks.

## 1.3.201 — Reflection max reasoning and complete companion repositories (19/10/2026)

- Reflection Beam-1.0-501B-A23B now explicitly receives reasoning_effort=max on every native completion (tool research and final source decisions). At context window >=32768, increase its completion budget from one quarter to one half of configured context (capped at 32768 tokens) to accommodate reasoning plus complete JSON source output; Ollama requests remain unchanged.
- Reflection new-project decisions must include a root README.md with meaningful purpose, usage/example and >=160 characters, as well as >=240 bytes of actual primary-language implementation; otherwise request one repair or choose wait rather than publishing an incomplete repository.
- GitHub creates new companion repositories with auto_init=true, then snapshots the initialized branch and writes ALL generated project files in one atomic model-authored commit even when the station permits only one push per day. This avoids the prior path that seeded only one source file and silently skipped README and others. GitHub's automatic bootstrap commit is separate from the model's daily source commit.
- Preserve GitHub parent SHA, non-force branch updates, source read guards, GitHub ID checks, Actions-disabled policy, and all existing project/source safety rules.
- Regression includes Reflection native max reasoning/output and incomplete create repair, GitHub atomic initial multi-file commit, and offline lifecycle coverage. Existing unrelated local files untouched.
- This release changes new creation behavior only; repositories created by previous versions are not silently overwritten.

## 1.3.200 — Reflection: hiển thị mã lỗi an toàn trong Admin (19/10/2026)

- Khắc phục trạng thái “Lỗi gần nhất” quá chung chung tại Kho GitHub → API key Reflection: admin có quyền quản lý sẽ thấy mã HTTP và error.code / error.param của lượt lỗi. Với những lỗi cũ chỉ có HTTP status, vẫn hiển thị lại status đã lưu.
- Đọc error body Reflection có giới hạn 4096 bytes, chỉ lưu machine-readable code/param sau khi kiểm tra định dạng; tuyệt đối không ghi nguyên văn error.message, HTTP headers, credential hoặc request content.
- Giữ cách ly key Ollama/Reflection và logic cooldown/tắt key, không thay đổi lịch chạy hoặc cấp quyền. Thêm 2 test lỗi API 400/404 và kiểm tra không làm lộ dữ liệu nhạy cảm.
- Chưa tự động chạy thử key hoặc thay đổi provider đang hoạt động; phát hành bản chẩn đoán để phân biệt chính xác nguyên nhân của key hiện tại.

## 1.3.199 — Reflection AI: provider và API key riêng (19/10/2026)

- Admin → Kho GitHub → AI provider: chọn Ollama hoặc Reflection; giữ nguyên model, danh sách key và trạng thái hiện có của Ollama khi chuyển qua lại. Mặc định bản nâng cấp vẫn là Ollama.
- Reflection sử dụng OpenAI-compatible Chat Completions tại api.reflection.ai/openai/v1, model mặc định Beam-1.0-501B-A23B. Coding Agent, đặt tên repo, scheduler, fallback key/cooldown đều tuân theo provider đang chọn.
- Reflection API key quản lý riêng, nhập nhiều key từ TXT/JSON/dán, mã hóa khi lưu, mặc định che, chỉ admin có quyền mới hiện/copy/xóa hoặc bật/tắt. Hỗ trợ JWT đến 4096 ký tự; không lưu plaintext vào mã nguồn hoặc log.
- Giữ tool_call_id và reasoning_content cần thiết cho Reflection tool-calling; dùng response_format json_object ở lượt ra quyết định, kiểm tra source path và các quyền GitHub như cũ.
- Regression: 6 bài test Reflection offline (transport, JSON, tool results, cách ly key, quota, 2 luồng planner), 63 bài Ollama PASS; production build PASS trước khi phát hành. Chưa xác minh Reflection thật với key của người dùng tại thời điểm build.
- Không đổi schema SQL hoặc PC worker; không chạy khôi lỗi trên OCI.

## 1.3.198 — Beam Cloud: tương thích Coding Agent và JSON/Ollama (19/10/2026)

- Tầng Ollama Cloud nhận biết response chỉ có message.thinking khi hết giới hạn token (done_reason: length, max_tokens, max_output_tokens), rồi yêu cầu một JSON decision mới gọn hơn; không coi private reasoning là mã nguồn hay nội dung quyết định.
- Với beam:cloud, chỉ lượt coding/đặt tên cuối mới bật native format: json và think: false. Vòng WebSearch/WebFetch giữ native tool-calling, không ép JSON format trong lúc còn tools.
- Tool-call arguments nhận object và chuỗi JSON-object theo cloud models; decode đúng một object, giới hạn 1500 UTF-8 bytes, kiểm tra tên tool, chống lộ secret và cấm tool ngoài WebSearch/WebFetch.
- Khi context chỉ 8192 token và WebSearch bật, dự trữ output 1536 thay vì 2048 token để giữ lịch sử tool-call/result đúng cặp. Không cắt file nguồn đã đọc hoặc nới lỏng quyền ghi GitHub.
- Regression: 32 test Coding Agent, 17 test Web Research, 14 test đặt tên kho PASS trên HTTP mock; bao gồm sửa lỗi cũ khi lịch sử nghiên cứu làm context 8K quá giới hạn. Chưa xác minh Beam Cloud end-to-end bằng API key thật.
- Không thay đổi cấu hình người dùng, mã hóa API key, worker PC hay dữ liệu kho; không cần migration.

## 1.3.197 — Admin GitHub: hiện và sao chép API key Ollama (18/10/2026)

- Trang Admin → Kho GitHub → API key Ollama bổ sung nút Hiện khóa / Ẩn khóa và Sao chép từng key. Danh sách vẫn che khóa mặc định, chỉ hiện giá trị khi admin yêu cầu.
- Server action giải mã một key theo ID sau khi xác minh requireAdmin và github_station.manage. Không gửi plaintext khi tải trang hay trong danh sách key; lỗi giải mã không tiết lộ ciphertext.
- Khi ẩn, đổi tab hoặc tải lại trang, khóa plaintext được gỡ khỏi DOM; thông báo khi clipboard không khả dụng để người dùng tự chọn và sao chép.
- Test giao diện offline trong Chromium 390px và 1366px xác minh mặc định che, mở riêng, sao chép, ẩn, không lưu qua reload/đổi tab và xử lý lỗi giải mã. Giữ nguyên encryption-at-rest; không cần migration dữ liệu.

## 1.3.196 — Câu Cá: chống lag g:snap, nhả giữ an toàn (10/10/2026)

- Đo trực tiếp record cau-ca-20261010-141700: 291 g:snap trong 3 lượt câu thành công; các mẫu thường cách nhau ~65ms nhưng có đợt gián đoạn 287–403ms và độ trễ tương đối tăng tới ~353ms. Không nhầm các con số này với RTT hay độ trễ tuyệt đối.
- Bộ đo thụ động lấy độ lệch nhỏ nhất giữa đồng hồ g:snap và thời điểm nhận làm mốc từng lượt; phát hiện gói đến muộn, loại gói đảo thứ tự, nhận biết reset đồng hồ khi giật cá mới.
- Servo điều chỉnh khoảng dự đoán quán tính có giới hạn theo độ trễ tương đối; khi dữ liệu quá cũ hoặc mất gói, nhả chuột thực ngay trong lượt kéo để tránh kéo quá đà. Không gửi Socket.IO giả hoặc làm thay đổi logic game.
- Test mới cho backlog, out-of-order, gói đến quá trễ, reset lượt câu, và kiểm chứng mouse-up trước khi reel kết thúc khi mạng ngừng gửi g:snap.
- PC tương ứng 1.59.31; quest schema tiếp tục là 92 để giữ nguyên trạng thái và tùy chọn. Phân quyền admin Web và chế độ câu liên tục tới Thu Đàn không đổi. Chưa xác nhận một catch do worker mới trên game live.

## 1.3.195 —## 1.3.195 — Giật cá nhanh theo record 141700 (10/10/2026)

- Phân tích /watch trên video 02:17 và so khớp 3 hook với g:snap/g:input/catch trong recording cau-ca-20261010-141700: 3 lượt bắt thật, thời gian reel 8.43 / 6.78 / 4.10 giây, tiến độ p=1.
- Game tăng tiến độ khoảng +0.21/s khi cá nằm trong vùng lực và giảm khoảng -0.13/s khi trượt; phải tiếp tục bám bằng adaptive servo hiện có, không coi Giật! là catch.
- Tách click ném câu (280ms) và Giật! (90ms, theo hold đầu 88–115ms trong 3 lượt thành công); đọc trạng thái cá cắn mỗi 250ms thay vì 700ms, giảm độ trễ bỏ lỡ bite.
- Giữ nguyên điều khiển giữ/thả theo g:snap, câu không giới hạn tới Thu Đàn và Web admin-only. Schema 92, PC 1.59.30, migrate bảo toàn cấu hình.
- Không đưa video/cookie/tài khoản người ghi vào Git. Chưa xác minh bắt cá trên phiên worker mới của live game.

## 1.3.194 — Tiên Giới: bám thanh lực theo cá, không nhấp cố định (10/10/2026)

- Reverse-engineer live fish-AKRSGEO2.js qua browser MCP và 577 gói g:snap ghi trong recording: cá f, tâm lực z, vùng zone, tiến độ p; lực giữ +2.6, lực thả -2.2, ma sát exp(-2.5*dt), mẫu 66ms.
- Khi reel, worker nghe WebSocket Playwright ở chế độ thụ động rồi điều khiển mouse.down/up thật theo servo dự đoán 260ms; không giả mạo request hoặc phụ thuộc chiều vẽ canvas.
- Phân biệt input cast/hook bằng trusted click và reel bằng giữ/thả liên tục; luôn thả nút khi người dùng Thu Đàn hoặc rời minigame; tất cả quest khác giữ nguyên.
- Test mô phỏng chuyển động, replay recording (offline), parser g:snap, driver websocket/mouse và các test Câu Cá trước đây. PC 1.59.29, schema quest 91.
- Chưa xác minh bắt cá thành công ở phòng live đang có kết nối ổn định.

## 1.3.193 — Câu Cá không giới hạn: không nghỉ đàn (10/10/2026)

- CastLimit=0 giữ cùng job/Chromium để câu liên tục tới Thu Đàn, không tự kết thúc khi repeat chạm 200 nhịp hoặc 480 giây. Tài khoản VIP và thường đều dùng quy tắc này.
- Giới hạn lượt câu lớn hơn 0 vẫn để controller tự đếm và rời phòng khi đủ, không bị lẫn với trần repeat của engine. Các nhiệm vụ KHÁC giữ giới hạn repeat cũ.
- Giỏ đầy, hết sức câu, không còn phòng và sự cố kết nối tạm thời khi castLimit=0 không đánh dấu quest hoàn tất: tự chờ và kiểm tra lại ở chính phiên đang chạy.
- PC tương ứng 1.59.28, profile schema 90; migration PC chỉ thay thế hai Câu Cá, giữ nguyên công tắc và mọi tuỳ chọn.
- Test hồi quy: >200 nhịp không dừng, Thu Đàn dừng đúng nhịp, quest thường giữ trần 200, sự cố không kết thúc Câu Cá vô hạn.

## 1.3.192 — Câu Cá: native input được Cốc Cốc chấp nhận (10/10/2026)

- Debug MCP trên Cốc Cốc 152: DOM click không làm game ném câu; frontend chỉ xử lý pointerdown/pointerup và lọc sự kiện isTrusted=false. Click chuột thật đã chuyển st-idle sang st-wait.
- Chuyển thao tác câu từ evaluateJavaScript sang Playwright click thật với thời lượng nhấn 280ms; DOM controller chỉ đọc trạng thái và đánh dấu nút.
- Chọn đúng sheet danh sách phòng thay vì lặp mở launcher khi hai popup cùng hiện.
- Schema 89 / PC 1.59.27; browser-fixture kiểm trusted input, nhấn giữ, phòng câu và bán cá. Quyền admin Web không thay đổi.
- Live game từng báo Mạng chập chờn: socket là vấn đề riêng, chưa xác nhận bắt cá thành công.

## 1.3.191 — Tiên Giới: Câu Cá cho hai hạng, admin-only (10/10/2026)

- Phân tích recording cau-ca-20261010-103257 bằng /watch, DOM và Socket.IO: g:act cast/hook, g:input giữ/thả; câu cá cần trạng thái game, không phải click nhận thưởng.
- Thêm block Tiên Giới với Câu Cá cho tài khoản thường và VIP, mặc định tắt. Tuỳ chọn ngư lực tự bán tối đa +N (0 không bán), số lần ném câu (0 không giới hạn).
- Cổng quyền admin ở hai nơi: server lưu cấu hình và API cấp job cho mọi loại worker; PC do chính người vận hành kiểm soát.
- Controller tick ngắn, hạn chế bán nhầm cá mạnh, xác nhận game thực sự nhận cú ném trước khi đếm, xử lý giỏ đầy, hết sức câu và thoát phòng khi đạt trần. Schema 88 / PC 1.59.26.
- Có kiểm thử browser-fixture; thao tác trong tài khoản live vẫn cần được kiểm chứng riêng trước khi bật rộng rãi.

## 1.3.190 — Phúc Lợi Đường: nhận rương tích luỹ tháng cho VIP và thường (09/10/2026)

- Đối chiếu video /watch, DOM và AJAX trong recording 08/10: trang hiện modal "Còn rương mốc chưa nhận", thao tác thật là CTA `.pl-mile__cta` (không phải biểu tượng quà `.pl-mile__btn`).
- Cả VIP/thường ghé `/phuc-loi-duong`, đóng modal và nhận từng mốc `data-state=ready` trước khi kiểm tra bốn rương ngày. VIP quay về hub mở rương ngày, thường tiếp tục trên trang riêng.
- Ngoại lệ chọn lọc ở `skipQuestForToday`: vẫn giữ hai quest trong sổ trần ngày (để không làm sai điều kiện mở lượt cuối Vòng Quay), nhưng sau khi đủ 4 rương vẫn ghé nhận mốc tích điểm tháng ở lượt sau. `stopIf` trên trang vẫn chặn mở quá trần.
- Đồng bộ quest schema 87 với PC 1.59.25, thêm `scripts/verifyWelfareProgress20261008.mts` làm kiểm thử hồi quy.

## 1.3.189 — Mở lại quảng cáo Adcash AutoTag với mã vùng mới (06/10/2026)

- Kích hoạt lại quảng cáo đối tác Adcash trên website chính thức theo yêu cầu:
  - **Mặc định kích hoạt Adcash (AD_PROVIDER="adcash")**: Khôi phục bộ định tuyến quảng cáo [src/lib/ads/provider.ts](src/lib/ads/provider.ts) mặc định về `adcash`, cho phép `isAdcashActive()` kích hoạt các vùng chứa và script AutoTag.
  - **Cập nhật mã vùng AutoTag mới (qmnntqoxdc)**: Cập nhật `ADCASH_AUTOTAG_ZONE_ID` trong [src/lib/adcash/config.ts](src/lib/adcash/config.ts) sang `qmnntqoxdc` theo cấu hình tài khoản mới từ Adcash.
  - **Đồng bộ kiểm thử và công cụ xem quảng cáo**: Cập nhật bộ kiểm tra [scripts/verifyAdcash.mts](scripts/verifyAdcash.mts) và công cụ [scripts/miner.mjs](scripts/miner.mjs) nhận diện chuẩn xác mã vùng `qmnntqoxdc`.

## 1.3.188 — Vô hiệu hoá và tháo gỡ toàn bộ hệ thống quảng cáo trên website (05/10/2026)

- Tháo gỡ và vô hiệu hoá toàn bộ các mạng quảng cáo (Google AdSense, Adcash, Clickadu, Adsterra) trên giao diện website chính thức theo yêu cầu:
  - **Mặc định tắt hoàn toàn (AD_PROVIDER="none")**: Điều chỉnh bộ định tuyến quảng cáo [src/lib/ads/provider.ts](src/lib/ads/provider.ts) mặc định về `none`, đảm bảo `isAdcashActive()`, `isClickaduActive()` và `isAdsterraActive()` đều trả về `false`.
  - **Ngắt mã nhúng Google AdSense**: Bổ sung hàm kiểm tra `isAdSenseActive()` vào cổng kiểm soát [src/components/GoogleAdSense.tsx](src/components/GoogleAdSense.tsx), ngăn chặn toàn bộ thẻ định danh và script Auto Ads tải vào `<head>` trang web khi hệ thống ở trạng thái tắt quảng cáo.
  - **Đồng bộ môi trường máy chủ**: Cập nhật tệp môi trường chung `/opt/jarvis/shared/.env` với `AD_PROVIDER=none` và `GOOGLE_ADSENSE_DISABLED=1` để khoá hoàn toàn các luồng nạp quảng cáo phía máy chủ production.

## 1.3.187 — Theo đúng tên miền `.you` trong file cookie mới của HH3D (05/10/2026)

- Đổi tên miền mặc định sang `https://hoathinh3d.you` cho cài đặt mới và gói khôi lỗi mới.
- Khi file cookie dạng wrapper có `url` thuộc cùng họ `hoathinh3d.*`, worker dùng chính origin đó để mở game thay vì tiếp tục bám cấu hình TLD cũ; nhờ vậy cookie tài khoản thường xuất từ `.you` không còn bị báo nhầm là hết phiên chỉ vì máy chủ vẫn lưu `.de`.
- Bổ sung hồi quy cho đúng format Cookie-Editor/J2TEAM mới (`{ url, cookies: [...] }`) và giữ hàng rào không cho wrapper của site khác đổi origin.

## 1.3.186 — Khắc phục lỗi sập terminal khi chọn nguồn lưu lượng trong run-ad-viewer (05/10/2026)

- Sửa lỗi cú pháp CMD trong [run-ad-viewer.bat](run-ad-viewer.bat) khiến cửa sổ dòng lệnh bị sập đột ngột khi người dùng chọn nguồn lưu lượng ngẫu nhiên hoặc các tuỳ chọn có chứa dấu ngoặc đơn:
  - **Nguyên nhân**: Chuỗi `echo -> Nguon truy cap: X (Twitter) [Social]` nằm bên trong khối lệnh cha `if (...) else (...)` làm bộ phân tích cú pháp của `cmd.exe` hiểu nhầm dấu `)` đóng ngoặc là kết thúc khối lệnh, dẫn tới lỗi cú pháp `[Social] was unexpected at this time.` và đóng cửa sổ ngay lập tức.
  - **Khắc phục triệt để**: Tách các khối điều kiện `if` độc lập thay cho chuỗi `else if` gom nhóm lồng nhau, chuẩn hoá chuỗi hiển thị thành `X / Twitter [Social]`, đồng thời thêm cơ chế lọc bỏ ký tự `%` thừa (`%INPUT_TRAFFIC_RATIO:%=%`) trong ô nhập xác suất để ngăn chặn lỗi mở rộng biến batch.

## 1.3.185 — Tuỳ chọn nguồn lưu lượng đa dạng (Traffic Source) & Tỉ lệ điều phối tự nhiên (05/10/2026)

- Bổ sung tuỳ chọn cấu hình nguồn lưu lượng truy cập (Traffic Source / Referrer) trong [run-ad-viewer.bat](run-ad-viewer.bat) và [scripts/miner.mjs](scripts/miner.mjs):
  - **Menu tương tác nguồn lưu lượng [17]**: Cung cấp 8 lựa chọn bao gồm: Truy cập trực tiếp (Direct Traffic - mặc định), Ngẫu nhiên tất cả các nguồn (All), Google Search (Organic), Facebook, Instagram, TikTok, X (Twitter), ChatGPT (AI Referral).
  - **Menu xác suất điều phối [18]**: Khi bật nguồn lưu lượng, người dùng có thể chỉ định tỉ lệ phần trăm truy cập mang Referrer (mặc định 80%, 20% còn lại là Direct Traffic), giúp tạo profile lưu lượng tự nhiên cho Google Analytics và các mạng quảng cáo (AdSense, Adcash, Adsterra, Clickadu).
  - **Cơ chế mô phỏng 2 lớp**: Tự động gửi header `Referer` chuẩn qua Playwright `page.goto(url, { referer })` đồng thời can thiệp `document.referrer` trong DOM qua `addInitScript`, đảm bảo tương thích 100% trên cả trình duyệt headless lẫn headed/CDP.
- Cập nhật bộ kiểm thử [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) kiểm chứng toàn diện logic phân tích cú pháp cờ CLI, phân phối xác suất và hiển thị menu prompt.

## 1.3.184 — Tích hợp thẻ đo lường Google Tag (gtag.js) trên toàn trang (05/10/2026)

- Tích hợp chính thức Google Tag (`gtag.js`, mã đo lường `G-CPEZWQKMNB`) phục vụ kiểm tra và phân tích lưu lượng cho website `auto-hh3d.online`:
  - **Cấu hình độc lập**: Khởi tạo [src/lib/google-tag/config.ts](src/lib/google-tag/config.ts) quản lý mã `GOOGLE_TAG_ID = "G-CPEZWQKMNB"` và script URL chính thức `https://www.googletagmanager.com/gtag/js?id=G-CPEZWQKMNB`.
  - **Kiểm soát môi trường (Host Gating)**: Thẻ chỉ được nạp trên các hostname chính thức (`auto-hh3d.online`, `www.auto-hh3d.online`) ở môi trường `production`. Các trạm gương, tên miền đã đóng và trạm nội bộ không tải script. Hỗ trợ biến môi trường `GOOGLE_TAG_DISABLED=1` để ngắt khẩn cấp và `GOOGLE_TAG_DEV=1` cho mục đích kiểm thử cục bộ.
  - **Vị trí nhúng chuẩn Google**: Component [src/components/GoogleTag.tsx](src/components/GoogleTag.tsx) được đặt ngay sau thẻ mở `<head>` trong [src/app/layout.tsx](src/app/layout.tsx) chuẩn theo hướng dẫn của Google, xuất hiện trực tiếp trong phản hồi SSR giúp công cụ kiểm tra tự động nhận diện thành công ngay lập tức.
- Bổ sung bộ kiểm thử [scripts/verifyGoogleTag.mts](scripts/verifyGoogleTag.mts) xác thực tính nhất quán của ID, đường dẫn script, logic lọc tên miền và vị trí nhúng trong layout. Đồng thời cập nhật [scripts/verifyAdSense.mts](scripts/verifyAdSense.mts) đồng bộ cấu trúc footer.

## 1.3.183 — Tuỳ chọn Anti-Detect Proxy & Khắc phục lỗi rơi về Direct IP của Proxy cố định (04/10/2026)

- Bổ sung tuỳ chọn cấu hình Anti-Detect Proxy trong [run-ad-viewer.bat](run-ad-viewer.bat) và [scripts/miner.mjs](scripts/miner.mjs):
  - **Menu tương tác**: Sau khi người dùng chỉ định proxy (nhập trực tiếp hoặc file), kịch bản cung cấp tuỳ chọn bật/tắt Anti-Detect Proxy (`--anti-detect-proxy` mặc định hoặc `--no-anti-detect-proxy`). Bỏ qua menu khi chọn Direct IP của máy.
  - **Cơ chế hoạt động**: Khi bật (mặc định), hệ thống tự động đồng bộ Geolocation (kinh độ, vĩ độ), Timezone và Locale (Zero-Mismatch Triad) theo IP của proxy và chặn rò rỉ WebRTC qua cờ trình duyệt + can thiệp CDP/InitScript. Khi tắt, proxy chỉ hoạt động như một network tunnel thuần tuý mà không can thiệp môi trường hệ thống.
- Khắc phục triệt để lỗi proxy cố định (`--proxy`) bị loại bỏ và rơi về Direct IP sau chu kỳ đầu tiên:
  - **Nguyên nhân**: Khi duyệt trang quảng cáo gặp lỗi mạng hoặc quá thời gian tải (timeout), khối `catch` trong `runOneCycle` nhầm lẫn gọi `markDead(currentProxy)`, dẫn tới xoá proxy duy nhất khỏi danh sách. Ở các chu kỳ sau, `getNextWorkingProxy` trả về `null` khiến trình duyệt khởi chạy bằng Direct IP (IP thật của máy).
  - **Bảo vệ tuyệt đối (Pinned Proxy)**: Cập nhật `ProxyManager`:
    - `markDead(proxy)` và `removeDeadProxies(deadProxies)`: Ngay lập tức bỏ qua nếu là proxy cố định (`this.directProxy`).
    - `hasActiveProxy()`: Luôn trả về `true` khi `this.directProxy` được cấu hình, bất kể trạng thái danh sách.
    - `getNextWorkingProxy()`: Ưu tiên trả về proxy cố định, tự động phục hồi nếu danh sách rỗng, không bao giờ đánh dấu chết hoặc trả về `null` để rơi về Direct IP.
    - Khối `catch` trong `runOneCycle`: Nhận diện `proxyManager?.directProxy` để chỉ in cảnh báo và bảo lưu proxy cho các chu kỳ tiếp theo thay vì gọi `markDead`.
- Nâng cấp bộ kiểm thử [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts): Xác thực cơ chế phân tích cờ Anti-Detect Proxy, kiểm tra khả năng miễn nhiễm `markDead`/`removeDeadProxies` và tính liên tục qua nhiều chu kỳ của proxy cố định.

## 1.3.182 — Tối ưu tự động hoá Adcash AutoTag & Khắc phục lỗi treo tương tác đệ quy (04/10/2026)

- Tối ưu kịch bản chạy Ad-Viewer [run-ad-viewer.bat](run-ad-viewer.bat):
  - Đảo câu hỏi chọn mạng quảng cáo [14] lên trước. Khi người dùng chọn Adcash (1 - mặc định) hoặc Clickadu (2), kịch bản tự động nhảy qua các tuỳ chọn không cần thiết (Xác suất Popunder và Trọng tâm định dạng Popunder/SocialBar), tối giản trải nghiệm người dùng.
  - Các tuỳ chọn Popunder Ratio [15] và Định dạng [16] chỉ được hỏi khi chọn Adsterra (3) hoặc Tất cả nhà mạng (4).
- Khắc phục triệt để lỗi treo đọng vô tận trong `handleRecursiveAdClicks` và `simulateLandingPageEngagement` của [scripts/miner.mjs](scripts/miner.mjs):
  - **Lỗi nhận diện trang**: `extraPage` trước đây tìm kiếm qua `allPages.find(p => p !== targetPage)`, dẫn tới việc nhặt trúng tab web chính (`auto-hh3d.online`) và thực hiện click/đóng tab chính. Đã chuyển sang ghi nhận `pagesBefore` và chỉ tương tác với các trang mới sinh ra sau click.
  - **Bộ lắng nghe an toàn**: Đăng ký `attachSafePageListeners` trên context, trang chính và mọi trang con để tự động từ chối (`dismiss()`) tất cả các hộp thoại JavaScript (`alert`, `confirm`, `prompt`, `beforeunload`) và huỷ download ngầm, triệt tiêu tình trạng Playwright CDP bị pause đơ vĩnh viễn.
  - **Bọc bảo vệ thời gian chờ (withTimeout)**: Toàn bộ các thao tác DOM bên trong đệ quy (`$$(sel)`, `isVisible()`, `evaluate()`, `scrollIntoViewIfNeeded()`, `boundingBox()`) cùng toàn bộ hàm `handleRecursiveAdClicks` và `simulateLandingPageEngagement` đều được bảo vệ bởi `withTimeout`.
  - **Tối ưu theo mạng quảng cáo**: Khi chạy Adcash, chuyển sang log tương tác tự nhiên tối ưu AutoTag, loại bỏ bước thử lại Popunder đặc thù của Adsterra.
- Nâng cấp bộ kiểm thử [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) kiểm chứng đầy đủ thứ tự menu prompt và các cơ chế an toàn.

## 1.3.181 — Tối giản hoá chỉ sử dụng duy nhất AutoTag Adcash (Zone ID g4flvknzlj) (04/10/2026)

- Tối giản mã nguồn theo chỉ dẫn duyệt web từ Adcash:
  - **AutoTag duy nhất (Zone ID `g4flvknzlj`)**: Nhúng Step 1 `<script id="aclib" src="//acscdn.com/script/aclib.js">` và Step 2 `aclib.runAutoTag({ zoneId: 'g4flvknzlj' })` trong thẻ `<head>` thông qua [src/components/AdcashAds.tsx](src/components/AdcashAds.tsx).
  - Gỡ bỏ toàn bộ các thẻ nhúng biểu ngữ cứng (Flank 160×600 và Leaderboard 728×90) cùng Pop-Under độc lập trong body/head nhằm phục vụ kiểm duyệt web nhanh chóng và triệt tiêu mọi nguy cơ che khuất giao diện.
  - Tinh gọn [src/app/adcash.css](src/app/adcash.css) và [src/components/adcash/AdcashClientAds.tsx](src/components/adcash/AdcashClientAds.tsx): chỉ giữ lại vùng chứa dự phòng `.adcash-container`.
- Cập nhật bộ công cụ [scripts/miner.mjs](scripts/miner.mjs) và bài kiểm thử [scripts/verifyAdcash.mts](scripts/verifyAdcash.mts):
  - Nhận diện trực tiếp trạng thái AutoTag Adcash qua `window.aclib` và các thẻ quảng cáo động thay vì phụ thuộc các phần tử banner tĩnh đã tháo gỡ.

## 1.3.180 — Cập nhật 5 vùng quảng cáo Adcash mới (Autotag, Pop-Under, Flank 160x600 x2, Leaderboard 728x90) (04/10/2026)

- Cập nhật toàn bộ Zone ID theo tài khoản Adcash mới của website:
  - **Autotag (Zone ID `vaup0kxkvs`)**: Nạp `aclib.runAutoTag({ zoneId: 'vaup0kxkvs' })` vào `<head>` thông qua [src/components/AdcashAds.tsx](src/components/AdcashAds.tsx).
  - **Pop-Under (Zone ID `12265806`)**: Khởi tạo `aclib.runPop({ zoneId: '12265806' })` trong `<head>` phục vụ kích hoạt quảng cáo tự nhiên khi click.
  - **Display Flank Left 160×600 (Zone ID `12265814`)**: Dựng `#adcash-banner-160x600-left` định vị cố định tại sườn trái màn hình desktop.
  - **Display Flank Right 160×600 (Zone ID `12265822`)**: Dựng `#adcash-banner-160x600-right` định vị cố định tại sườn phải màn hình desktop.
  - **Display Leaderboard 728×90 (Zone ID `12265830`)**: Dựng `#adcash-banner-728x90` căn giữa trước footer trên trang chủ công khai.
- Hoàn thiện kiểu dáng và cơ chế cách ly giao diện trong [src/app/adcash.css](src/app/adcash.css) và [src/components/adcash/AdcashClientAds.tsx](src/components/adcash/AdcashClientAds.tsx):
  - Định vị đối xứng 2 banner sườn trái (`.adcash-flank-left`) và sườn phải (`.adcash-flank-right`) trên desktop rộng (≥ 1380px), ẩn an toàn trên thiết bị màn hình nhỏ.
  - Duy trì luật ẩn tuyệt đối `body:has([data-backdrop])` ngăn ngừa triệt để hiện tượng che đè các tab làm việc nội bộ (`/hang-doi`, `/chat`, `/dashboard`, ...).
- Nâng cấp bộ công cụ xem quảng cáo [scripts/miner.mjs](scripts/miner.mjs) và bài kiểm thử [scripts/verifyAdcash.mts](scripts/verifyAdcash.mts):
  - `miner.mjs`: quét toàn diện cả 3 vị trí banner (flank left, flank right, leaderboard) và tối ưu hóa logic chẩn đoán render.
  - `verifyAdcash.mts`: xác thực chính xác 5 zone ID mới cùng toàn bộ kiểu dáng CSS và bộ chọn liên quan.

## 1.3.179 — Khắc phục sự cố quảng cáo đè lên giao diện Hàng Đợi và Phòng Chat (04/10/2026)

- Triệt tiêu hoàn toàn sự cố biểu ngữ 160×600 (Adcash và Adsterra) che khuất nội dung của các tab làm việc:
  - **CSS Layer ([src/app/adcash.css](src/app/adcash.css))**: Thêm luật loại trừ `body:has([data-backdrop])` cho toàn bộ các tab nội bộ (`[data-backdrop="hang-doi"]`, `[data-backdrop="chat"]`, `[data-backdrop="dashboard"]`, `[data-backdrop="profile"]`, `[data-backdrop="admin"]`, ...), lập tức ẩn hoàn toàn `.adcash-banner-160x600` và `.adsterra-flank` trước cả khi React hydrate.
  - **React/DOM Layer ([src/components/adcash/AdcashClientAds.tsx](src/components/adcash/AdcashClientAds.tsx) & [src/components/adsterra/AdsterraClientAds.tsx](src/components/adsterra/AdsterraClientAds.tsx))**: Khống chế hiển thị biểu ngữ sườn cố định duy nhất trên trang chủ công khai (`pathname === "/"`), ẩn triệt để khi chuyển sang các tab làm việc nội bộ.
  - Tinh chỉnh điểm ngắt media query màn hình sườn rộng từ `1340px` lên `1380px` để bảo đảm khoảng cách an toàn, không bao giờ chạm mép nội dung chính.
- Cập nhật bài kiểm tra tự động [scripts/verifyAdcash.mts](scripts/verifyAdcash.mts): bổ sung assertion xác minh luật CSS và hàm `pathAllowsBanner` ngăn ngừa tái diễn lỗi che khuất.

## 1.3.178 — Tích hợp quảng cáo Adcash Pop-Under (12265546) và Display 160x600 (12265554) (04/10/2026)

- Bổ sung 2 định dạng quảng cáo chính thức từ Adcash theo tài khoản nhà xuất bản:
  - **Pop-Under (Zone ID `12265546`)**: Nhúng mã khởi tạo `aclib.runPop({ zoneId: '12265546' })` trong `<head>` thông qua [src/components/AdcashAds.tsx](src/components/AdcashAds.tsx) ngay sau thư viện `aclib.js`, kích hoạt mở tab tài trợ tự nhiên khi người dùng hoặc bot tương tác trang.
  - **Display 160x600 (Zone ID `12265554`)**: Nhúng mã `aclib.runBanner({ zoneId: '12265554' })` trong khối `<div>` chuẩn của [src/components/AdcashAds.tsx](src/components/AdcashAds.tsx) theo đúng hướng dẫn của Adcash, hỗ trợ nạp SSR phục vụ phê duyệt tức thì và quản lý vòng đời DOM phía client qua [src/components/adcash/AdcashClientAds.tsx](src/components/adcash/AdcashClientAds.tsx).
  - Bổ sung kiểu dáng [src/app/adcash.css](src/app/adcash.css): cố định biểu ngữ 160×600 tại sườn trái màn hình desktop (màn hình ≥ 1340px) và căn giữa tự nhiên trên màn hình nhỏ mà không che khuất nội dung trang.
  - Đồng bộ trạng thái hiển thị theo đường dẫn: tự động ẩn biểu ngữ trên các trang nhạy cảm (`/admin`, `/login`, `/register`, `/quyen-rieng-tu`, `/chat-frame`).
- Nâng cấp bộ công cụ [scripts/miner.mjs](scripts/miner.mjs) và kịch bản kiểm thử [scripts/verifyAdcash.mts](scripts/verifyAdcash.mts):
  - `miner.mjs`: nhận diện container `#adcash-banner-160x600`, kiểm tra trạng thái nạp và click tương tác với các biểu ngữ Adcash.
  - Thêm bài kiểm thử tự động `npm run verify:adcash` để bảo đảm tính nhất quán của các mã vùng, quy tắc bật/tắt và thẻ nhúng.

## 1.3.177 — Khắc phục lỗi tràn bộ đệm PipeTransport (ERR_STRING_TOO_LONG) và chặn tải file ngầm (04/10/2026)

- Khắc phục sự cố sập tiến trình chí mạng `ERR_STRING_TOO_LONG` (Cannot create a string longer than 0x1fffffe8 characters) trong [scripts/miner.mjs](scripts/miner.mjs):
  - Tự động kiểm tra và gia cố hàm `PipeTransport2._dispatch` trong thư viện lõi `patchright-core` và `playwright-core` qua cơ chế tự sửa lỗi `ensureResilientPipeTransport`: khống chế giới hạn tích luỹ bộ đệm tối đa 16MB và bọc `try...catch` quanh `Buffer.concat().toString()` cùng `JSON.parse`, triệt tiêu hoàn toàn nguy cơ tràn bộ nhớ chuỗi V8 của Node.js khi trang đích phát luồng dữ liệu lớn.
  - Mở rộng hàm phát hiện lỗi bỏ qua được `isIgnorableProtocolError` và bộ xử lý ngoại lệ toàn cục `uncaughtException`: nhận diện `ERR_STRING_TOO_LONG` và lỗi PipeTransport như một cảnh báo mềm thay vì gọi `process.exit(1)`, giúp chuỗi ca trực của auto không bị đứt quãng giữa chừng.
  - Tối ưu hoá luồng đệ quy click `handleRecursiveAdClicks` trên trang đích: chủ động nhận diện và loại trừ các nút tải tệp tin độc hại/nặng (`[download]`, `.exe`, `.apk`, `.zip`, `.msi`, các nút mang nhãn "download", "tải về", "cài đặt", "install"), ngăn ngừa việc vô tình kích hoạt tải bộ cài đặt game dung lượng lớn qua giao thức pipe.
  - Bổ sung trình lắng nghe sự kiện `page.on("download")` và `context.on("page")` tự động huỷ bỏ lập tức mọi yêu cầu tải file ngầm từ trang đích quảng cáo.

## 1.3.176 — Tối ưu hoá nhận diện nạp Adcash AutoTag và hành vi tương tác tự nhiên (04/10/2026)

- Tối ưu hoá quy trình rà soát và tương tác quảng cáo Adcash trong [scripts/miner.mjs](scripts/miner.mjs):
  - Xây dựng hàm kiểm tra độc lập `inspectAdcashPlacements` và `inspectClickaduPlacements`: xác nhận trạng thái sẵn sàng ngay khi `window.aclib` và các kịch bản phụ trợ (`atagv2.js`, `inpagepush.js`, `videoSliderAlt.js`) được nạp, loại bỏ hoàn toàn việc chờ đợi lãng phí 8-10 giây tìm kiếm các thẻ Adsterra vốn đã tạm ngắt.
  - Phục hồi cơ chế đọc bài viết và di chuột vi mô tự nhiên `simulateHumanReading` trước khi click: không còn bị kích hoạt cưỡng chế (`ForceClick`) sớm do nhầm lẫn trạng thái thiếu quảng cáo, tạo ấn tượng hành vi người thật tự nhiên nhất với hệ thống phòng chống gian lận của Adcash.
  - Bổ sung toàn diện các bộ chọn phần tử quảng cáo Adcash và Clickadu vào danh sách dự phòng cuối chu kỳ (`candidateSelectors`), bảo đảm không bỏ sót tương tác kể cả khi Popunder gặp giới hạn tần suất (cooldown).

## 1.3.175 — Tích hợp mạng quảng cáo Adcash AutoTag, tạm dừng Adsterra và hỗ trợ chọn nhà mạng mục tiêu (04/10/2026)

- Tích hợp mạng quảng cáo Adcash và triển khai mã nhúng AutoTag:
  - Thêm cấu hình mạng Adcash trong [src/lib/adcash/config.ts](src/lib/adcash/config.ts) với khoá khu vực Zone ID `s6snqbi4sg` và thư viện kịch bản `//acscdn.com/script/aclib.js`.
  - Bổ sung thành phần [src/components/AdcashAds.tsx](src/components/AdcashAds.tsx) và máy khách [src/components/adcash/AdcashClientAds.tsx](src/components/adcash/AdcashClientAds.tsx): xuất trực tiếp các thẻ `<script id="aclib" type="text/javascript" src="//acscdn.com/script/aclib.js"></script>` và `<script type="text/javascript">aclib.runAutoTag({ zoneId: 's6snqbi4sg' });</script>` trong thẻ `<head>` tĩnh của [src/app/layout.tsx](src/app/layout.tsx) phục vụ quá trình phê duyệt và nạp định dạng AutoTag (Popunder, In-Page Push, Interstitial, Banner).
  - Cập nhật bộ điều phối nhà mạng [src/lib/ads/provider.ts](src/lib/ads/provider.ts): bổ sung tuỳ chọn `adcash` và đặt làm mặc định (`DEFAULT_AD_PROVIDER`), tự động ngắt kích hoạt Adsterra trên website theo yêu cầu tạm dừng.
- Nâng cấp bộ công cụ xem quảng cáo [run-ad-viewer.bat](run-ad-viewer.bat) và [scripts/miner.mjs](scripts/miner.mjs):
  - Bổ sung tuỳ chọn Adcash trong menu cấu hình [16] Nhà mạng quảng cáo mục tiêu với 4 lựa chọn: 1. Adcash (mặc định - Enter = 1), 2. Clickadu, 3. Adsterra, 4. Tất cả nhà mạng (`--ad-network=adcash|clickadu|adsterra|all`).
  - Tích hợp cơ chế quét phần tử quảng cáo Adcash AutoTag (`#adcash-ad-container`, `.adcash-container`, `iframe[src*="acscdn"]`, `iframe[src*="adcash"]`, `[id*="aclib"] a[href]`) vào danh sách đối tượng tương tác và danh sách cưỡng chế dự phòng.
  - Đồng bộ và mở rộng bộ kiểm thử tự động trong [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts).

## 1.3.174 — Kích hoạt trở lại mạng quảng cáo Adsterra và mặc định hỗ trợ toàn bộ nhà mạng (04/10/2026)

- Kích hoạt trở lại toàn diện mạng quảng cáo Adsterra trên website:
  - Cập nhật bộ điều phối nhà mạng quảng cáo trong [src/lib/ads/provider.ts](src/lib/ads/provider.ts): chuyển cấu hình mặc định sang `all`, cho phép toàn bộ 6 vị trí biểu ngữ (Banner), NativeBanner, SocialBar và Popunder của Adsterra hoạt động bình thường trên trang chủ song song cùng thẻ xác minh quyền sở hữu của Clickadu.
- Nâng cấp bộ công cụ xem quảng cáo [run-ad-viewer.bat](run-ad-viewer.bat) và [scripts/miner.mjs](scripts/miner.mjs):
  - Chuyển tuỳ chọn mặc định của mục [16] Nhà mạng quảng cáo mục tiêu sang Tất cả nhà mạng (`--ad-network=all`), tự động nhận diện và tương tác đồng thời cả Adsterra lẫn Clickadu.

## 1.3.173 — Thêm xác thực Clickadu, tạm dừng Adsterra và hỗ trợ chọn nhà mạng mục tiêu (04/10/2026)

- Tích hợp mạng quảng cáo Clickadu và hoàn tất xác thực quyền sở hữu website:
  - Thêm thẻ định danh xác minh `<meta name="clckd" content="e78045ddae492ded91a0b9f89210f895" />` đồng thời vào `metadata.other` và trực tiếp trong thẻ `<head>` tĩnh của [src/app/layout.tsx](src/app/layout.tsx), bảo đảm crawler phê duyệt của Clickadu nhận diện ngay từ lượt yêu cầu đầu tiên.
  - Xây dựng bộ điều phối nhà mạng quảng cáo linh hoạt trong [src/lib/ads/provider.ts](src/lib/ads/provider.ts): mặc định chuyển sang `clickadu` và tạm dừng `adsterra`, cho phép hoán đổi hoặc chạy song song qua biến môi trường `AD_PROVIDER`.
  - Bổ sung cấu hình [src/lib/clickadu/config.ts](src/lib/clickadu/config.ts), thành phần máy chủ [src/components/ClickaduAds.tsx](src/components/ClickaduAds.tsx) và máy khách [src/components/clickadu/ClickaduClientAds.tsx](src/components/clickadu/ClickaduClientAds.tsx) sẵn sàng nhận mã nhúng ngay sau khi duyệt.
  - Cập nhật cổng kiểm soát Adsterra trong [src/components/AdsterraAds.tsx](src/components/AdsterraAds.tsx) để ngắt hiển thị khi chọn Clickadu mà không làm sai lệch các bài kiểm tra cấu hình tĩnh.
- Nâng cấp bộ công cụ xem quảng cáo tự động [run-ad-viewer.bat](run-ad-viewer.bat) và [scripts/miner.mjs](scripts/miner.mjs):
  - Thêm tuỳ chọn [16] trong tệp batch cho phép người dùng lựa chọn giữa: 1. Clickadu (mặc định), 2. Adsterra, 3. Tất cả nhà mạng (`--ad-network=clickadu|adsterra|all`).
  - Tự động điều chỉnh thuật toán quét và ưu tiên click theo nhà mạng được chọn, hỗ trợ tương tác tự nhiên kích hoạt Popunder OnClick của Clickadu.

## 1.3.172 — Triệt tiêu vòng lặp click dự phòng kéo dài và cô lập chế độ Popunder + SocialBar (04/10/2026)

- Khắc phục sự cố kịch bản bị đứng hình (stuck) nhiều phút trong danh sách bộ chọn dự phòng khi chạy chế độ Popunder + SocialBar trong [scripts/miner.mjs](scripts/miner.mjs):
  - Loại bỏ hoàn toàn các bộ chọn NativeBanner (`.adsterra-native`, `#container-5e6634da84f8f263d7ab34ae152f1c8d`, `aside.adsterra-stack a`) khỏi danh sách dự phòng khi kích hoạt `FOCUS_POPUNDER_SOCIAL`, chấm dứt tình trạng auto click lặp đi lặp lại hàng chục lần vào các thẻ quảng cáo đề xuất ngoài ý muốn.
  - Tái cơ cấu thứ tự ưu tiên: thực hiện thử lại click tự nhiên Popunder ngay lập tức trước khi chuyển sang các bộ chọn khác; Popunder thường cần tương tác thứ hai để bung tab ngầm sau khi đã được kích hoạt.
  - Giới hạn nghiêm ngặt số lượt thử dự phòng: khống chế tối đa 2 lượt thử cho chế độ Popunder + SocialBar (hoặc tối đa 3 lượt cho chế độ cân bằng), đồng thời theo dõi toạ độ đã click để triệt tiêu việc click lặp lại cùng một phần tử.

## 1.3.171 — Nâng cấp cơ chế nhận diện toàn bộ biểu ngữ và tối ưu toạ độ kích hoạt Popunder (04/10/2026)

- Tối ưu hoá quy trình nhận diện và kích hoạt quảng cáo trong [scripts/miner.mjs](scripts/miner.mjs):
  - Nâng cấp bộ nhận diện biểu ngữ trong `inspectAdsterraPlacements`: quét toàn diện các khung `iframe` sẵn sàng trên mọi kích thước (728×90, 468×60, 320×50, 300×250, 160×600, 160×300), thay vì chỉ phụ thuộc vào biểu ngữ 728×90 đơn lẻ; ghi nhận trạng thái sẵn sàng ngay khi bất kỳ biểu ngữ nào tải xong nội dung sáng tạo, chấm dứt việc kích hoạt cưỡng chế (`ForceClick`) sớm khi quảng cáo vẫn đang hiển thị bình thường.
  - Tối ưu thuật toán chọn toạ độ kích hoạt Popunder trong `resolvePopunderTarget`: mở rộng giới hạn quét khối quảng cáo từ 10 lên tối đa 50 phần tử để bao quát trọn vẹn toàn bộ 6 biểu ngữ, thanh SocialBar, NativeBanner và Smartlink; đồng thời loại trừ hoàn toàn các thẻ liên kết và nút bấm (`a`, `button`, `input`) nhằm ngăn ngừa việc click nhầm làm chuyển trang khỏi trang chủ.

## 1.3.170 — Cập nhật chính xác mã cấu hình và thẻ nhúng cho toàn bộ biểu ngữ Adsterra (04/10/2026)

- Đối soát và đồng bộ toàn diện mã nhúng cho tất cả 6 định dạng Banner Adsterra theo đúng tệp kịch bản nhà cung cấp:
  - Khắc phục lỗi khoá mã biểu ngữ 320×50 trong [src/lib/adsterra/config.ts](src/lib/adsterra/config.ts): cập nhật chính xác thành `bc0a7a3ea5179c58561c3533681bd724` (bổ sung ký tự `a` bị thiếu ở cụm `7a3e`), chấm dứt tình trạng máy chủ Adsterra trả về trang lỗi HTML thay vì tệp kịch bản thực thi.
  - Chuẩn hoá cơ chế nạp biến cấu hình `atOptions` và script `invoke.js` trong [src/components/adsterra/AdsterraClientAds.tsx](src/components/adsterra/AdsterraClientAds.tsx): gán đầy đủ cả biến phạm vi toàn cục `atOptions` và `window.atOptions`, bổ sung thuộc tính `type="text/javascript"` đúng chuẩn thẻ nhúng của Adsterra.
  - Bổ sung bộ kiểm thử khẳng định giá trị mã khoá và đường dẫn kịch bản cho cả 6 kích thước biểu ngữ (728×90, 468×60, 320×50, 300×250, 160×600, 160×300) trong [scripts/verifyAdsterra.mts](scripts/verifyAdsterra.mts) nhằm ngăn ngừa tuyệt đối lỗi sai lệch mã trong tương lai.

## 1.3.169 — Bổ sung cơ chế chống treo tương tác click và tính toạ độ Popunder an toàn (04/10/2026)

- Khắc phục sự cố đứng hình (hang/stuck) trong chuỗi tương tác click tự nhiên kích hoạt Popunder và quảng cáo trong [scripts/miner.mjs](scripts/miner.mjs):
  - Bọc giới hạn thời gian nghiêm ngặt (`withTimeout`) cho toàn bộ chuỗi hành động: `performEngageAndClick` (tối đa 20s), `preClickEngagement` (tối đa 8s), `humanClick` (tối đa 8s), `client.send` (tối đa 2.5s) và `client.detach` (tối đa 1.5s). Triệt tiêu hoàn toàn nguy cơ tiến trình bị treo vĩnh viễn khi trình duyệt phân luồng hoặc Chromium hoãn phản hồi tín hiệu CDP lúc mở tab mới.
  - Tối ưu hoá luồng di chuyển chuột trong `preClickEngagement`: sử dụng trực tiếp cơ chế dispatch tích hợp của Playwright `page.mouse.move`, xoá bỏ việc liên tục tạo và giải phóng nhiều phiên CDP session con trong thời gian ngắn gây desync giao thức.
  - Tích hợp cơ chế dự phòng mềm (fallback): trong `humanClickCdp`, nếu phiên CDP gặp trục trặc, hệ thống tự động chuyển đổi êm ái sang `page.mouse` để hoàn tất cú click mà không làm gián đoạn chu kỳ.
  - Nâng cấp thuật toán chọn toạ độ click Popunder trong `resolvePopunderTarget`: tự động quét và loại trừ toàn bộ toạ độ của các khối quảng cáo (`.adsterra-unit`, `.adsterra-stack`, `.adsterra-flank`, `iframe`), ưu tiên click vào tiêu đề, đoạn văn bản ở vùng trên trang để kích hoạt Popunder thuần tuý mà không vô tình click nhầm vào NativeBanner.
  - Bổ sung thông tin tiến trình chi tiết trên màn hình console trong các bước kiểm tra mở tab Popunder.

## 1.3.168 — Tách Native Banner thành khối độc lập AdsterraNativeSlot (04/10/2026)

- Tách khối Native Banner thành component độc lập `AdsterraNativeSlot` trong [src/components/adsterra/AdsterraClientAds.tsx](src/components/adsterra/AdsterraClientAds.tsx):
  - Khắc phục triệt để hiện tượng race condition vòng đời React Portal: khi khối quảng cáo `mainStack` chuyển trạng thái render qua Portal (`createPortal`), `nativeRef` trước đây nằm ở component cha `AdsterraClientAds` chỉ chạy `useEffect` một lần lúc ban đầu khi `ref.current` còn đang là `null`, dẫn đến việc không thể tạo thẻ `<script>` và `container-5e6634da84f8f263d7ab34ae152f1c8d`.
  - Đóng gói trọn vẹn vòng đời khởi tạo của Native Banner vào `AdsterraNativeSlot`: bảo đảm khi DOM được gắn vào Portal trên trang chủ, component con tự động kích hoạt tạo thẻ `invoke.js` và thẻ container, kích hoạt tải quảng cáo Adsterra Native 100% chuẩn xác.

## 1.3.167 — Tối ưu cơ chế nhận diện nạp quảng cáo Adsterra và tránh ẩn nhầm khi tải chậm (04/10/2026)

- Tinh chỉnh cơ chế theo dõi và trạng thái nạp quảng cáo Adsterra trong [src/components/adsterra/AdsterraClientAds.tsx](src/components/adsterra/AdsterraClientAds.tsx):
  - Bổ sung trình lắng nghe sự kiện nạp thành công (`load` event) trên thẻ `invoke.js` cho cả các ô biểu ngữ (`AdsterraBannerSlot`) và Native Banner, lập tức xác nhận trạng thái sẵn sàng (`ready`) khi script được tải từ máy chủ quảng cáo.
  - Mở rộng điều kiện phát hiện quảng cáo render thành công: nhận diện thêm các phần tử DOM đặc thù của Adsterra (`[class*='atScript']`) bên cạnh thẻ `iframe`.
  - Loại bỏ hoàn toàn tình trạng tự ý ẩn quảng cáo bằng `display: none !important`: quảng cáo không còn bị gán nhầm thành `blocked` khi Adsterra phản hồi chậm hoặc chưa có nội dung (no-fill), chỉ chuyển sang `blocked` khi trình duyệt bắn sự kiện lỗi nạp (`error` event do trình chặn quảng cáo chặn thực sự).

## 1.3.166 — Khắc phục sự cố hiển thị quảng cáo Adsterra và sửa lỗi khoá mã (04/10/2026)

- Chẩn đoán toàn diện nguyên nhân khiến quảng cáo trên trang chủ không hiển thị và đối soát với tệp mã quảng cáo gốc từ bảng điều khiển Adsterra (`ads-code`):
  - Khắc phục lỗi vòng đời Portal (Double-mount unmount/remount race): trong bản 1.3.165, cụm quảng cáo trung tâm `mainStack` được dựng ở `body` trước khi đối tượng `#landing-ad-placement` được xác định, sau đó React chuyển cây DOM sang Portal khiến toàn bộ thẻ script và container `<div id="container-5e6634da84f8f263d7ab34ae152f1c8d">` bị huỷ (`unmount`). Khi container mới được tạo lại, mã nguồn `invoke.js` của Adsterra đã nạp từ trước nên không thể kích hoạt lại, dẫn đến tình trạng Native Banner bị trống và rơi vào trạng thái `blocked` (ẩn hoàn toàn sau 8 giây).
  - Khắc phục bằng cách chỉ khởi tạo `mainStack` duy nhất một lần trực tiếp vào `#landing-ad-placement` ngay khi container sẵn sàng trên trang chủ, triệt tiêu hoàn toàn sự cố huỷ DOM.
  - Sửa lỗi chính tả khoá mã biểu ngữ 320×50 trong [src/lib/adsterra/config.ts](src/lib/adsterra/config.ts): sửa `bc0a7a3ea5179c58561c3533681bd724` thành `bc0a73ea5179c58561c3533681bd724` đúng khớp 100% với tệp `Banner 320x50.png` từ bảng điều khiển Adsterra.
  - Tối ưu ngưỡng hiển thị hai banner sườn (Flank Banners) trong [src/app/adsterra.css](src/app/adsterra.css): hạ ngưỡng `@media (min-width: 1380px)` xuống `1340px` để hai banner 160×600 và 160×300 hiển thị đầy đủ trên màn hình laptop tiêu chuẩn 1366×768 px mà không bị ẩn.

## 1.3.165 — Chuyển cụm quảng cáo lên trước block tính năng, thêm banner sườn và hỗ trợ tiếng Anh mặc định (04/10/2026)

- Tái cơ cấu vị trí hiển thị quảng cáo Adsterra trên trang chủ theo yêu cầu trải nghiệm và phân bổ không gian hiển thị:
  - Di dời khối quảng cáo trung tâm (`.adsterra-stack` gồm Leaderboard 728×90, Banner phụ 468×60 / 320×50, Rectangle 300×250, Native Ads 4 cột và liên kết tài trợ Smartlink) từ vị trí đáy trang lên vị trí ngay trước section "Tính năng linh đài phục vụ tu sĩ" (`#features-heading`).
  - Sử dụng cơ chế React Portal (`createPortal`) thông qua container `#landing-ad-placement` giúp đặt đúng vị trí trực quan trên trang chủ mà không phá vỡ cấu trúc layout tổng thể và giữ trọn tính tương thích với các phép kiểm tra Adsterra tự động.
  - Bổ sung 2 banner sườn (`.adsterra-flank`): Skyscraper 160×600 bên trái (`.adsterra-flank-left`) và Skyscraper 160×300 bên phải (`.adsterra-flank-right`), định vị cố định (fixed) ở 2 bên mép layout khi màn hình máy tính rộng (desktop `min-width: 1380px`), và tự động ẩn khi thu nhỏ màn hình để tránh che lấp nội dung hoặc ảnh nền tu tiên.
- Bổ sung đa ngôn ngữ (i18n) cho trang chủ với tiếng Anh là ngôn ngữ mặc định (`default language: en`):
  - Xây dựng từ điển song ngữ [src/lib/i18n/translations.ts](src/lib/i18n/translations.ts) với văn phong tiếng Anh tự nhiên, mộc mạc, gần gũi, dịch sát nghĩa theo ngữ cảnh con người (không dùng các câu từ sáo rỗng AI slop).
  - Tích hợp `LanguageProvider` ([src/lib/i18n/context.tsx](src/lib/i18n/context.tsx)) quản lý trạng thái ngôn ngữ toàn cục, tự động lưu lựa chọn người dùng vào `localStorage` và `cookie` `app_lang`.
  - Bổ sung component chuyển đổi ngôn ngữ nhanh [src/components/LanguageToggle.tsx](src/components/LanguageToggle.tsx) (**🇬🇧 EN / 🇻🇳 VI**) trên thanh điều hướng đầu trang `SiteHeaderNav`.
  - Cập nhật toàn bộ trang chủ (`LandingView`), menu điều hướng (`SiteHeaderNav`), và chân trang (`SiteFooter`) hỗ trợ chuyển đổi mượt mà giữa tiếng Anh và tiếng Việt.

## 1.3.164 — Loại bỏ quy trình và tài liệu deploy Vercel proxy (04/10/2026)

- Ngừng hỗ trợ và loại bỏ toàn bộ ghi chú liên quan đến quy trình deploy Vercel proxy trong toàn bộ dự án:
  - Cập nhật quy trình phát hành tự động trong [AGENTS.md](AGENTS.md): loại bỏ mục tiêu `Vercel proxies (npm run deploy:proxy)` khỏi danh sách deploy bắt buộc ở bước 4 và bỏ kiểm tra `proxy results` ở bước 5.
  - Cập nhật tài liệu hạ tầng và hướng dẫn vận hành trong [deploy/oracle/README.md](deploy/oracle/README.md), kịch bản dựng nền [deploy/oracle/setup-backend.sh](deploy/oracle/setup-backend.sh) và công cụ phát hành nhanh [deploy-backend.bat](deploy-backend.bat): làm rõ việc dự án đã hoàn toàn chuyển dịch sang chạy trực tiếp trên VM OCI (`auto-hh3d.online`), không còn duy trì hệ thống trạm Vercel.
  - Đánh dấu ngừng sử dụng đối với tài liệu [deploy/vercel-proxy/README.md](deploy/vercel-proxy/README.md) và kịch bản [scripts/deployProxyShell.mts](scripts/deployProxyShell.mts).

## 1.3.163 — Tập trung Popunder và SocialBar, triệt tiêu click và impression không mong muốn cho NativeBanner (04/10/2026)

- Tối ưu hoá toàn diện cơ chế điều phối quảng cáo Adsterra: tập trung tối đa vào các định dạng quảng cáo có giá trị CPM cao (Popunder và SocialBar Floating Notification) và triệt tiêu hoàn toàn sự mất cân bằng do spam click/impression vào NativeBanner:
  - Phân tích nguyên nhân:
    1. Trong chế độ chạy ẩn (Headless), kịch bản [scripts/miner.mjs](scripts/miner.mjs) trước đây tự động cuộn trang bằng `page.locator(".adsterra-stack").scrollIntoViewIfNeeded()`, ép vùng container Native Ads (`.adsterra-native`, `.adsterra-stack`) ở chân trang lọt vào khung nhìn (viewport), kích hoạt 100% beacon Impression cho NativeBanner dù người dùng không mong muốn.
    2. Khi quảng cáo Popunder gặp thời gian giãn cách (cooldown) hoặc không mở tab mới, kịch bản fallback sang danh sách `adCandidates`. Do khối NativeBanner chứa tới 4 liên kết con (`a[target="_blank"]`) trong khi Banner 728×90 chỉ có 1–2 liên kết, các thẻ NativeBanner chiếm tới 70–80% xác suất bốc thăm ngẫu nhiên, dẫn tới việc click dồn dập vào NativeBanner.
    3. Định dạng SocialBar (`977a66f06e979e2830ee60ed1fa88533`) là thông báo nổi ở góc màn hình có CPM rất cao, nhưng trước đây kịch bản hoàn toàn không có bộ chọn (selector) và không quét SocialBar vào ứng viên click.
    4. Trình duyệt Chromium chạy ẩn thiếu cờ `--disable-popup-blocking`, tiềm ẩn nguy cơ bị trình duyệt chặn sự kiện `window.open` của Popunder ngầm.
  - Sửa đổi trong [scripts/miner.mjs](scripts/miner.mjs):
    - Khai báo bộ nhận diện SocialBar: `SOCIAL_BAR_KEY = "977a66f06e979e2830ee60ed1fa88533"` và bộ chọn `SOCIAL_BAR_SELECTOR` tương thích cả id iframe, class và thuộc tính fixed position.
    - Bổ sung cấu hình cờ `FOCUS_POPUNDER_SOCIAL` (tự động kích hoạt khi ở chế độ Headless, hoặc khi truyền các cờ `--focus-popunder-social`, `--no-native-click`, `--no-native`, `--focus-high-cpm`, biến môi trường `MINER_FOCUS_POPUNDER_SOCIAL=1`). Có thể tắt bằng `--with-native` hoặc `--no-focus-popunder-social`.
    - Thêm cờ `--disable-popup-blocking` vào danh sách Chromium launch arguments.
    - Kiểm soát Impression: Khi bật `FOCUS_POPUNDER_SOCIAL`, kịch bản bỏ qua thao tác cuộn xuống `.adsterra-stack`, chỉ cuộn nhẹ nhàng tự nhiên ở vùng nội dung (200px – 550px) để kích hoạt Popunder và SocialBar. Khối NativeBanner ở chân trang không vào viewport nên triệt tiêu việc ghi nhận Impression ngoài ý muốn.
    - Cập nhật hàm `inspectAdsterraPlacements()`: Quét và chẩn đoán sự hiện diện, kích thước và số lượng liên kết của SocialBar iframe (`Adsterra social-bar: ready`). Khi ở chế độ tập trung Popunder + SocialBar, trạng thái hoàn tất render (`isRenderFinished`) tính khi SocialBar xuất hiện hoặc Banner ready, không bắt buộc phải đợi NativeBanner.
    - Tách biệt `adCandidates`: Khi bật `FOCUS_POPUNDER_SOCIAL`, kịch bản loại trừ 100% các thẻ NativeBanner khỏi danh sách ứng viên click và danh sách cưỡng chế (force click). Đồng thời bổ sung các liên kết và iframe SocialBar vào danh sách.
    - Chiến lược click 3 tầng: Tầng 1 ưu tiên nổ Popunder theo `POPUNDER_RATIO` (80–90%). Tầng 2: nếu Popunder chưa nổ, ưu tiên click ngay vào SocialBar Floating Notification (`🔔 [SocialBar Ưu Tiên]`). Tầng 3: fallback sang Banner 728×90 hoặc Smartlink.
  - Sửa đổi trong [run-ad-viewer.bat](run-ad-viewer.bat):
    - Bổ sung mục lựa chọn cấu hình `[15] Trọng tâm định dạng quảng cáo [Popunder + SocialBar vs Balanced]`.
    - Mặc định chọn `1. Tập trung Popunder + SocialBar [Triet tieu click/impression Native - KHUYEN NGHI cho Headless]`.
  - Cập nhật [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts): Thêm các phép kiểm tra toàn diện cho `SOCIAL_BAR_KEY`, `SOCIAL_BAR_SELECTOR`, `--disable-popup-blocking`, logic `parseFocusPopunderSocial`, loại trừ Native và tuỳ chọn [15] trong file batch.

## 1.3.162 — Mở khoá chạy song song 100% không khoá Mutex cho CDP Headless đa instance (03/10/2026)

- Mở khoá và tối ưu hoá toàn diện khả năng chạy song song đa instance (`--instances=N`) trong chế độ chạy ẩn (Headless):
  - Phân tích nguyên nhân:
    1. Cơ chế `acquireCycleTurn` và `mouseMutex` ban đầu được thiết kế để phân xử lượt tương tác cho **chuột phần cứng duy nhất** của Hệ điều hành Windows (`os-mouse`, `ghub`, `winMouse.ps1`) và ngăn chặn việc các cửa sổ Chrome nổi lên cướp tiêu điểm (foreground) của nhau.
    2. Tuy nhiên, điều kiện khoá trước đây sử dụng biểu thức `isPhysicalClickMode(cycleClickMode) || INSTANCE_COUNT > 1`. Điều này vô tình ép cả các tiến trình chạy ẩn (Headless qua CDP) phải xếp hàng chờ đợi một instance duy nhất thực hiện trọn vẹn chu kỳ click, đọc landing page và dọn dẹp bộ nhớ tạm (tốn 45–90 giây mỗi chu kỳ), làm mất đi bản chất song song của đa instance.
    3. Biến lưu toạ độ chuột ảo `lastMouseX` và `lastMouseY` trước đây là biến dùng chung cấp module, dẫn tới nguy cơ các luồng chạy song song ghi đè toạ độ điểm bắt đầu của đường cong Bézier lên nhau.
    4. Thời gian khởi động so le (Staggered start) mặc định 8 giây được đặt cho chế độ GUI để tránh giật lag khi mở nhiều cửa sổ thật, nhưng với Headless thì khoảng chờ này là không cần thiết.
  - Giải pháp và sửa đổi trong [scripts/miner.mjs](scripts/miner.mjs):
    - Triệt tiêu hoàn toàn Mutex và hàng đợi xếp hàng lượt tương tác khi chạy ở chế độ Headless: `acquireCycleTurn`, `canInteractForeground`, `withForegroundSlot`, và `foregroundOwnedByOther` lập tức cấp quyền tương tác độc lập cho mọi instance.
    - Cập nhật điều kiện chuẩn bị click và khởi chạy trình duyệt: chỉ kích hoạt lượt độc quyền `needsCycleLock` và `guardLaunch` khi **không phải** Headless (`!isHeadless`).
    - Phân lập toạ độ chuột ảo theo từng instance thông qua Map `instanceMousePositions`: mỗi instance tự lưu và duy trì toạ độ chuột Bézier riêng biệt theo `instanceId`, loại bỏ hoàn toàn xung đột trạng thái chuột ảo.
    - Rút ngắn thời gian khởi động so le (Staggered start) cho Headless từ 8 giây xuống còn 3 giây mỗi instance, đủ để giãn đều tải I/O khởi tạo profile tạm và kết nối proxy mà không làm chậm nhịp chạy.
    - Cập nhật thông tin nhật ký khởi động hiển thị rõ ràng: `(Chế độ chạy song song đa instance — Chạy ngầm 100% không khoá Mutex)`.
  - Cập nhật [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts): Bổ sung các phép kiểm tra tính phân lập toạ độ chuột ảo, bỏ qua khoá Mutex và khởi động nhanh cho Headless đa instance.

## 1.3.161 — Tối ưu chế độ Headless và khắc phục ghi nhận Impression cho mạng quảng cáo (03/10/2026)

- Khắc phục sự cố mạng quảng cáo (Adsterra, Google AdSense, ...) không ghi nhận lượt hiển thị (Impressions) khi chạy ở chế độ chạy ẩn (Headless):
  - Nguyên nhân:
    1. Trình duyệt Chromium trong chế độ `--headless` hoặc `--headless=new` mặc định gửi trường tiêu đề mạng `sec-ch-ua` chứa nhãn `"HeadlessChrome"` trong User-Agent Client Hints. Các mạng quảng cáo và hệ thống kiểm duyệt traffic tự động (Adsterra, ProTrafficInspector, AQML) phát hiện và loại bỏ trực tiếp yêu cầu từ rìa mạng, không trả banner và không đếm pixel impression.
    2. Chế độ Headless thiếu các cờ hỗ trợ bộ kết xuất WebGL và tăng tốc đồ hoạ (`--enable-unsafe-swiftshader`, `--use-gl=angle`, `--enable-webgl`), dẫn tới cảnh báo huỷ bỏ WebGL khiến script phân tích anti-fraud gắn nhãn bot.
    3. Chromium ở chế độ chạy ẩn mặc định giới hạn kích thước cửa sổ 800×600 nếu không truyền đối số `--window-size` tường minh, gây co cụm bố cục trang và ngăn banner 728×90 nạp iframe chuẩn.
    4. Trình duyệt tự động hạ xung nhịp vòng lặp hoạt ảnh (RAF) và bộ đếm thời gian khi trang chạy nền/ngầm, khiến bộ quan sát `IntersectionObserver` không kịp kích hoạt ngưỡng đo thời lượng xem tối thiểu (IAB 1-second viewability).
    5. Cờ tự động hoá `navigator.webdriver` và tiêu điểm trang `document.hasFocus()` chưa được chuẩn hoá triệt để qua CDP.
  - Sửa đổi trong [scripts/miner.mjs](scripts/miner.mjs) và [scripts/minerFingerprint.mjs](scripts/minerFingerprint.mjs):
    - Bổ sung `--disable-features=UserAgentClientHint` trong chế độ chạy ẩn để triệt tiêu hoàn toàn rò rỉ `"HeadlessChrome"` ở tầng tiêu đề mạng HTTP.
    - Cấu hình `--window-size=${width},${height}` khớp chính xác với độ phân giải màn hình của hồ sơ vân tay thiết bị được chọn.
    - Bổ sung các cờ tối ưu đồ hoạ và ngăn chặn bóp nghẹt xung nhịp trang: `--enable-unsafe-swiftshader`, `--use-gl=angle`, `--ignore-gpu-blocklist`, `--enable-webgl`, `--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding`.
    - Kích hoạt giả lập tiêu điểm liên tục qua CDP `Emulation.setFocusEmulationEnabled` trên mọi tab và frame để `document.hasFocus()` luôn trả về `true`.
    - Chuẩn hoá `Navigator.prototype.webdriver` trả về `false` và tiêm `navigator.userAgentData` chính xác không chứa dấu vết Headless.
    - Đảm bảo thời gian dừng khung nhìn (dwell time) tối thiểu 1.5–2.5s trước khi điều hướng kể cả khi cưỡng chế click, giúp các vị trí quảng cáo đã render hoàn tất gửi beacon `impr.gif`, `ren.gif`, `pixel/ase` hợp lệ.
  - Nâng cấp [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) kiểm chứng các cờ chống rò rỉ Headless và giả lập tiêu điểm.
  - Tối ưu kịch bản triển khai [scripts/deployBackend.mts](scripts/deployBackend.mts): bổ sung keepalive `ServerAliveInterval=15` và bảo toàn gói nén cho đến khi hoàn tất kiểm tra trạng thái dịch vụ.

## 1.3.160 — Khắc phục chế độ chạy ẩn Headless trong kịch bản run-ad-viewer.bat (03/10/2026)

- Khắc phục triệt để sự cố chế độ chạy ẩn (Headless) vẫn làm bật cửa sổ Google Chrome và cướp chuột trên Windows:
  - Nguyên nhân:
    1. Trong kịch bản [run-ad-viewer.bat](run-ad-viewer.bat), khi chạy 1 instance (`INPUT_INSTANCES=1`), kịch bản mặc định gán cờ `--my-chrome`. Cờ này kích hoạt kết nối CDP tới cổng 9222 mở trình duyệt Chrome thật trên máy tính với cửa sổ đồ hoạ toàn màn hình. Khi người dùng chọn chế độ chạy ẩn (`INPUT_HEAD=2`), cờ `--my-chrome` không được xoá bỏ và cờ `--head` chỉ bị bỏ trống thay vì truyền rõ ràng `--headless`.
    2. Trong [scripts/miner.mjs](scripts/miner.mjs), điều kiện kiểm tra `isHeadless` phụ thuộc vào `cycleClickMode !== "os-mouse"`. Vì tuỳ chọn click mặc định trong file batch là `os-mouse` (chuột phần cứng Windows qua `winMouse.ps1`), `isHeadless` bị đánh giá thành `false`, vô hiệu hoá hoàn toàn chế độ chạy ẩn và buộc Chromium mở cửa sổ thật.
    3. Các hàm điều phối giao diện (`ensureWindowMaximized`, `maximizeAndFocusWindow`, `focusInstanceWindow`, `page.bringToFront`) vẫn được gọi dẫn tới việc kích hoạt và cướp tiêu điểm cửa sổ.
  - Sửa đổi trong [run-ad-viewer.bat](run-ad-viewer.bat):
    - Khi chọn chế độ Chạy ẩn (`INPUT_HEAD=2`): Thiết lập `ARG_HEAD=--headless`.
    - Tự động chuyển chế độ click sang CDP Input Dispatch (`ARG_CLICK_MODE=--click-mode=cdp`) nếu người dùng chọn hoặc để mặc định chuột phần cứng/thủ công (`os-mouse`, `ghub`, `manual`).
    - Tự động xoá cờ `ARG_MY_CHROME` khi chạy ẩn để Chromium sử dụng profile độc lập chạy ngầm hoàn toàn mà không đụng tới Chrome desktop thật.
  - Sửa đổi trong [scripts/miner.mjs](scripts/miner.mjs):
    - Bổ sung nhận diện cờ `--headless` (`IS_EXPLICIT_HEADLESS`) từ CLI và biến môi trường.
    - Trong `runOneCycle()`: Tự động vô hiệu hoá `useMyChrome` khi chạy ẩn và chuyển đổi an toàn các chế độ click chuột phần cứng sang `cdp` (Bézier curve trên CDP Input Dispatch).
    - Thiết lập chuẩn xác `launchOptions.headless = isHeadless` kèm cờ `--headless=new` và bỏ cờ `--start-maximized` khi chạy ẩn.
    - Bỏ qua các thao tác đưa cửa sổ lên foreground, phóng to toàn màn hình (`maximizeAndFocusWindow`), thu nhỏ cửa sổ (`minimizeInstanceWindow`) và chuyển tab khi `isHeadless` là `true`.
    - Hiển thị rõ ràng trạng thái chế độ hiển thị (Chạy ẩn / Hiện cửa sổ) trên nhật ký khởi động `main()`.
  - Cập nhật kiểm chứng [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) và kiểm tra kết dòng [scripts/verifyBatchEol.mjs](scripts/verifyBatchEol.mjs).

## 1.3.159 — Khôi phục quảng cáo đề xuất nội dung NativeBanner trên website (03/10/2026)

- Khôi phục định dạng quảng cáo NativeBanner (tỷ lệ 4:1) trong khu vực tài trợ của website:
  - Cập nhật [src/components/adsterra/AdsterraClientAds.tsx](src/components/adsterra/AdsterraClientAds.tsx):
    - Tái nhập container ID `ADSTERRA_NATIVE_CONTAINER_ID` và script nhúng `ADSTERRA_NATIVE_SCRIPT_SRC`.
    - Tái lập trạng thái `nativeStatus` và ref `nativeRef`, lắng nghe sự kiện render và kích hoạt `watchForRenderedAd` để giám sát trạng thái tải.
    - Đặt lại vùng chứa thẻ `<div className="adsterra-unit adsterra-native" />` tại cột trung tâm bên dưới banner 300x250.
  - Cập nhật [src/app/adsterra.css](src/app/adsterra.css): Khôi phục định dạng chiều cao tối thiểu (`min-height: 96px`) và padding cho lớp `.adsterra-native`.
  - Cập nhật [scripts/verifyAdsterra.mts](scripts/verifyAdsterra.mts): Kiểm chứng script nạp NativeBanner, cờ `dataset.cfasync = "false"`, trạng thái DOM và CSS liên quan.

## 1.3.158 — Tối ưu hoá SEO toàn diện, chuẩn hoá Schema JSON-LD và sơ đồ trang (03/10/2026)

- Triển khai tối ưu hoá SEO toàn diện nhằm tăng chất lượng xếp hạng trang web và hưởng lợi cho doanh thu quảng cáo (Google AdSense, Adsterra):
  - Khởi tạo module quản trị SEO tập trung [src/lib/seo/site.ts](src/lib/seo/site.ts): Đóng gói nguồn chân lý duy nhất cho danh tính website, canonical URL, từ khoá meta, danh sách route sitemap, tiền tố loại trừ cho robots.txt, nội dung FAQ và bộ sinh Schema.org JSON-LD.
  - Tạo [src/app/robots.ts](src/app/robots.ts): Khai báo tệp `robots.txt` chuẩn Next.js App Router, mở quyền crawl cho các trang công khai (`/`, `/quyen-rieng-tu`, `/ten-mien`, `/login`, `/register`) và chặn triệt để các đường dẫn nội bộ/riêng tư (`/api/`, `/admin`, `/dashboard`, `/hang-doi`, `/be-quan`, `/chat`, `/chat-frame`) nhằm bảo vệ crawl budget và tránh đánh giá trang rỗng.
  - Tạo [src/app/sitemap.ts](src/app/sitemap.ts): Tự động phát hành `sitemap.xml` tiêu chuẩn chứa các trang công khai kèm tần suất cập nhật và mức ưu tiên (`priority`), hỗ trợ bot tìm kiếm lập chỉ mục nhanh chóng.
  - Cập nhật [src/app/layout.tsx](src/app/layout.tsx): Bổ sung `metadataBase`, URL canonical, OpenGraph metadata, thẻ Twitter Card (`summary_large_image`), chỉ dẫn robots Googlebot và danh mục icon/favicon cho trang.
  - Cập nhật [src/app/page.tsx](src/app/page.tsx):
    - Tích hợp dữ liệu có cấu trúc Schema.org JSON-LD dạng `@graph` kết hợp các thực thể `Organization`, `WebSite`, `WebApplication`, và `FAQPage`.
    - Mở rộng nội dung ngữ nghĩa phong phú giải quyết triệt để cảnh báo thin content từ các mạng quảng cáo: bổ sung 6 khối tính năng chi tiết (`LANDING_FEATURES`), 4 bước nhập môn (`LANDING_STEPS`), và khu vực hỏi đáp tương tác (`LANDING_FAQ`) với các thẻ `<details>`/`<summary>` khớp 100% nội dung Schema JSON-LD.
  - Tạo công cụ đồ hoạ [scripts/generateSeoAssets.mjs](scripts/generateSeoAssets.mjs) dùng `sharp`:
    - Tạo ảnh mạng xã hội OpenGraph [public/og-image.jpg](public/og-image.jpg) (1200x630) chất lượng cao tối ưu dung lượng (~102KB).
    - Tạo biểu tượng ứng dụng [public/icon.png](public/icon.png) (512x512) và [public/favicon.ico](public/favicon.ico).
  - Bổ sung bộ kiểm tra toàn diện [scripts/verifySeo.mts](scripts/verifySeo.mts) và tích hợp lệnh `npm run verify:seo` trong [package.json](package.json).
  - Tinh chỉnh chữ ký môi trường trong [scripts/activeStationPg.mts](scripts/activeStationPg.mts) và [scripts/newGithubStation.mts](scripts/newGithubStation.mts) để bảo đảm `npm run typecheck:scripts` luôn xanh sạch.

## 1.3.157 — Khắc phục sự cố ngắt kết nối CDP khi dọn dẹp cache và đóng tab (03/10/2026)

- Khắc phục triệt để lỗi ngoại lệ `ProtocolError: Protocol error (Network.setCacheDisabled): Internal server error, session closed`:
  - Nguyên nhân: Trong động cơ Patchright (`patchright-core`), khi một tab/popup mới được khởi tạo (từ popup Popunder hoặc click đệ quy `a[target="_blank"]`), hàm khởi tạo tự động gọi `this._networkManager.setRequestInterception(true)` bất đồng bộ mà không thể await trong constructor. Khi tab đó hoặc browser context bị đóng lại ở cuối chu kỳ hoặc trong quá trình xoá cache, phiên CDP (session) đóng trước khi lệnh `Network.setCacheDisabled` ngầm hoàn tất, dẫn tới Promise nội bộ của thư viện bị reject với lỗi `session closed`. Khi Node.js v15+ gặp Promise rejection không bắt được, nó kích hoạt `triggerUncaughtException` làm dừng tiến trình auto.
  - Sửa đổi trong [scripts/miner.mjs](scripts/miner.mjs):
    - Đăng ký hàm `isIgnorableProtocolError` nhận diện chính xác các lỗi phiên CDP / socket / target bị đóng ngầm (`session closed`, `target closed`, `Network.setCacheDisabled`, `Network.clearBrowserCache`).
    - Lắng nghe sự kiện `process.on("unhandledRejection")` và `process.on("uncaughtException")` toàn cục để nuốt an toàn các lỗi session closed nội bộ của Patchright/Playwright, ngăn chặn sập tiến trình auto đột ngột.
    - Trong `handleRecursiveAdClicks`: Bảo vệ `withTimeout(newPage.close().catch(() => {}), 2500)` và tự động nhận diện, đóng mọi tab phụ rác do click đệ quy mở thêm trong context.
    - Trong `cleanupAllBrowserData`: Bọc các lệnh gửi CDP qua `client.send` trong cấu trúc `try/catch/finally` và bảo đảm `client.detach().catch(() => {})` luôn được thực hiện an toàn.
    - Trong khối `finally` của `runOneCycle()`: Tự động đóng tất cả các tab popup phụ còn sót lại trước khi gọi dọn dẹp cache, và đóng toàn bộ tab trước khi gọi `context.close()`.
  - Cập nhật [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) kiểm chứng việc xử lý ngoại lệ bất đồng bộ và chống sập do protocol error.

## 1.3.156 — Gỡ bỏ quảng cáo NativeBanner và nâng xác suất click Popunder lên 80% (03/10/2026)

- Gỡ bỏ hoàn toàn loại quảng cáo NativeBanner (4:1) khỏi website:
  - Cập nhật [src/components/adsterra/AdsterraClientAds.tsx](src/components/adsterra/AdsterraClientAds.tsx): Loại bỏ slot container NativeBanner (`ADSTERRA_NATIVE_CONTAINER_ID`), script nhúng `ADSTERRA_NATIVE_SCRIPT_SRC`, ref `nativeRef`, trạng thái `nativeStatus` và hiệu ứng gắn thẻ DOM tương ứng.
  - Cập nhật [src/app/adsterra.css](src/app/adsterra.css): Xoá các định kiểu CSS cho class `.adsterra-native`.
  - Cập nhật [scripts/verifyAdsterra.mts](scripts/verifyAdsterra.mts): Cập nhật phép kiểm xác nhận mã nguồn website không còn chứa script và container của NativeBanner.
- Nâng cấp kịch bản tự động xem quảng cáo [scripts/miner.mjs](scripts/miner.mjs):
  - Bổ sung cấu hình xác suất click Popunder `POPUNDER_RATIO` (mặc định 80% = 0.8), hỗ trợ tuỳ biến qua cờ CLI `--popunder-ratio`, `--popunder-prob`, `--popunder-probability`, `--popunder-rate` hoặc biến môi trường `MINER_POPUNDER_RATIO`.
  - Cập nhật `runOneCycle()`: Trong chế độ tự động, quay số xác suất (`Math.random() < POPUNDER_RATIO`). Khi đạt xác suất 80%, auto ưu tiên kích hoạt click tự nhiên trên trang để kích nổ Popunder trước; nếu Popunder gặp cooldown từ mạng quảng cáo thì tự động chuyển sang click banner dự phòng. Trong 20% còn lại, auto ưu tiên click banner trước với Popunder là phương án dự phòng.
  - Xây dựng hàm `resolvePopunderTarget(page)`: Tính toán thông minh toạ độ click tự nhiên trong các thẻ nội dung (`main`, `article`, `section`, `.container`, `p`, tiêu đề) hoặc trong vùng trung tâm an toàn của khung nhìn (viewport), tương thích mượt mà cả desktop lẫn mobile.
  - Cập nhật hàm `inspectAdsterraPlacements`: Điều chỉnh điều kiện kiểm tra `terminal` và cờ `allReady` để nhận biết khi trang không có slot native (`!nativeSlotFound`), đảm bảo chu kỳ render hoàn tất ngay khi banner sẵn sàng mà không bị chờ quá hạn vô ích.
  - Hiển thị tỷ lệ ưu tiên click Popunder trong nhật ký khởi động `main()`.
- Cập nhật kịch bản Windows [run-ad-viewer.bat](run-ad-viewer.bat):
  - Bổ sung mục lựa chọn `[14] Xac suat uu tien click quang cao Popunder [Popunder Ratio]` với mặc định 80%, tự động tổng hợp tham số `--popunder-ratio` vào chuỗi thực thi.
- Cập nhật kiểm tra sức khoẻ [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts):
  - Bổ sung bộ kiểm tra phân giải tỷ lệ Popunder `parsePopunderRatio`, kiểm chứng việc chuyển giao tham số trong batch file và điều kiện `allReady` linh hoạt.

## 1.3.155 — Bổ sung tuỳ chọn tự nhập thiết bị giả lập cụ thể theo ý muốn (03/10/2026)

- Bổ sung tuỳ chọn cho phép người dùng tự nhập thiết bị hoặc hệ điều hành giả lập cụ thể:
  - Cập nhật kịch bản Windows [run-ad-viewer.bat](run-ad-viewer.bat): Mở rộng mục lựa chọn `[9] Thiet bi gia lap`, thêm tuỳ chọn `4. Tu nhap thiet bi cu the [vi du: iPhone 15, Pixel 8, Galaxy S24, Windows, macOS...]`. Người dùng có thể chọn `4` rồi nhập tên thiết bị hoặc gõ trực tiếp tên thiết bị ngay tại dấu nhắc. Tự động bọc tham số `--device="%CUSTOM_DEVICE%"` vào chuỗi thực thi.
  - Cập nhật [scripts/minerFingerprint.mjs](scripts/minerFingerprint.mjs):
    - Mở rộng hàm `parseDeviceMode` để nhận diện chuỗi thiết bị tuỳ chỉnh của người dùng thay vì chỉ giới hạn ở `desktop` / `mobile` / `random`.
    - Bổ sung hàm `resolveCustomDevice` có khả năng phân tích và khớp thiết bị thông minh: nhận diện hệ điều hành máy tính (`windows`, `macos`, `linux`), hệ điều hành di động (`android`, `ios`), các dòng iPhone/iPad (`iPhone 11` đến `iPhone 16 Pro Max`, `iPad Pro`, `iPad Air`), các dòng điện thoại Android phổ biến (`Galaxy S24 Ultra`, `Galaxy S24`, `Galaxy S23`, `Galaxy A55`, `Pixel 8/9`, `Xiaomi 14`, `Redmi`, `OPPO`, `vivo`).
    - Nâng cấp `pickFingerprintProfile` để xây dựng vân tay phần cứng (màn hình, DPR, GPU WebGL, số nhân CPU, bộ nhớ RAM, Client Hints model) khớp chính xác với thiết bị người dùng chỉ định.
    - Cập nhật `platformToken` và `navigatorPlatform` hỗ trợ đầy đủ nhận diện thiết bị iPad.
  - Cập nhật [scripts/miner.mjs](scripts/miner.mjs): Tự động loại bỏ dấu nháy thừa trong `getCliArg` và hiển thị chi tiết tên thiết bị tuỳ chỉnh trên nhật ký khởi động.
  - Cập nhật kiểm tra [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) kiểm chứng toàn diện cơ chế phân giải thiết bị tuỳ chỉnh và tuỳ chọn mới trong file batch.

## 1.3.154 — Tuỳ chỉnh thời gian tối đa chờ render Adsterra và cơ chế cưỡng chế click quảng cáo ngay lập tức (03/10/2026)

- Cho phép người dùng thiết lập thời gian tối đa chờ render quảng cáo Adsterra:
  - Bổ sung cờ CLI `--render-timeout=<giây|ms>`, `--ad-timeout`, `--max-render-wait`, `--ad-render-timeout` và biến môi trường `MINER_RENDER_TIMEOUT_MS`, `MINER_RENDER_TIMEOUT`, `MINER_AD_READY_TIMEOUT_MS` (mặc định 10 giây).
  - Bổ sung mục lựa chọn `[13] Thoi gian toi da cho render quang cao Adsterra [Render Timeout]` trong kịch bản Windows [run-ad-viewer.bat](run-ad-viewer.bat), cho phép người dùng nhập trực tiếp số giây hoặc mili-giây mong muốn trước khi khởi chạy.
- Cơ chế cưỡng chế click quảng cáo ngay lập tức (Force Click) khi quá hạn chờ:
  - Khi Adsterra gặp mạng chậm hoặc render quá thời gian tối đa mà chưa sẵn sàng (`!isRenderFinished`), auto tự động kích hoạt chế độ cưỡng chế (`isForceClick = true`).
  - Bỏ qua toàn bộ thời gian dừng đọc bài viết giả lập người thật để tiết kiệm thời gian, tiến hành tìm kiếm và click quảng cáo ngay lập tức.
  - Quét toàn bộ các iframe banner chưa sẵn sàng (quét link bên trong hoặc click trực tiếp vào thẻ iframe), liên kết native trong container Adsterra, Smartlink và các vùng chứa slot quảng cáo dự phòng (`.adsterra-banner`, `.adsterra-native`, `.adsterra-stack`).
  - Thông báo chi tiết trạng thái `[ForceClick]` trên nhật ký và chuyển ngay sang tương tác trang đích.
- Cập nhật kiểm tra sức khoẻ [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) xác thực cơ chế phân tích cấu hình timeout render và cưỡng chế click khi quá hạn.

## 1.3.153 — Khắc phục lỗi tiện ích CanvasBlocker không xuất hiện khi chạy 1 instance duy nhất (03/10/2026)

- Khắc phục sự cố tiện ích CanvasBlocker không hiển thị trên trình duyệt khi chỉ chạy 1 instance:
  - Nguyên nhân: Trong kịch bản Windows [run-ad-viewer.bat](run-ad-viewer.bat), khi người dùng chọn chạy 1 instance (`INPUT_INSTANCES=1`), kịch bản tự động gán cờ `ARG_MY_CHROME=--my-chrome`. Cờ này kích hoạt cơ chế kết nối CDP tới cổng 9222 gắn với thư mục User Data cá nhân của Chrome máy tính. Vì Google Chrome có cơ chế bảo mật nghiêm ngặt chặn nạp extension chưa đóng gói (`--load-extension`) vào thư mục User Data thật và phiên CDP đang mở sẵn không thể nạp thêm tiện ích, dẫn tới việc CanvasBlocker hoàn toàn không xuất hiện trên giao diện trình duyệt khi chạy 1 instance.
  - Sửa đổi trong [run-ad-viewer.bat](run-ad-viewer.bat): Khi người dùng bật tiện ích CanvasBlocker (`INPUT_CB=2` / `defined ARG_CB`), tự động xoá bỏ cờ `--my-chrome` ngay cả khi chỉ chạy 1 instance, chuyển sang chế độ hồ sơ độc lập để Chromium nạp trọn vẹn tiện ích mở rộng và bật sẵn Developer Mode.
  - Sửa đổi trong [scripts/miner.mjs](scripts/miner.mjs):
    - Trong `runOneCycle()`: Khi `extensionPath` được chỉ định (CanvasBlocker được bật), tự động vô hiệu hoá `useMyChrome` và bỏ qua kết nối CDP vào profile cá nhân, chuyển sang khởi chạy qua `launchPersistentContext` với hồ sơ độc lập để đảm bảo `--load-extension` và Developer Mode luôn hoạt động 100%.
    - Trong `runWorkerLoop()`: Bổ sung điều kiện `requiresIsolatedProfile = Boolean(extPath)` để luôn tạo `sharedProfileDir` và gọi `prepareExtensionProfile()` khi CanvasBlocker được bật, bất kể người dùng có truyền `--my-chrome` từ dòng lệnh hay không.
  - Cập nhật kiểm tra [scripts/verifyminerHealth.mts](scripts/verifyminerHealth.mts) để kiểm chứng cơ chế bỏ qua `--my-chrome` khi có CanvasBlocker và đảm bảo `run-ad-viewer.bat` xoá cờ `--my-chrome` khi bật tiện ích.

## 1.3.152 — Cập nhật menu cấu hình thời gian hover trong script chạy nhanh run-ad-viewer.bat (03/10/2026)

- Cập nhật kịch bản Windows [run-ad-viewer.bat](run-ad-viewer.bat):
  - Bổ sung mục lựa chọn `[12] Thoi gian re chuot tren quang cao truoc khi click [Hover Engagement]`, cho phép người dùng nhập trực tiếp số giây (ví dụ `3`, `4`), khoảng thời gian (ví dụ `2-5`), hoặc mili-giây (`3000`). Nếu để trống sẽ sử dụng mặc định (1.2 - 2.5s).
  - Tự động truyền cờ `--hover=%INPUT_HOVER%` vào chuỗi tham số thực thi `FINAL_ARGS`.
  - Đảm bảo kết dòng tệp batch chuẩn CRLF theo đúng quy chuẩn `verify:bat-eol`.

## 1.3.151 — Cấu hình thời gian hover quảng cáo tuỳ chọn và ngăn chặn che khuất cửa sổ đa instance (03/10/2026)

- Bổ sung tính năng cho phép người dùng chỉ định thời gian rê chuột lượn (hover) trên quảng cáo trước khi click:
  - Hỗ trợ cờ dòng lệnh `--hover=<giây|khoảng>`, `--hover-sec=<giây>`, `--hover-ms=<ms|khoảng>`, `--hover-min-ms` và `--hover-max-ms`, cùng các biến môi trường tương ứng (`MINER_HOVER`, `MINER_HOVER_SEC`, `MINER_HOVER_MS`).
  - Hỗ trợ chỉ định thời gian cố định (ví dụ `--hover=3` hoặc `--hover-ms=3000`) hoặc khoảng thời gian ngẫu nhiên (ví dụ `--hover=2-5` hoặc `--hover=1.5s`).
  - Áp dụng thống nhất trên toàn bộ các engine click: chuột phần cứng OS (`scripts/winMouse.ps1`), hỗ trợ Logitech G-HUB, CDP và Playwright mouse API.
  - Tự động điều chỉnh thời gian chờ (timeout) của tiến trình điều khiển chuột Windows để đảm bảo không bị ngắt quãng khi thời gian hover kéo dài.
- Khắc phục triệt để hiện tượng cửa sổ đang click bị các cửa sổ instance khác hoặc tab tiện ích che khuất:
  - Cập nhật `scripts/winMouse.ps1`: Bổ sung cờ `-minimize` và cơ chế tự động thu nhỏ (`SW_SHOWMINNOACTIVE = 7`) toàn bộ các cửa sổ Chrome của các instance khác xuống taskbar khi instance hiện tại kích hoạt tương tác, đồng thời sử dụng `BringWindowToTop`, `SwitchToThisWindow` và `SW_MAXIMIZE` để đảm bảo cửa sổ active luôn chiếm trọn màn hình.
  - Tự động phát hiện và đóng ngay lập tức các tab giới thiệu/cài đặt do tiện ích CanvasBlocker tự ý mở (`presets.html`, `options.html`, `settings.html`) ngay từ khi khởi chạy trình duyệt và khi có sự kiện mở tab mới.
  - Bổ sung cơ chế bảo vệ thẻ định danh instance (`[miner-Inst-$instanceId]`) trong `document.title` thông qua việc can thiệp getter/setter của `document.title` và vòng lặp kiểm tra định kỳ trong `addInitScript`, ngăn chặn các trang web (như thông báo tin nhắn mới) xoá mất thẻ định danh.
  - Bổ sung hàm `minimizeInstanceWindow()` trong `scripts/miner.mjs` để thu nhỏ ngay các instance phụ khi đang có instance khác nắm lượt tương tác.

## 1.3.150 — Ngăn chặn triệt để cửa sổ khởi động cướp focus và chuột khi chạy đa instance (03/10/2026)

- Khắc phục triệt để hiện tượng instance khởi động (startup hoặc đầu chu kỳ mới) cướp tiêu điểm cửa sổ (OS window focus) và chuột vật lý từ instance đang trong lượt tương tác:
  - Loại bỏ cờ `--start-maximized` khi khởi chạy Chromium ở chế độ đa instance (`INSTANCE_COUNT > 1`), ngăn Windows OS tự động đưa cửa sổ mới mở lên hàng đầu.
  - Vô hiệu hoá việc gọi `maximizeAndFocusWindow()`, `ensureWindowMaximized()` và `page.bringToFront()` trong giai đoạn khởi động hoặc trước lượt tương tác khi chạy đa instance. Cửa sổ chỉ được phóng to và kích hoạt lên foreground khi instance đó đã chính thức nhận lượt độc quyền (`acquireCycleTurn`).
  - Nâng cấp `organicScroll()`: Khi chạy đa instance và chưa nắm lượt tương tác, cuộn trang hoàn toàn qua DOM `window.scrollBy({ behavior: "smooth" })` thay vì `page.mouse.wheel()`, loại bỏ hoàn toàn xung đột hệ thống chuột.
  - Nâng cấp `simulateHumanReading()`: Chỉ rê chuột vi mô (`page.mouse.move()`) khi đang nắm lượt tương tác (`canInteractForeground`). Khi chưa có lượt, chỉ dừng đọc tự nhiên và cuộn nhẹ qua DOM, tuyệt đối không chạm vào chuột.
  - Bổ sung hàm `tagInstancePage()` tự động gắn thẻ `[miner-Inst-$instanceId]` vào tiêu đề trang ngay khi mở trang, tải xong DOM và mở tab popup mới.
  - Cập nhật `scripts/winMouse.ps1`: Tự động thử lại nhận diện cửa sổ theo thẻ `[miner-Inst-$instanceId]` tối đa 10 lần (100ms/lần). Khi chỉ định `instanceId`, tuyệt đối không fallback sang cửa sổ Chrome của instance khác. Bổ sung chế độ kích hoạt/phóng to nhanh không rê chuột (`-targetX 0 -targetY 0 -click 0`).
  - Mở rộng `guardLaunch`: Bảo vệ khởi chạy trình duyệt mới cho toàn bộ các chế độ khi chạy đa instance (`INSTANCE_COUNT > 1`), không để instance mới mở cửa sổ trong lúc instance khác đang tương tác.
  - Tăng khoảng thời gian giãn cách khởi động so le ban đầu (`staggerDelayMs`) từ 6s lên 8s/instance.

## 1.3.149 — Khoá độc quyền tương tác quảng cáo theo trọn chu kỳ cho chế độ đa instance (03/10/2026)

- Chuyển đổi cơ chế điều phối tương tác đa instance trong `scripts/miner.mjs`:
  - Trước đây, `mouseMutex` chỉ khoá theo từng cú click riêng lẻ rồi nhả ngay; khi chạy song song nhiều instance, instance A click xong chưa kịp kết thúc chu kỳ thì instance B đã chen ngang giành quyền click, dẫn tới tình trạng cướp cửa sổ foreground lẫn nhau, làm gián đoạn việc nhận diện tab quảng cáo và khiến 1 chu kỳ bị click lặp lại 2 lần gây lãng phí thời gian.
  - Nay nâng cấp thành lượt tương tác độc quyền theo trọn chu kỳ (`acquireCycleTurn` / `releaseCycleTurn`): Instance nào bắt đầu bước click quảng cáo sẽ giữ độc quyền toàn bộ thao tác (tiếp cận, click quảng cáo, đọc trang đích, click đệ quy và dọn dẹp phiên duyệt).
  - Chỉ khi instance hiện tại kết thúc hoàn toàn chu kỳ (`runOneCycle` finally), lượt tương tác mới được nhả cho instance tiếp theo trong hàng đợi.
  - Các bước tải trang web ban đầu, kiểm tra render Adsterra và đọc lướt bài viết vẫn được thực hiện song song hoàn toàn giữa các instance để tối ưu thời gian.
- Ngăn chặn triệt để hiện tượng cướp cửa sổ foreground (`foregroundOwnedByOther` & `withForegroundSlot`):
  - Các instance đang chờ tới lượt sẽ không gọi `bringToFront()` hoặc phóng to cửa sổ làm che khuất instance đang click.
  - Việc mở cửa sổ trình duyệt mới (`chromium.launchPersistentContext`) được bảo vệ bằng khe an toàn để không đè lên cửa sổ đang tương tác chuột thật.
- Cập nhật kiểm thử `scripts/verifyminerHealth.mts`: Bổ sung kiểm tra `acquireCycleTurn`, `releaseCycleTurn`, `withForegroundSlot` và `foregroundOwnedByOther`.

## 1.3.148 — Sửa nạp tiện ích CanvasBlocker và kích hoạt Developer Mode trên toàn bộ chế độ (03/10/2026)

- Sửa lỗi nạp tiện ích CanvasBlocker trong `scripts/miner.mjs`:
  - Trước đây trong `runOneCycle()`, điều kiện nạp tiện ích bị ràng buộc bởi `if (extensionPath && isTempProfile)`. Khi chạy bình thường hoặc chạy đa instance, hệ thống sử dụng thư mục hồ sơ cố định theo phiên (`sharedProfileDir`) khiến `isTempProfile` bằng `false`, dẫn tới việc Chromium hoàn toàn không nhận được cờ `--load-extension` và `--disable-extensions-except`. Đã chuyển điều kiện thành `if (extensionPath)` để tiện ích luôn luôn được nạp khi người dùng bật CanvasBlocker trên cả chế độ 1 instance lẫn nhiều instance.
  - Chuẩn hoá hàm `resolveExtensionPath()` để luôn trả về đường dẫn tuyệt đối chuẩn hoá thông qua `path.resolve()`, đồng thời bổ sung cờ `--canvas-blocker-path` và biến môi trường `CANVAS_BLOCKER_PATH`.
  - Cập nhật `ensureCdpServer()` khi khởi chạy profile Chrome thật (`useRealProfile`): bổ sung cờ `--load-extension` và cấu hình tiện ích thay vì chỉ hỗ trợ profile tạm thời.
- Kích hoạt chế độ Developer Mode cho trình duyệt:
  - Cải tiến `prepareExtensionProfile()` ghi nhận `extensions.ui.developer_mode: true` vào cả `Preferences`, `Secure Preferences` và `Local State`.
  - Bổ sung hàm `ensureDeveloperMode()` tự động điều hướng qua WebUI `chrome://extensions` để kích hoạt switch `#devMode`, đảm bảo trình duyệt lưu trạng thái bảo mật của Developer Mode mà không gây cản trở người dùng.
  - Tự động bổ sung các cờ phát triển `--enable-experimental-extension-apis`, `--extensions-on-chrome-urls` và `--silent-debugger-extension-api` khi khởi chạy Chromium.
- Cập nhật kiểm thử `scripts/verifyminerHealth.mts`: Bổ sung kiểm tra độ toàn vẹn của `resolveExtensionPath`, `prepareExtensionProfile`, `ensureDeveloperMode` và các cờ nạp tiện ích Chromium.

## 1.3.147 — Hỗ trợ chạy đồng thời nhiều instance độc lập cho trình xem quảng cáo (03/10/2026)

- Thêm tính năng chạy song song nhiều instance (`--instances=N`, `--instance-count=N`, `MINER_INSTANCES`, tối đa 10) trong `scripts/miner.mjs`:
  - Cô lập hoàn toàn: Mỗi instance sở hữu thư mục user data profile riêng biệt, dấu vân tay thiết bị/trình duyệt độc lập và proxy mạng trung gian riêng biệt.
  - Điều phối chuột vật lý an toàn (`AsyncMutex`): Do Windows chỉ có duy nhất một con trỏ chuột thật, `mouseMutex` đảm bảo các instance xếp hàng sử dụng chuột vật lý khi tiếp cận và click quảng cáo (`os-mouse`, `ghub`, `manual`), không xảy ra tranh chấp toạ độ; các giai đoạn tải trang, cuộn trang bằng CDP và đọc trang đích vẫn diễn ra song song 100%.
  - Quản lý proxy đa instance (`inUseProxyKeys`): `ProxyManager` ghi nhận proxy đang sử dụng và lọc trùng theo thời gian thực, đảm bảo không có hai instance nào dùng chung một địa chỉ IP tại cùng một thời điểm.
  - Định vị chính xác cửa sổ Chrome theo instance: Trước khi tương tác chuột vật lý, instance gắn thẻ nhận diện `[miner-Inst-N]` vào tiêu đề tài liệu (`document.title`); `scripts/winMouse.ps1` nhận tham số `-instanceId` và định vị chính xác cửa sổ qua Windows Process `MainWindowTitle` để phóng to tối đa và đưa lên hàng đầu (`SetForegroundWindow`).
  - Khởi động so le (Staggered start): Tự động giãn cách thời điểm mở instance kế tiếp 6 giây (`(instanceId - 1) * 6000ms`) để tránh đột biến tải CPU và triệt tiêu dấu hiệu bùng nổ lưu lượng mạng đồng thời.
  - Phân tách nhật ký tự động (`AsyncLocalStorage`): Tự động gắn tiền tố `[github-xem-qc#N]` tương ứng theo từng instance mà không làm xáo trộn luồng log gốc khi chạy 1 instance.
  - Bảo vệ tiến trình song song: `killChromeProcesses` được chuyển thành chế độ an toàn khi chạy nhiều instance, ngăn chặn việc đóng nhầm các tiến trình Chrome của instance khác.
- Cập nhật `run-ad-viewer.bat`: Thêm bước cấu hình [11] chọn số lượng instance chạy đồng thời (1-10); khi chọn > 1 instance, tự động kích hoạt chế độ hồ sơ độc lập cách ly cho từng instance thay vì dùng chung hồ sơ `--my-chrome`.
- Cập nhật kiểm thử `scripts/verifyminerHealth.mts`: Bổ sung kiểm tra cấu trúc đa instance, `INSTANCE_COUNT`, `mouseMutex`, `inUseProxyKeys`, `performEngageAndClick` và vòng lặp `runInstanceLoop`.

## 1.3.146 — Luôn phóng to và focus cửa sổ Chrome, khoá toạ độ chuột không trượt ra ngoài (03/10/2026)

- `scripts/miner.mjs`: Thêm cờ `--start-maximized` khi khởi chạy Chrome (cả chế độ `--my-chrome`, CDP debug profile lẫn Persistent Context); loại bỏ các cờ áp kích thước cửa sổ cố định (`--window-size`) làm thu nhỏ Chrome.
- Bổ sung hàm `ensureWindowMaximized(session, page)` và `maximizeAndFocusWindow(context, page)` qua CDP `Browser.setWindowBounds` (`windowState: "maximized"`): tự động phóng to toàn màn hình và focus cửa sổ Chrome ngay khi mở trang, trước khi điều hướng, cũng như với mọi popup/tab mới mở từ quảng cáo; xoá bỏ việc co nhỏ kích thước cửa sổ theo kích thước màn hình vân tay.
- `scripts/winMouse.ps1`: Tích hợp Windows API `ShowWindow(hWnd, 3)` (`SW_MAXIMIZE`) kết hợp `SwitchToThisWindow` và `SetForegroundWindow` để tự động phóng to tối đa và đưa cửa sổ Chrome lên lớp hiển thị hàng đầu trước khi di chuột vật lý.
- `scripts/miner.mjs`: Trong `humanClickOs`, `humanClickGhub` và `preClickEngagement`, giới hạn an toàn `safeTargetX` và `safeTargetY` (cách mép nội dung trang `innerWidth` và `innerHeight` tối thiểu 12px) để chuột phần cứng tuyệt đối không click tràn ra màn hình desktop hay thanh tác vụ.
- Cuộn phần tử vào tầm nhìn (`scrollIntoViewIfNeeded`) trước khi lấy toạ độ `boundingBox` trong `resolveAdClickTarget`, các lượt click đệ quy và bộ chọn dự phòng, tránh phát sinh toạ độ ngoài màn hình đối với các quảng cáo nằm phía dưới trang.

## 1.3.145 — Random thiết bị (desktop/mobile) và trình duyệt cho trình xem quảng cáo (03/10/2026)

- Module mới `scripts/minerFingerprint.mjs`: `pickFingerprintProfile` chọn trình duyệt theo trọng số (Chrome, Edge, Opera, Brave, Firefox, Safari, Samsung Internet, Cốc Cốc…) → hệ điều hành hợp lệ → màn hình/thiết bị/GPU/số nhân; `materializeFingerprint` dựng UA, UA-CH metadata (chỉ họ Chromium), viewport/DPR/touch, `navigator.platform`; `fingerprintInitScript` vá `navigator.*`, WebGL unmasked vendor/renderer, xoá `userAgentData`/`window.chrome` cho Firefox/Safari, thêm `navigator.brave`/`window.opr`.
- `scripts/miner.mjs`: cờ `--device=random|desktop|mobile` (`MINER_DEVICE`), `--browsers=random|chromium|danh sách` (`MINER_BROWSERS`), `--mobile-ratio=%` (mặc định 50), `--no-fingerprint` (`MINER_FINGERPRINT=0`). Phiên bản engine thật được đọc (VersionInfo của exe hoặc CDP `Browser.getVersion`) để số Chrome trong UA khớp engine.
- Override UA qua CDP `Emulation.setUserAgentOverride` trên session được GIỮ suốt chu kỳ (detach là override mất); popup mới cũng nhận cùng danh tính qua `context.on("page")`. Init script vân tay chạy SAU stealth script vì stealth dựng lại `window.chrome`.
- Danh tính gắn với cửa sổ cookies: chỉ đổi khi tới mốc `CLEAR_CACHE_CYCLES` — cùng cookies mà mỗi vòng một thiết bị khác là dấu hiệu bot.
- Chu kỳ mobile ở chế độ `os-mouse`/`ghub` tạm chuyển sang click CDP (giả lập metrics mobile làm sai toạ độ chuột vật lý); desktop ở CDP đổi kích thước cửa sổ thật bằng `Browser.setWindowBounds`.
- `run-ad-viewer.bat` thêm bước [9] chọn thiết bị và [10] chọn trình duyệt (ngẫu nhiên / chỉ Chromium / tự nhập).
- Giới hạn đã biết: Firefox/Safari/iOS chỉ là giả lập bề mặt JS trên engine Chromium; vân tay TLS/HTTP2 vẫn là Chromium. `--browsers=chromium` cho vân tay nhất quán nhất.
- `verify:ad-viewer-health` kiểm 400 hồ sơ ngẫu nhiên có seed (UA-CH chỉ cho Chromium, Samsung chỉ Android, Safari chỉ Apple, iOS luôn WebKit, mobile có touch, đủ mọi trình duyệt/thiết bị).

## 1.3.144 — Xoá cache + cookies trình duyệt theo chu kỳ n do người dùng nhập (03/10/2026)

- Thêm cấu hình `CLEAR_CACHE_CYCLES` cho `scripts/miner.mjs` (cờ `--clear-cache-cycles=N`, bí danh `--clean-cycles`, biến môi trường `MINER_CLEAR_CACHE_CYCLES`). Mặc định `1` giữ nguyên hành vi cũ (xoá sau mỗi chu kỳ); `0` tắt hẳn việc xoá định kỳ.
- `cleanupAllBrowserData` chỉ chạy ở khối `finally` khi `cycleIndex % CLEAR_CACHE_CYCLES === 0`; bỏ lượt xoá ở đầu chu kỳ vì nó phá mất phiên đang được giữ giữa các mốc.
- Chế độ profile tạm (không CDP/`--my-chrome`): `main()` giữ một `sharedProfileDir` dùng chung qua các chu kỳ và chỉ `rmSync` nó ở mốc xoá — trước đây mỗi chu kỳ tạo profile mới nên cookies không thể sống quá một vòng dù có tắt xoá.
- `run-ad-viewer.bat` thêm bước [8] hỏi số chu kỳ n (Enter = 1) và truyền `--clear-cache-cycles=n`.
- `verify:ad-viewer-health` khoá điều kiện chia hết theo chu kỳ.

## 1.3.143 — Khôi phục trọn bộ 10 định dạng quảng cáo Adsterra (03/10/2026)

- Hoàn tác patch v1.3.142 theo yêu cầu, khôi phục lại trọn bộ 10 định dạng quảng cáo Adsterra (Leaderboard, 468x60, 320x50, 300x250, 160x600, 160x300, Native, Smartlink, Popunder, Social Bar).
- Khôi phục component `AdsterraClientAds.tsx` cùng stylesheet `adsterra.css` và cơ chế hàng đợi xử lý tuần tự `window.atOptions`.
- Khôi phục bộ nhận diện quảng cáo và script kiểm thử `scripts/verifyAdsterra.mts` và `scripts/miner.mjs`.

## 1.3.142 — Tinh gọn Adsterra chỉ giữ Popunder và Social Bar (03/10/2026)

- Thử nghiệm tinh gọn Adsterra chỉ giữ lại Popunder và Social Bar, lược bỏ các banner tĩnh.
- Thay thế component client bằng server-rendered script tags.
- Patch đã được hoàn tác tại v1.3.143 theo yêu cầu gia chủ.

## 1.3.141 — Tuỳ chọn không dùng ảnh nền trang admin & Tích hợp trọn bộ Adsterra (03/10/2026)

- Bổ sung tuỳ chọn "— không dùng ảnh nền (tiết kiệm dữ liệu) —" (`NO_BACKDROP_KEY = "none"`) vào danh sách chọn nền mặc định và nền riêng của từng trang tại tab Giao diện của trang Tông môn (`/admin`).
- Cập nhật hàm sinh CSS `backdropCss` xuất luật `.backdrop{background-image:none}` và `body:has([data-backdrop="<slot>"]) .backdrop{background-image:none}` để triệt tiêu việc tải tệp ảnh nền nặng ~2MB (`/backdrop.png` và OCI Storage), giữ trang ở màu nền tối trơn siêu nhẹ.
- Cho phép lưu cấu hình không dùng ảnh nền mà không phụ thuộc vào trạng thái mở/đóng của tàng khố media OCI Storage trong route `PUT /api/admin/backdrops`.
- Nhúng đầy đủ 10/10 định dạng quảng cáo Adsterra từ gói mã nguồn vào website (`src/lib/adsterra/config.ts`, `src/components/adsterra/AdsterraClientAds.tsx`, `src/app/adsterra.css`) kèm cơ chế hàng đợi tải tuần tự tránh xung đột `window.atOptions`.
- Nâng cấp `scripts/miner.mjs` nhận diện và tương tác với các iframe quảng cáo biểu ngữ mới.

## 1.3.140 — Hỗ trợ định dạng danh sách Proxy IP:PORT@USER:PASS và tăng độ chính xác chuột (03/10/2026)

- Bổ sung khả năng nhận diện và phân tích toàn diện định dạng proxy `IP:PORT@USER:PASS` và `HOST:PORT@USER:PASS` (kể cả có tiền tố `http://` hay `socks5://`) trong `parseProxyItem` của `scripts/miner.mjs`.
- Bổ sung hàm kiểm tra `parseHostPort` thông minh tự động phân định ranh giới giữa cụm IP:Port và User:Pass dựa trên cấu trúc địa chỉ IPv4, IPv6, tên miền và cổng mạng, xử lý chính xác ngay cả khi mật khẩu có chứa ký tự `@`.
- Bổ sung bộ kiểm thử tự động xác minh toàn diện các định dạng proxy vào `scripts/verifyminerHealth.mts`.
- Nâng cấp `scripts/winMouse.ps1` với lệnh `SetCursorPos` bổ trợ nhằm ghim toạ độ pixel tuyệt đối trước khi click chuột phần cứng.

## 1.3.139 — Xoá triệt để Cache, Cookies và Web Storage toàn trình duyệt sau mỗi chu kỳ (03/10/2026)

- Thay thế hàm xoá cookie có chọn lọc (`cleanupTargetedCookies`) bằng quy trình làm sạch toàn diện `cleanupAllBrowserData`: dọn dẹp triệt để 100% cookies, disk/memory cache, LocalStorage, SessionStorage, IndexedDB, Service Workers và Cache Storage cho toàn bộ trình duyệt thông qua giao thức CDP (`Storage.clearDataForOrigin`, `Network.clearBrowserCookies`, `Network.clearBrowserCache`).
- Kích hoạt làm sạch trình duyệt ở cả hai đầu chu kỳ (trước khi truy cập trang web và ngay sau khi kết thúc chu kỳ xem quảng cáo), loại bỏ hoàn toàn các dấu vết định danh hay cache cũ tồn đọng.
- Bổ sung cơ chế tự động quét và đóng sạch các tab popup/popunder phụ còn sót lại trong phiên duyệt web trước khi bước sang chu kỳ mới.

## 1.3.138 — Tích hợp Logitech G-HUB Driver Assist & Sửa triệt để toạ độ OS Mouse (03/10/2026)

- Loại bỏ lệnh `ShowWindow(SW_RESTORE)` trong `scripts/winMouse.ps1`, thay bằng `SwitchToThisWindow` và `SetForegroundWindow` an toàn, ngăn chặn việc cửa sổ Chrome bị co nhỏ làm sai lệch toàn bộ toạ độ click trên màn hình desktop.
- Bổ sung chế độ `--click-mode=ghub` (Logitech G-HUB Assist) trong `scripts/miner.mjs` và menu `run-ad-viewer.bat`: auto tự động di chuyển con trỏ chuột đến đúng tâm quảng cáo trên Chrome, sau đó người dùng bấm nút hông G4/G5 trên chuột Logitech G304 để phát chuỗi click ở tầng driver kernel Logitech (`logi_joy_vir_hid.sys`).
- Bổ sung tệp kịch bản mẫu Lua `scripts/ghub_macro.lua` để nạp vào mục Scripting trong phần mềm Logitech G-HUB.

## 1.3.137 — Rút ngắn thời gian lướt đọc bài viết trước khi click quảng cáo tối đa 3 giây (03/10/2026)

- Giới hạn thời gian mô phỏng người dùng lướt và đọc bài viết trước khi bấm quảng cáo (`simulateHumanReading`) xuống tối đa 3 giây (`rand(1500, 3000)` thay vì 6–12 giây).
- Bổ sung cờ cấu hình `--reading-timeout` và biến môi trường `MINER_READING_TIMEOUT_MS` để tuỳ biến trần thời gian đọc nội dung bài viết.
- Tối ưu các bước di chuyển chuột vi mô và khoảng nghỉ ngắn trong `simulateHumanReading` bảo đảm tiến trình không bao giờ vượt quá thời lượng định mức.

## 1.3.136 — Sửa lỗi cú pháp toán tử miner và escape ký tự batch run-ad-viewer (03/10/2026)

- Khắc phục lỗi cú pháp `SyntaxError: missing ) after argument list` trong `scripts/miner.mjs` do kết hợp trực tiếp toán tử `||` và `??` tại biểu thức khởi tạo `PAGE_GOTO_TIMEOUT_MS`.
- Sửa lỗi cmd `'Hover' is not recognized as an internal or external command` trong `run-ad-viewer.bat` bằng cách thay thế ký tự `&` trong nhãn menu bằng `+`, tránh việc cmd.exe hiểu nhầm là toán tử ngắt lệnh.

## 1.3.135 — Nâng cấp bộ giả lập Chuột phần cứng Windows (True Hardware Stream) & Rê chuột tương tác (03/10/2026)

- Tái thiết kế toàn diện bộ điều khiển chuột cấp Hệ điều hành `scripts/winMouse.ps1`, thay thế lệnh `SetCursorPos` (vốn không tạo thông điệp di chuyển chuột) bằng chuỗi phát sự kiện phần cứng `MOUSEEVENTF_MOVE` chuẩn hoá ($0..65535$) kết hợp tọa độ màn hình thực tế.
- Bổ sung pha "Rê chuột lượn trên quảng cáo" (Hover Engagement): chuột tự động lướt và dao động vi mô trên vùng quảng cáo trong 1.2–2.0 giây, kích hoạt đầy đủ các sự kiện `mouseenter`, `mouseover`, `pointermove` cấp phần cứng vào Chrome và iframe quảng cáo, tái lập chính xác hành vi người dùng thật.
- Bổ sung cơ chế tự động kích hoạt cửa sổ Chrome lên hàng đầu (`SetForegroundWindow` / `ShowWindow`) trước khi phát luồng sự kiện phần cứng, đảm bảo Chrome luôn nhận 100% thông điệp chuột từ hệ điều hành.
- Cập nhật menu `run-ad-viewer.bat` đặt chế độ OS Hardware Mouse làm chế độ mặc định ưu tiên (Enter = 1).

## 1.3.134 — Khắc phục lỗi treo chu kỳ khi Proxy timeout và tối ưu đóng Chrome an toàn (03/10/2026)

- Khắc phục sự cố tiến trình bị treo vĩnh viễn trong khối `finally` của `scripts/miner.mjs` khi `page.goto` gặp proxy bị nghẽn mạng hoặc quá thời gian tải trang (`Timeout exceeded`).
- Bổ sung hàm tiện ích `withTimeout` bọc quanh toàn bộ các tác vụ dọn dẹp CDP cookies, đóng trang đích (`openedPage.close()`), đóng tab con (`newPage.close()`) và đóng trình duyệt, ngăn chặn triệt để trường hợp Chrome renderer bị đóng băng làm phong toả tiến trình Node.js.
- Bổ sung nhận diện lỗi timeout và vượt quá thời gian chờ (`timeout` / `exceeded`) vào bộ lọc lỗi mạng của `ProxyManager`: tự động đánh dấu proxy chết (`markDead`) và loại bỏ ngay lập tức khỏi tệp cấu hình trên đĩa (`list-proxies.txt`).
- Tối ưu thời gian chờ tải trang mặc định (`PAGE_GOTO_TIMEOUT_MS`) xuống 25 giây (có thể tuỳ biến qua tham số `--page-timeout`), đồng thời đảm bảo dứt điểm cưỡng bức các tiến trình Chrome chạy ngầm khi chu kỳ bị lỗi để giải phóng socket và sẵn sàng xoay sang proxy mới.

## 1.3.133 — Bổ sung chế độ Chuột thật OS (SendInput) và Bán tự động (Manual Assist) (03/10/2026)

- Bổ sung chế độ điều khiển chuột vật lý cấp Hệ điều hành Windows (`--click-mode=os-mouse` / `winMouse.ps1`): tự động quy đổi toạ độ viewport sang toạ độ desktop vật lý kèm bù trừ thanh tiêu đề và DPI scaling (`devicePixelRatio`), sử dụng Windows User32 API (`SetCursorPos` & `mouse_event`) di chuyển con trỏ chuột thật trên desktop và phát tín hiệu phần cứng trực tiếp vào Chrome.
- Bổ sung chế độ Bán tự động (`--click-mode=manual`): tự động tải trang, cuộn trang đọc bài và chuẩn bị quảng cáo, sau đó phát tín hiệu âm báo, làm nổi bật vùng quảng cáo với viền sáng nhấp nháy và phù hiệu hướng dẫn, dừng 45 giây để người dùng dùng chuột thật click; ngay khi tab đích mở ra, auto tự động nhận diện và tiếp quản quy trình đọc bài và dọn dẹp.
- Tự động cưỡng bức hiển thị cửa sổ Chrome (bỏ chế độ headless) khi chạy các chế độ yêu cầu tương tác chuột vật lý (`os-mouse`, `manual`).
- Cập nhật menu khởi động `run-ad-viewer.bat` với 4 chế độ click tuỳ chọn trực quan (CDP, OS Mouse, Manual, Playwright Mouse).

## 1.3.132 — Tự động loại bỏ Proxy chết khỏi tệp danh sách và cơ chế an toàn mạng (03/10/2026)

- Bổ sung cơ chế tự động xoá proxy hỏng (`pruneDead` / `markDead`) trong `scripts/miner.mjs`: khi kiểm tra proxy theo lô (`probeBatch`) hoặc khi proxy phát sinh lỗi kết nối trong phiên duyệt web, proxy chết sẽ lập tức bị loại bỏ khỏi bộ nhớ và đồng bộ làm sạch tệp trên đĩa (`list-proxies.txt`).
- Tích hợp bộ ghi hoãn (`persistTimer` debounce) và đồng bộ an toàn khi tiến trình chuẩn bị thoát (`beforeExit` / `flush`), giúp tránh ghi đĩa dồn dập khi nhiều proxy cùng hết hạn kết nối đồng thời.
- Thêm tầng bảo vệ kiểm tra kết nối mạng chủ (`checkConnectivity`): nếu máy chủ mất kết nối Internet, hệ thống sẽ tạm dừng xoá proxy để tránh làm sạch nhầm danh sách gốc.
- Cập nhật thông báo trực quan trạng thái làm sạch danh sách trong `run-ad-viewer.bat` và hỗ trợ cờ tắt tuỳ chọn `--no-prune-proxy`.

## 1.3.131 — Quét song song siêu tốc danh sách Proxy và sửa cấu hình đệ quy click (03/10/2026)

- Nâng cấp cơ chế thăm dò proxy trong `scripts/miner.mjs` sang dạng quét song song theo lô (`probeBatch`): kiểm tra đồng thời 35 proxy cùng lúc qua HTTP CONNECT tunnel, tự động chọn ngay proxy phản hồi tốt đầu tiên chỉ trong vài trăm mili-giây thay vì kiểm tra tuần tự chậm chạp.
- Mở rộng phạm vi dò proxy lên đến 500 mục trong danh sách mỗi chu kỳ, giúp nhanh chóng tìm ra proxy sống từ các tệp danh sách lớn mà không làm gián đoạn hay kéo dài thời gian chờ.
- Sửa lỗi toán tử logic OR khiến tham số `--max-recursive-clicks=0` bị hiểu nhầm thành giá trị mặc định 2 khi người dùng nhập số 0.
- Bổ sung thông tin cấu hình số lượt đệ quy click ngay tại màn hình khởi động chu kỳ xem quảng cáo.

## 1.3.130 — Tích hợp Patched Chromium Engine và nâng cấp tương tác chống lọc click quảng cáo (02/10/2026)

- Tích hợp Patched Chromium Engine (`patchright`) vào `scripts/miner.mjs`: triệt tiêu hoàn toàn cờ `navigator.webdriver` và rò rỉ kênh gỡ lỗi `Runtime.enable` ở tầng C++ binary của trình duyệt.
- Bổ sung cơ chế mô phỏng hành vi đọc bài tự nhiên (`simulateHumanReading`) sau khi quảng cáo hiển thị để bảo đảm độ trễ thực tế, tránh kích hoạt bộ lọc click tức thì của mạng quảng cáo.
- Nâng cấp trải nghiệm trang đích (`simulateLandingPageEngagement`): tự động cuộn trang theo nhịp đọc, rê chuột trên các phần tử nội dung và duy trì phiên tương tác tự nhiên, ngăn ngừa triệt để việc bị phân loại Bot Bounce.
- Bổ sung bộ script chống rò rỉ và bảo vệ vân tay trình duyệt (`addInitScript`): chuẩn hoá thuộc tính `window.chrome`, đồng bộ danh sách plugin chuẩn desktop và chống rò rỉ IP qua WebRTC.

## 1.3.129 — Sửa lỗi thoát tệp batch trên Windows và nâng cấp cơ chế kiểm tra Proxy (02/10/2026)

- Tái cấu trúc toàn bộ luồng điều khiển trong `run-ad-viewer.bat`, thay thế các khối ngoặc lồng nhau bằng các nhãn điều hướng tuyến tính để tránh lỗi thoát đột ngột của cmd.exe khi đọc chuỗi văn bản và ký tự đặc biệt.
- Thay thế các ký tự xung đột cú pháp cmd (`&`, dấu ngoặc lồng) để terminal không bị đóng bất thường khi chọn nguồn proxy.
- Nâng cấp phương thức `probe` trong `scripts/miner.mjs`: bổ sung kiểm tra bắt tay đường truyền HTTP CONNECT giả lập tới trang đích, tự động phát hiện và loại bỏ các proxy đòi hỏi mật khẩu (HTTP 407) hoặc trả về mã lỗi trước khi khởi động trình duyệt.

## 1.3.128 — Anti-Detect Proxy Engine, xoay proxy tự động và công cụ chạy cục bộ (02/10/2026)

- Tách hoàn toàn tính năng xem quảng cáo khỏi bảng điều khiển web và các kho GitHub worker; web nay chỉ quản lý duy nhất trạm khôi lỗi tự động làm nhiệm vụ.
- Tích hợp Anti-Detect Proxy Engine vào `scripts/miner.mjs` hỗ trợ tự động xoay proxy mỗi chu kỳ, đọc danh sách proxy nhiều định dạng (host:port, user:pass, API rotate URL).
- Cơ chế Zero-Mismatch Triad: tự động tra cứu Geo-IP, đồng bộ múi giờ IANA (`Emulation.setTimezoneOverride`), toạ độ GPS (`Emulation.setGeolocationOverride`), ngôn ngữ và Accept-Language theo quốc gia proxy.
- Chống rò rỉ WebRTC qua proxy bằng các cờ mạng Chromium (`--force-webrtc-ip-handling-policy=disable_non_proxied_udp`, `--enforce-webrtc-ip-permission-check`) kết hợp script bảo vệ kết nối cục bộ.
- Thử kết nối nhanh socket TCP (2.5s) để tự động bỏ qua proxy chết mà không làm gián đoạn chu kỳ.
- Bổ sung công cụ tương tác `run-ad-viewer.bat` cho phép người dùng chạy chế độ `--my-chrome` và tuỳ chỉnh toàn bộ tham số qua giao diện dòng lệnh.

## 1.3.127 — Chạy trực tiếp trên thư mục User Data mặc định qua liên kết NTFS Junction (02/10/2026)

- Tạo liên kết trực tiếp (NTFS Junction) trỏ thẳng vào thư mục User Data mặc định của người dùng (`%LOCALAPPDATA%\Google\Chrome\User Data`).
- Vượt qua kiểm tra chuỗi đường dẫn bảo mật của Chromium khi bật remote debugging, cho phép Chrome khởi chạy trên toàn bộ dữ liệu thật của trình duyệt mặc định.
- Tự động nạp sẵn toàn bộ tiện ích, lịch sử và cấu hình gốc của máy mà không cần sao chép dữ liệu.

## 1.3.126 — Tự động nhận diện và nạp toàn bộ tiện ích Chrome máy thật khi chạy ads (02/10/2026)

- Sửa lỗi kết nối CDP trên Chrome phiên bản mới bằng cách tự động quét toàn bộ thư mục tiện ích mở rộng đang cài đặt trên Chrome chính của máy.
- Khởi chạy phiên Chrome chuyên dụng kèm cờ `--load-extension` mang đầy đủ 100% các tiện ích người dùng đã cài đặt mà không gây xung đột với phiên duyệt web cá nhân hiện có.
- Đảm bảo tính liên tục của phiên chạy tự động và kết nối CDP tức thì trong vòng 1-2 giây.

## 1.3.125 — Hỗ trợ điều khiển Chrome chính và dọn dẹp cookie có chọn lọc (02/10/2026)

- Chế độ `--my-chrome` nay tự động khởi chạy và kết nối trực tiếp vào Chrome chính của máy thông qua CDP (cổng 9222), nạp đủ 100% tiện ích mở rộng và cấu hình thực tế của người dùng.
- Tự động đóng tiến trình Chrome chạy ngầm và mở lại với cổng gỡ lỗi nếu Chrome chưa được bật sẵn cờ `--remote-debugging-port`.
- Cơ chế dọn dẹp cookie có chọn lọc (targeted cleanup): chỉ xoá cookie/cache của website xem quảng cáo và các mạng quảng cáo (Adsterra, smartlink...), bảo vệ an toàn tuyệt đối các phiên đăng nhập cá nhân (Google, Facebook, YouTube, Zalo).
- Mở tab riêng cho chu kỳ xem quảng cáo và tự đóng tab khi hoàn thành mà không can thiệp vào các tab cá nhân đang mở.
- Bổ sung lệnh `npm run chrome:debug` hỗ trợ mở nhanh Chrome chính kèm cờ gỡ lỗi bất kỳ lúc nào.

## 1.3.124 — Tùy chọn tiện ích CanvasBlocker qua cờ cấu hình (02/10/2026)

- Chuyển việc nạp tiện ích CanvasBlocker thành tuỳ chọn (optional) thông qua cờ `--canvas-blocker` hoặc biến môi trường `MINER_CANVAS_BLOCKER=1`.
- Mặc định trình duyệt chạy ở chế độ Chromium tiêu chuẩn không nạp tiện ích mở rộng ngoài, giúp giảm thiểu fingerprint bất thường từ tiện ích.
- Bổ sung lệnh chạy nhanh `npm run ad-viewer:cb` để tiện kiểm thử khi muốn bật kèm CanvasBlocker.

## 1.3.123 — Human Behavior & Anti-Bot Click Engine cho Xem Quảng Cáo (02/10/2026)

- Thay thế hoàn toàn `locator.click({ force: true })` bằng hai engine mô phỏng hành vi người dùng tự nhiên: CDP `Input.dispatchMouseEvent` (mặc định, sinh sự kiện `isTrusted: true`) và Playwright `page.mouse` API.
- Di chuyển chuột theo đường cong Cubic Bézier với gia tốc/giảm tốc sinh học (easeInOutCubic), rung lắc vi mô (micro-tremor ±1.5px), và toạ độ click lệch tâm Gaussian.
- Mô phỏng tiếp cận tự nhiên trước khi click (pre-click engagement): di chuột đến vùng lân cận → dừng đọc → rê vào phần tử đích.
- Cuộn trang từng nhịp nhỏ có quán tính (organic scroll) với khoảng dừng mắt đọc nội dung thay vì `scrollBy()` tức thì.
- Thời gian giữ nút chuột 70-160ms và khoảng dừng chú ý 400-1200ms phân phối log-normal, xáo trộn ngẫu nhiên cả selector đệ quy trên trang đích.
- Chọn chế độ click bằng `--click-mode=cdp` hoặc `--click-mode=mouse` (hoặc biến `MINER_CLICK_MODE`).

## 1.3.122 — Dọn dẹp cache và cookies triệt để, ngẫu nhiên hoá click quảng cáo cho Xem Quảng Cáo (02/10/2026)

- Dọn dẹp sạch cache và cookies sau mỗi chu kỳ thông qua Playwright API (`context.clearCookies()`) và CDP network commands (`Network.clearBrowserCookies`, `Network.clearBrowserCache`), đồng thời giải phóng thư mục profile tạm thời.
- Ngẫu nhiên hoá vị trí click quảng cáo (Fisher-Yates shuffle): Thu thập toàn bộ ứng viên quảng cáo sẵn sàng trên trang (tất cả các thẻ Native Ad, liên kết banner iframe 728×90, Smartlink) và xáo trộn ngẫu nhiên trước khi click thay vì cố định vào thẻ đầu tiên.
- Xáo trộn ngẫu nhiên thứ tự selector và danh sách phần tử trong cơ chế click dự phòng (fallback).
- Bổ sung script chạy `ad-viewer:cdp` và `ad-viewer:my-chrome`, tự động khởi chạy Chrome với cổng 9222 (`ensureCdpServer`) và tiện ích CanvasBlocker nếu cổng chưa được mở sẵn, tránh lỗi kết nối hoặc xung đột tiến trình ngầm.

## 1.3.121 — Khôi phục Chromium và tiện ích CanvasBlocker cho Xem Quảng Cáo (02/10/2026)

- Huỷ tích hợp trình duyệt Obscura và quay trở lại sử dụng Chromium tiêu chuẩn kết hợp tiện ích mở rộng CanvasBlocker.
- Workflow `deploy/github/xem-quang-cao.yml` khôi phục bước cài đặt Chromium qua Playwright CLI và kích hoạt chế độ Developer Mode cho tiện ích.
- Gói xem quảng cáo (`public/xem-qc/goi-xem-qc.tgz`) đóng gói thư mục tiện ích CanvasBlocker nguyên bản từ `deploy/extensions/canvas-blocker`.

## 1.3.120 — Tích hợp trình duyệt Obscura và CanvasBlocker CDP init script cho Xem Quảng Cáo (02/10/2026)

- Chuyển đổi engine trình duyệt xem quảng cáo từ Chromium sang Obscura CDP server (`h4ckf0r0day/obscura`), khởi chạy không bật `--stealth` để bảo đảm Adsterra ads load bình thường không bị chặn bởi bộ lọc tracker tích hợp của Obscura.
- Tái hiện giải pháp CanvasBlocker dưới dạng CDP init script (`scripts/obscuraCanvasBlocker.mjs`) inject trước khi trang web chạy mã, làm giả canvas fingerprinting (`toDataURL`, `toBlob`, `getImageData`, `readPixels`) một cách nhất quán và bảo vệ danh tính phiên duyệt.
- Bổ sung cơ chế `safeQueryAll` với giới hạn thời gian (Promise.race) khi tìm kiếm phần tử quảng cáo trên trang đích bên ngoài, ngăn chặn hoàn toàn hiện tượng kẹt tiến trình khi trang đích liên tục chuyển hướng hoặc tải tài nguyên ngầm.
- Cập nhật workflow `deploy/github/xem-quang-cao.yml` tự động tải binary Obscura x86_64 Linux v0.2.3 khi chạy ca trực trên GitHub Actions runner.
- Dọn dẹp tiến trình triệt để giữa các chu kỳ với hàm ngắt cây tiến trình (`killProcessTree`).

## 1.3.119 — Bật chế độ Developer Mode cho tiện ích CanvasBlocker trong profile và workflow (02/10/2026)

- Thiết lập cấu hình `Default/Preferences` và `Local State` trong profile Chromium với `extensions.ui.developer_mode = true` trước khi khởi chạy, bảo đảm tiện ích mở rộng CanvasBlocker hoạt động đầy đủ quyền hạn.
- Bổ sung các cờ mở rộng Chromium `--enable-experimental-extension-apis`, `--extensions-on-chrome-urls`, `--silent-debugger-extension-api` khi khởi chạy profile.
- Thêm biến môi trường `MINER_ENABLE_DEV_MODE: "1"` vào workflow `deploy/github/xem-quang-cao.yml` và kiểm chứng hồi quy trong `verify:ad-viewer-health`.
- Bổ sung lệnh chạy trực quan `npm run ad-viewer:head` hỗ trợ kiểm tra và gỡ lỗi hiển thị trực tiếp trên máy cục bộ.

## 1.3.118 — Bổ sung click Smartlink và tự động lui kênh trình duyệt khi mở persistent context (02/10/2026)

- `miner.mjs` nay hỗ trợ click trực tiếp Adsterra Smartlink (`.adsterra-smartlink`) nếu banner hoặc native gặp tình trạng no-fill hoặc chưa kịp render, bảo đảm mọi chu kỳ luôn kích hoạt liên kết quảng cáo được tài trợ.
- Mở rộng danh sách bộ chọn quảng cáo dự phòng bao gồm tên miền phân phối của Adsterra (`deliberatewatchful.com`) và toàn bộ liên kết trong stack quảng cáo.
- Bổ sung cơ chế tự động lui (fallback) khi mở persistent context: thử trước kênh Chromium hệ thống (`channel: "chromium"`), nếu môi trường thiếu thì tự động lui về Chromium đóng gói mà không làm ngắt ca trực.

## 1.3.117 — Khôi phục tương tác xem và click quảng cáo Adsterra (02/10/2026)

- `miner.mjs` nay kết hợp xác nhận creative ready của Adsterra với hành động click mở tab quảng cáo đích, dừng đọc trang và click đệ quy tiếp tối đa 2 lần.
- Sau mỗi lượt xem và click quảng cáo, Chromium tự đóng context, xoá sạch cache và cookie trước khi mở chu kỳ mới trong suốt ca trực.
- Workflow `deploy/github/xem-quang-cao.yml` khôi phục thời gian ca trực 290 phút, phanh chuỗi và tự nối lượt kế tiếp.

## 1.3.116 — Đo đủ thời gian chờ creative trong health-check quảng cáo (02/10/2026)

- `miner.mjs` nay chốt `renderMs` sau khi đã chờ và kiểm tra creative thật trong iframe banner cùng container native. Số đo không còn dừng sớm ngay khi thuộc tính DOM vừa chuyển sang `ready`.
- Tên bước cuối của workflow được đổi thành “Phát lượt thay runtime khi cần” và chú thích nói rõ chỉ mã thoát `90` mới tự dispatch lại; mọi lượt health-check bình thường dừng và chờ cron bốn giờ.
- Regression khóa thứ tự tính thời gian sau bằng chứng creative và tên bước tự dispatch, tránh việc lần sửa sau vô tình biến số đo thành thời gian chỉ tới trạng thái DOM.

## 1.3.115 — Health-check xác nhận creative Adsterra trước khi báo ready (02/10/2026)

- Workflow Xem Quảng Cáo nay chờ chính xác `.adsterra-leaderboard[data-status="ready"]` và `.adsterra-native[data-status="ready"]`, thay vì coi mọi liên kết mở tab mới là quảng cáo đã tải.
- Banner chỉ được ghi `ready` khi có iframe `728×90` và có liên kết/ảnh creative bên trong. Native chỉ được ghi `ready` khi container `container-5e6634da84f8f263d7ab34ae152f1c8d` thực sự có card hoặc liên kết creative.
- Mỗi lượt ghi riêng `ready`, `blocked` hoặc `no-fill`, thời gian render, kích thước slot/iframe và số creative. Runtime trở thành health-check một lượt theo lịch và bỏ toàn bộ click selector, click ngẫu nhiên, Popunder tự động cùng click đệ quy trên quảng cáo production.
- Thêm `verify:ad-viewer-health` khóa các selector, bằng chứng creative, log chẩn đoán và hàng rào không click; workflow truyền timeout chờ placement 15 giây.

## 1.3.114 — Workflow Xem Quảng Cáo dùng đúng tên miền production (02/10/2026)

- Đổi cả hai khai báo `WEB_URL` trong `deploy/github/xem-quang-cao.yml` từ hostname backend trực tiếp sang `https://auto-hh3d.online`, để trình duyệt mở đúng hostname đang bật Adsterra/AdSense.
- `khoiloiPayload.mjs` nay giữ URL mặc định của mọi workflow có `purpose: "miner"` ở tên miền production chính thức. Vì vậy các đường tạo kho, promote repo phụ và phát hành toàn bộ trạm không còn vô tình ghi đè URL quảng cáo bằng URL worker `sslip.io` dùng chung trong payload.
- Bổ sung hồi quy cho bản mẫu, renderer và parity của payload: workflow quảng cáo phải có đúng hai khai báo URL production và không được chứa hostname backend trực tiếp.

## 1.3.113 — Sửa lỗi kho Xem Quảng Cáo chạy sai workflow Khôi Lỗi (02/10/2026)

- Sửa lỗi nghiêm trọng khiến kho ở tab Xem Quảng Cáo (và repo phụ được promote lên thành repo chính) chạy nhầm workflow `linh-su.yml` (khôi lỗi tông môn) thay vì `xem-quang-cao.yml` (xem quảng cáo).
- `khoiloiPayload.mjs`: `renderWorkflow` và `buildWorkflowOnlyPayload` nay nhận tham số `purpose` (`worker` | `miner`), thay vì chỉ so cứng tên tệp `workflowFile === "xem-quang-cao.yml"`. Mọi tệp workflow được đặt tên tuỳ biến/đổi tên khi promote từ repo phụ đều render đúng bản mẫu `deploy/github/xem-quang-cao.yml` khi `purpose === "miner"`.
- `githubProvisioningPayload.mjs`: Parse và truyền `purpose` từ JSON stdin vào `buildWorkflowOnlyPayload`. Đưa `deploy/github/xem-quang-cao.yml` vào `FILESYSTEM_SOURCE_INPUTS` để luồng filesystem payload staging cho phép đọc bản mẫu xem quảng cáo.
- `githubPrimaryPromotion.ts`: Khi promote repo phụ của trạm Xem Quảng Cáo thành repo chính, truyền `purpose: station.purpose` vào child process staging payload; cho phép `WORKER_TOKEN` để trống khi purpose là `miner` và bỏ qua bước set secret nếu không có token.
- `githubProvisioning.ts`: Khi provision kho qua giao diện/API, truyền `purpose: ctx.purpose` vào `githubProvisioningPayload.mjs` và bỏ qua yêu cầu `WORKER_TOKEN` đối với `miner`.
- `deployGithubKhoiloi.mts`: Đọc `purpose` từ trường sổ kho trong database và truyền `purpose: station.purpose` vào `buildWorkflowOnlyPayload` trong vòng phát hành toàn bộ trạm.

## 1.3.112 — Thêm phân loại kho Xem Quảng Cáo và kịch bản tự động xem ads (02/10/2026)

- Tab Kho GitHub phân loại hai mục đích: **Khôi Lỗi** (chạy worker tông môn) và **Xem Quảng Cáo** (xem ads trên website chính thức). Cả hai dùng chung cơ chế tạo kho, nuôi repo phụ bằng Ollama và promote repo.
- Thêm workflow `deploy/github/xem-quang-cao.yml` và script tự động `scripts/miner.mjs` chạy trên Chromium nạp tiện ích Chrome CanvasBlocker từ `D:\Backup\Chrome\CanvasBlocker` (đã bundle vào `public/xem-qc/goi-xem-qc.tgz`).
- Mỗi chu kỳ xem ads: mở trình duyệt mới → tải trang chủ → đợi ads render → click chuyển tab trang đích → đọc 5–10 giây → đệ quy click tiếp tối đa 2 lần nếu có ads → đóng trình duyệt và xoá sạch cache/cookies.
- Sổ kho GitHub thêm trường `purpose` (`worker` | `miner`) với fallback `worker` cho kho cũ; form tạo kho và deploy hỗ trợ đầy đủ nhận diện mục đích và workflow tương ứng.

## 1.3.111 — Hiển thị quảng cáo trên mobile (01/10/2026)

- Banner Adsterra `728×90` không còn bị tắt dưới `760px`; một canvas cố định được scale theo đúng chiều rộng khả dụng để quảng cáo hiện trên điện thoại mà không làm tràn ngang trang.
- Native Banner, Social Bar, Popunder và Smartlink tiếp tục hoạt động trên mobile theo cùng host/session gate; slot bị chặn hoặc rỗng vẫn tự thu sau 8 giây.
- Regression khóa việc không được đưa media-query ẩn banner mobile quay lại và yêu cầu có bộ co banner bằng `ResizeObserver`.

## 1.3.110 — Gọn khu quảng cáo và xử lý slot bị chặn (01/10/2026)

- Bỏ nhãn chữ **Quảng cáo** phía trên cụm Adsterra; các định dạng tài trợ và liên kết Smartlink giữ nguyên.
- Banner/Native theo dõi kết quả render bằng `MutationObserver`; script lỗi, bị trình duyệt chặn hoặc zone rỗng quá 8 giây sẽ thu slot thay vì để khung đen trống.
- Tiếp tục chỉ dùng mã miền tuỳ chỉnh/chống chặn chính thức mà Adsterra đã cấp cho Popunder/Smartlink. Không thêm proxy, obfuscation hoặc cơ chế tự vượt bộ chặn của Cốc Cốc/trình duyệt.
- Regression khóa việc nhãn không quay lại, trạng thái slot `loading/ready/blocked` và CSS thu slot lỗi.

## 1.3.109 — Tích hợp mạng quảng cáo Adsterra (01/10/2026)

- Thêm bốn tag Adsterra từ publisher site `6090351`: banner 728×90, Native Banner, Popunder miền tuỳ chỉnh và Social Bar tiêu chuẩn; Smartlink miền tuỳ chỉnh chỉ mở sau hành động bấm rõ ràng của người dùng.
- API chống chặn trả placement cho ad unit `28` nhưng ad unit `44` rỗng, nên source không gắn nhãn Social Bar là anti-adblock khi Adsterra chưa cấp mã tương ứng.
- Quảng cáo chỉ mount ở `auto-hh3d.online`/`www` trong production, không tải cho phiên quản trị, localhost, host vận hành, tên miền Vercel đã đóng, trang quản trị, chat frame, trang xác thực/chờ duyệt hoặc trang quyền riêng tư.
- `ADSTERRA_DISABLED=1` là nút dừng khẩn cấp độc lập. Trang quyền riêng tư công bố cookie/tín hiệu thiết bị và nói rõ Auto HH3D không tự dò tiện ích hoặc khoá người dùng chặn quảng cáo.
- Regression `verify:adsterra` khóa byte ID/URL public, host/session gate, bốn script, Smartlink có `rel=sponsored`, phân biệt đúng mã chống chặn và responsive placement.

## 1.3.108 — Giữ vị trí đọc và khôi phục huy hiệu Phòng chat (30/09/2026)

- Box **Phòng chat** chỉ tự bám tin mới khi người dùng còn đứng sát cuối; cuộn lên đọc lịch sử thì nhịp poll 2,5 giây giữ nguyên vị trí thay vì kéo ngược xuống.
- Mốc đã đọc chỉ được đẩy khi tin mới nhất thực sự nằm trong tầm nhìn. Tin đến trong lúc đang đọc phía trên vẫn ở trạng thái chưa xem và cập nhật số đỏ ngay trên icon **Phòng chat**.
- Huy hiệu dùng lại cùng luật `fabBadge` của icon cũ (`1…99`, sau đó `99+`); regression thuần khóa ngưỡng bám cuối và regression component cấm `scrollIntoView` quay lại RoomPanel.

## 1.3.107 — Trung tâm giao tiếp nổi và đổi mật khẩu (30/09/2026)

- Icon chat đơn được thay bằng cụm ba tab **Trò chuyện · Phòng chat · Thành viên** ở góc phải; cả tin riêng lẫn Sảnh đàm đạo mở ngay trong box nổi, không đẩy người dùng khỏi trang đang dùng.
- **Trò chuyện** có tìm thành viên và hộp thư riêng theo từng cặp; số tin chưa đọc và mốc đã đọc được tách riêng cho từng cuộc hội thoại. Tin riêng dùng MongoDB cùng chính sách hết hạn với Sảnh đàm đạo.
- **Thành viên** liệt kê mọi tài khoản đang hoạt động, gồm quản trị viên, kèm trạng thái online/đang bận/offline. Trạng thái online/busy tự rơi về offline khi nhịp trình duyệt quá 90 giây; người dùng có thể chủ động chọn offline.
- Trang **Hồ Sơ** có form đổi mật khẩu, bắt buộc xác minh mật khẩu hiện tại và ghi theo điều kiện hash cũ để hai tab không âm thầm ghi đè nhau.
- Migration `0033_user_presence` thêm enum/trường/index hiện diện; regression khóa session-only API, privacy của danh bạ, unread theo luồng, responsive dock và flow đổi mật khẩu.

## 1.3.106 -- Vấn Đáp theo component 29/09 (schema 86, 30/09/2026)

- Flow VIP và tài khoản thường chuyển sang `#vdStart`, `#vdQuestion`, `#vdAnswers .vd-opt` và `#quiz-wrapper[data-state]`, không còn phụ thuộc cây quiz cũ đã bị gỡ.
- Khôi lỗi chỉ đọc `.vd-opt__text`, bỏ huy hiệu A/B/C/D; phản hồi server theo `.is-right` / `.is-wrong`, hoàn thành bắt buộc `data-state=done`.
- Smoke test dựng đúng markup lồng và click Playwright tin cậy từ hai record thường/VIP; version worker tăng lên `1.3.106`.

## 1.3.105 — Mở tuỳ chọn huyền tinh cho khôi lỗi máy nhà (29/09/2026)

- Tài khoản thường có thể bỏ **Dừng khi đã đủ huyền tinh trong ngày** khi **Giao đàn cho → Máy nhà của tôi**; đây là tài nguyên riêng nên không chiếm ghế chung của tông môn.
- **Khôi lỗi tông môn** và **Ai rảnh cũng được** vẫn ép bật giới hạn như cũ. Nhánh `any` bị giữ khoá vì đàn vẫn có thể được một khôi lỗi tông môn nhận.
- UI dùng chung trạng thái lựa chọn khôi lỗi giữa Tế đàn và Ngọc Giản, nên đổi sang Máy nhà sẽ mở tuỳ chọn ngay; đổi về lối có ghế chung sẽ tick lại ngay. Cửa claim của operator vẫn ép giới hạn để bảo vệ cả snapshot cũ.

## 1.3.104 — Promote repo từ mọi máy và chọn public/private (29/09/2026)

- Thêm promote-github-primary.bat: có thể chép sang bất kỳ máy Windows nào có OpenSSH + khóa OCI, xem dry-run trên server rồi promote mà không cần clone source, Node.js, npm hoặc kết nối database cục bộ.
- CLI server github:promote dùng đúng service transaction của UI; cả BAT và UI cho chọn giữ nguyên, chuyển public hoặc chuyển private. GitHub ID, source, lịch sử và workflow-only ownership vẫn được bảo vệ.
- Nếu ghi sổ thất bại sau khi đổi visibility, service trả repo về public/private ban đầu trước khi khôi phục Actions của primary cũ. Regression khóa CLI, CRLF/ASCII của BAT, UI và rollback visibility.
- Flow tạo repo chính trên UI cũng có lựa chọn public/private; station tạm hoãn ghi nhớ lựa chọn tới lúc materialize primary.
## 1.3.103 — Đồng nhất workflow tạo mới, promote và đội GitHub đang trực (29/09/2026)

- Đối chiếu thực tế phát hiện năm repo đang trực vẫn dùng workflow đời trước: chưa bật `WORKER_SELF_UPDATE`, chưa giữ mã thoát 90 và chưa nối ngay một lượt mới sau khi worker thu đàn để thay runtime.
- Template chung nay biến GitHub Actions thành vòng nuôi thật: worker lệch bản thu đàn sạch rồi thoát 90; workflow ghi nhận đây là kết thúc hợp lệ và dispatch lượt mới tải runtime hiện hành vào `RUNNER_TEMP`.
- Flow tạo repo trên UI, flow promote repo phụ trên UI, CLI tạo kho và lượt phát hành cả đội đều dùng đúng `buildWorkflowOnlyPayload`; source dự án cũ vẫn thuộc repo và không bị xoá/ghi đè.
- Thêm regression `verify:github-workflow-parity` khóa byte workflow được stage bởi helper UI với cùng builder dùng cho deploy, đồng thời sửa kiểm tra CLI cũ còn đòi full worker payload.

## 1.3.102 — Theo component mới của ba quest tài khoản thường (29/09/2026)

- **Điểm Danh** bỏ selector cũ `#checkInButton`: flow chờ `#ddPage`, đọc ô `.dd-tile.is-today`, bấm `#ddStamp` và chỉ nhận thành công khi ô hôm nay có `.is-claimed`.
- **Phúc Lợi Đường** dùng `.pl-chest[data-state]`, `#plDayCount`, `.pl-chest__timer` và `.pl-mile[data-state]`; selector rương/đồng hồ cũ cùng bộ quét `.gift-box` đã được gỡ.
- **Thí Luyện Tông Môn** dùng `#tlPage[data-state]`, `#tlScroll`, `#tlLeft` và `#tlClock`; lượt thứ ba chốt bằng `left=0` thay vì đòi một đồng hồ không còn tồn tại.
- Quest schema tăng lên **85** để hồ sơ cũ được thay ở lần tải kế; regression Chromium và kiểm tra tĩnh khóa cả selector mới lẫn việc loại selector cũ.

## 1.3.101 — Google AdSense trên tên miền chính thức (27/09/2026)

- Tích hợp Auto ads và meta xác minh bằng publisher/client ID công khai của tài khoản AdSense. Script chỉ tải trên `auto-hh3d.online`/`www`; localhost, preview và gương Vercel đã chết luôn sạch quảng cáo.
- Phiên quản trị không tải script quảng cáo để giảm nguy cơ chủ website bấm nhầm quảng cáo của chính mình; `GOOGLE_ADSENSE_DISABLED=1` là nút dừng khẩn cấp.
- Thêm seller record tĩnh `/ads.txt`, trang công khai `/quyen-rieng-tu` và liên kết ở footer. Trang quyền riêng tư nói rõ cookie, web beacon, địa chỉ IP, thiết bị và lựa chọn quảng cáo Google.
- Khóa Google do người dùng cung cấp không được dùng hoặc commit: AdSense browser code chỉ cần publisher ID công khai. Regression quét file Git để chặn khóa Google bị đưa vào source về sau.

## 1.3.100 — Rút gọn trang Tên Miền (27/09/2026)

- Trang `/ten-mien` bỏ phần mô tả dài dưới tiêu đề và dưới từng tên miền; hai thẻ giờ tập trung vào tên, vai trò, trạng thái và hành động mở.
- Hai khối **Luồng chuyển tiếp** và **Khuyến nghị** ở cuối trang được gỡ hoàn toàn để trang ngắn, trực diện hơn.
- Regression khóa các đoạn copy đã gỡ để chúng không vô tình quay lại ở lần chỉnh UI sau.

## 1.3.99 — Đưa Tên Miền ra menu chung (27/09/2026)

- Mục **Tên Miền** rời khỏi trang quản trị Tông Môn và chuyển lên top menu. Khách chưa đăng nhập, tài khoản chờ duyệt, thành viên và quản trị đều nhìn thấy cùng một lối vào.
- Trang công khai `/ten-mien` hiển thị lại catalog tên miền hiện có, không yêu cầu session và không làm lộ cấu hình quản trị.
- Panel tên miền được chuyển thành component dùng chung; regression khóa việc menu xuất hiện cho cả hai nhóm đăng nhập/khách và cấm đưa catalog trở lại admin tab.
- Trang đóng cửa Vercel còn tự dựng đích từ path/query thật của trình duyệt, nên vẫn giữ đúng đường dẫn khi proxy hạ tầng không chuyển đủ URL cho ứng dụng.

## 1.3.98 — Tên miền chính thức và trang tiễn gương Vercel (27/09/2026)

- Tông Môn có tab **Tên miền** mới, liệt kê rõ `auto-hh3d.online` là **hoạt động** và `auto-hh3d.vercel.app` là **đã chết**, kèm vai trò, đường mở và hướng dẫn cập nhật dấu trang.
- Mọi GET/HEAD tới hostname Vercel cũ nay nhận trang đóng cửa dựng đúng prototype đã duyệt: thông báo thân thiện, so sánh hai tên miền, bảo đảm dữ liệu không đổi, đếm ngược 8 giây, nút sao chép và chuyển sang đúng path/query trên tên miền mới. API cũ trả `410 Gone` cùng `activeUrl` thay vì giả làm trạm sống.
- Khôi lỗi, bộ cài, workflow và cron nội bộ ngừng gọi Vercel cũ; fallback chuyển sang `auto-hh3d.online`. Cache DNS một ngày của 1.3.96 cũng đi theo tên miền chính thức. Deployment Vercel chỉ còn nhiệm vụ hiển thị bia chỉ đường, không chạy cron worker.
- Prototype nguồn và ảnh desktop được lưu trong `docs/prototypes/`; regression khóa catalog, status, redirect an toàn, Next.js 16 Proxy 410 và các endpoint vận hành không còn gọi tên miền đã chết.
## 1.3.97 — Gắn auto-hh3d.online vào backend OCI (27/09/2026)

- Tên miền sở hữu riêng `auto-hh3d.online` nay trỏ thẳng bằng GoDaddy DNS tới reserved IP `158.180.59.36` của backend OCI; `www.auto-hh3d.online` giữ CNAME về apex. Caddy phục vụ cả hai hostname và tự cấp/renew TLS, còn `158.180.59.36.sslip.io` vẫn tồn tại làm đường fallback vận hành.
- Script dựng backend nay tạo `/etc/caddy/conf.d/auto-hh3d.caddy` và Caddyfile gốc import `conf.d/*.caddy`. Đây cũng sửa một nợ phục hồi: chạy lại `setup-backend.sh` trước đây có thể ghi đè Caddyfile live rồi làm mất vhost của Jarvis MCP, Astra Nexus và Racing Bois.
- Runbook OCI và README ghi rõ nguồn sự thật DNS/Caddy. Không đổi endpoint nội bộ của khôi lỗi hay game domain; patch này chỉ thêm hostname public cho web production.
## 1.3.96 — Cache DNS gương trạm một ngày (27/09/2026)

- Worker nay giữ kết quả phân giải dương của `auto-hh3d.vercel.app` trong RAM đúng 24 giờ (86.400.000 ms), nên vòng poll/heartbeat không phải hỏi resolver lại mỗi khi mở socket HTTPS mới.
- Cache chỉ áp dụng cho đúng hostname gương; URL chính, `activeUrl` động và mọi host khác vẫn dùng fetch chuẩn. URL gốc không bị đổi sang IP, vì vậy Host, TLS SNI và kiểm tra chứng thư vẫn mang đúng danh tính gương Vercel.
- Các lookup lạnh đồng thời dùng chung một lượt hỏi DNS; IPv4/IPv6 hợp lệ được quay vòng, còn lỗi resolver hoặc danh sách rỗng không được cache. Module đi kèm bundle worker và không thêm dependency npm.

## 1.3.95 — Khóa đủ hai cổng runtime trong workflow lai (26/09/2026)

- Workflow lai của repo chính dùng `WEB_URL` và `WORKER_FALLBACK_URL` ở hai chỗ độc lập: lượt tải bundle runtime và tiến trình worker sau khi tải. Hàng rào render trước đây chỉ cần thấy mỗi biến ít nhất một lần, nên một lần chỉnh template có thể vô tình làm mất một cổng mà gói vẫn được phát hành.
- `renderWorkflow` nay đòi đúng hai khai báo đã render cho từng cổng. Thiếu một, thừa một hoặc còn sót giá trị mẫu đều làm bước dựng dừng trước khi chạm GitHub; các mutation regression hiện có khóa cả ca mất một trong hai khai báo.
- Đây là bản vá bảo vệ cho kiến trúc workflow-only của 1.3.94; cách chạy Chromium, bảo toàn source dự án và vòng nuôi primary không đổi.

## 1.3.94 — Chromium duy nhất, repo promote giữ và tiếp tục nuôi source cũ (26/09/2026)

- Tông Môn bỏ toàn bộ lựa chọn **Trình Duyệt Của Khôi Lỗi**. Worker giờ chỉ dùng Chromium; nhánh Obscura, bộ cài Obscura, setting `browser.engine`, field truyền xuống job và lưới riêng của Obscura đều được gỡ. Giá trị cũ nếu còn trong JSON cấu hình bị schema bỏ qua ở lần lưu kế tiếp thay vì ảnh hưởng runtime.
- Repo GitHub chính chuyển sang kiến trúc lai: trong repo chỉ quản lý `.github/workflows/<workflowFile>`. Mỗi lượt Actions tải gói runtime hiện hành vào `RUNNER_TEMP`, cài Chromium bằng `playwright-core` nằm sẵn trong gói rồi chạy worker từ thư mục tạm. Vì vậy promote/deploy không còn ghi `package.json`, README, `scripts/` hay `src/` của dự án.
- Khi promote repo phụ, toàn bộ source và metadata phát triển của dự án được giữ thành `primarySource`; repo chính cũ khi hạ vai trò cũng giữ lại metadata source trước đó. Vòng Ollama tiếp tục phát triển source trên repo chính mới, nhưng cấm sửa `.github/**`, cấm tự xoá repo chính và không tắt Actions của workflow khôi lỗi.
- Regression mới khóa payload đúng một workflow, runtime tải từ bundle, Chromium-only UI/runtime, bảo toàn source khi promote và hai ca nuôi primary: commit source không đụng workflow, cùng quyết định delete bị chặn an toàn.

## 1.3.93 — Ép khôi lỗi không còn bị một repo hỏng chặn cả tông môn (26/09/2026)

- `force-github-khoiloi.bat` trước đây chạy một dry-run toàn cục rồi coi bất kỳ exit `1` nào là lỗi chết người. Hai station mồ côi trả GitHub `404 Not Found` vì vậy làm wrapper dừng trước bước thật, dù năm repo còn lại hoàn toàn khỏe; nhìn từ ngoài, bấm script đúng là “không có tác dụng”.
- CLI phát hành nay có contract tường minh `--allow-partial`: mixed dry-run trả `0` khi còn ít nhất một mục tiêu lành; lượt thật vẫn xử lý từng repo và trả `3` nếu chỉ thành công một phần. Batch hiểu mã `3`, báo repo lành đã xong và giữ nguyên danh sách repo/PAT hỏng để sửa sau. CLI thường không bật cờ này vẫn giữ hành vi nghiêm ngặt cũ.
- Nếu mọi mục tiêu đều hỏng, hoặc lỗi xảy ra trước vòng từng repo như SSH/database/preflight chung, exit vẫn là `1` và không có thao tác nguy hiểm nào được giả nhận thành công. `--repo` vào đúng một repo hỏng cũng vẫn dừng như trước.
- `verify:github-deploy` khóa bảng quyết định exit, hai lần truyền `--allow-partial`, nhánh batch xử lý exit `3`, cùng yêu cầu file `.bat` phải là ASCII + CRLF + newline cuối file.

## 1.3.92 — Hoang Vực nhận đúng hết lượt trên giao diện mới (26/09/2026)

- Bản ghi `hoang-vuc-20260926-130504`, video `/watch`, DOM và network cùng chỉ ra thay đổi thật của trang: bộ đếm không còn là câu `Lượt đánh còn lại: 0`. Nó được tách thành `.ra-label` + `.ra-count` và mang giá trị máy đọc được ở `data-count="0"`; `boss.min.js` cũng cập nhật chính attribute này sau mỗi đòn.
- Flow cũ vì vậy bỏ lọt trạng thái đã đủ 5 lượt. Tệ hơn, khi đòn thứ năm không còn `next_attack_time`, script của trang chạy nhánh không-cooldown và hiện lại `#battle-button`; dùng “nút Khiêu Chiến đã ẩn” làm nhân chứng chung có thể khiến flow tưởng đòn cuối chưa được ghi rồi thử lại hoặc báo hỏng.
- Cả twin VIP `hoang-vuc` và tài khoản thường `hoang-vuc-thuong` nay dùng hai nhân chứng server-backed: `#countdown-timer.is-visible` cho lượt 1–4, hoặc `.remaining-attacks[data-count="0"]` cho lượt cuối. Trạng thái 0 được chặn ngay khi mở trang và được chốt lại ngay sau đòn thứ năm, nên sổ ngày nhận `dailyCapReached` trong chính lượt chạy đó.
- Quest profile tăng schema **83 → 84** để desktop thay hồ sơ đã lưu. Regression Chromium riêng chạy engine thật cho cả hai hạng, khóa ba ca: vào trang đã 0 lượt, đánh lượt thứ năm khi nút vẫn hiện, và một đòn thường còn cooldown. Lưới smoke dùng đúng markup/behavior ngày 26/09 thay cho câu chữ cũ.

## 1.3.91 — Promote repo phụ thành repo chính ngay trong Kho GitHub (24/09/2026)

- Trang chi tiết của từng station nay có nút **Promote làm repo chính** trên mọi repo phụ hợp lệ. Repo được chọn giữ nguyên lịch sử Git, nhận payload/workflow khôi lỗi hiện hành, `WORKER_TOKEN`, nhánh mặc định `main` và trở thành primary của chính station đó.
- Nếu station đang có repo chính thật, repo chính cũ được hạ xuống `companionRepos` thay vì bị xoá; Actions của nó bị tắt trước khi repo mới được nhận vai trò chính. Nếu station đang ở chế độ hoãn primary thì promote chỉ materialize repo phụ thành primary, không bịa ra một repo cũ để hạ vai trò.
- Cutover có advisory lock cho cả slug cũ, slug mới, WORKER_ID và vòng companion. GitHub ID được kiểm trước khi chạm repo; repo đang `pendingDelete` không có thao tác Promote. Khi registry mutation hỏng sau lúc staging, repo mới bị tắt Actions và repo chính cũ được bật lại nếu trước đó đang chạy, ưu tiên tránh hai worker cùng chạy một danh tính.
- Khi repo phụ đã có nhánh `main`, payload được chồng lên cây `main` hiện tại; nếu default branch khác `main`, lịch sử nhánh cũ được giữ làm parent của commit promote. Các file ngoài payload khôi lỗi không bị xoá. Regression mới đóng đinh swap thường, deferred primary, ID mismatch, rollback Actions và UI 390/1366 px.

## 1.3.90 — Xóa được kho khi tài khoản GitHub đã biến mất (21/09/2026)

- Nút **Xoá** trong Nuôi kho GitHub trước đây không gửi `expectedGroup` dù server bắt buộc phải có. Field này bị đặt nhầm trong form **Nuôi ngay**, nên mọi lượt xóa dừng ngay ở cảnh báo “Danh sách repo chính của tài khoản đã thay đổi” và chưa bao giờ tới nhánh kiểm account đã bị xoá/đình chỉ.
- `expectedGroup` nay nằm đúng trong form Xoá và bị gỡ khỏi form Nuôi ngay. Hàng rào stale-list vẫn giữ nguyên: nếu danh sách primary thật sự đổi giữa lúc trang mở và lúc xác nhận, server vẫn từ chối an toàn.
- Khi PAT đã chết và public GitHub trả 404/451 cho account, luồng xóa cũ nay thực sự được chạm tới: hệ thống chỉ gỡ các station của account khỏi registry local, không gửi DELETE mù tới repo không còn tồn tại; companion repos vẫn theo đúng thông báo xác nhận hiện tại.
- Regression UI giờ kiểm fingerprint nằm trong **chính form Xoá**, tránh kiểu test cũ chỉ tìm field cùng tên ở bất kỳ form nào rồi đậu suông. State-machine account deletion tiếp tục đóng đinh ca PAT 401 + account 404 → local-only removal.

## 1.3.89 — Nuôi repo phụ trước, profile GitHub gọn hơn, Auto dễ bấm hơn (21/09/2026)

- Form **Tạo kho GitHub mới** có thêm chế độ **Tạm thời chưa tạo repo chính / chưa chạy workflow khôi lỗi**. Ở chế độ này Jarvis chỉ đăng ký PAT + danh tính station, giữ chỗ tên repo/WORKER_ID và cho vòng Ollama tạo/nuôi repo phụ; cron primary keepalive bỏ qua station đó. Khi admin mở lại station, bỏ tick rồi lưu, Jarvis materialize repo chính **in-place**, giữ nguyên toàn bộ companion repos/runtime trace, cài secret, push workflow và dispatch khôi lỗi.
- Provisioning mới yêu cầu classic PAT có thêm scope `user` để có thể cập nhật profile. Sau khi repo phụ được nurture, Ollama tạo một profile pseudonymous dev ngắn gọn rồi PATCH các field GitHub hỗ trợ như name/bio/company/location. Hệ thống không bịa công ty/trường/địa điểm thật. GitHub PAT không có API upload avatar nên avatar được giữ nguyên/default và trả warning rõ — không dùng browser bypass hay giả báo thành công.
- Account-wide primary deletion hiểu deferred row là **tên repo dự kiến**, không phải repo GitHub thật: DELETE chỉ gửi tới primary đã materialize; deferred station chỉ rời registry còn companion repos vẫn được giữ đúng contract cũ. Có regression riêng cho ca 1 primary thật + 1 deferred.
- Trên Auto, khối **Hẹn giờ quest** chuyển sang cột trái ngay dưới Ngọc Giản và có collapse riêng. Các collapse quest tăng hit-area tối thiểu 44px, rộng hơn với nhãn **Mở/Gấp**, giúp bấm dễ hơn thay vì phải chọt đúng tam giác nhỏ.

## 1.3.88 — Bấm khung reply để nhảy tới tin gốc (21/09/2026)

- Khung trích dẫn trong một tin trả lời nay là vùng bấm thật: click vào là Phòng Chat tự cuộn tới message gốc và làm bong bóng gốc sáng nhẹ để mắt bắt được vị trí.
- Nếu tin gốc đã tải nhưng đang nằm ngoài cửa sổ render, chat tự nới cửa sổ trước khi cuộn. Nếu tin gốc còn ở page cũ hơn, client tự lật tuần tự tối đa 20 page để giữ timeline liên tục rồi mới nhảy; tin đã hết hạn thì báo rõ thay vì im lặng.
- Regression Chromium dựng reply ở trang mới nhất nhưng target nằm sâu ba page cũ, rồi kiểm đúng ba việc: quote là button thật, client tự tải tới target, target thực sự nằm trong viewport và được highlight.

## 1.3.87 — Hẹn giờ từng quest theo giờ Việt Nam mỗi ngày (20/09/2026)

- Tab Auto có thêm khối **Hẹn giờ quest**: bấm Thêm hẹn giờ, chọn quest, nhập giờ/phút/giây rồi lưu. Mỗi quest có tối đa một mốc mỗi ngày; cùng một mốc áp cho cả flow VIP và thường, còn quest đang tắt trong Ngọc Giản vẫn giữ trạng thái tắt — lịch không tự bật nó.
- Trước mốc hẹn, riêng quest ấy bị gác; từ đúng HH:MM:SS tới hết ngày nó chạy lại bằng flow/cooldown cũ. Server ghim `next_run_at` vào mốc tuyệt đối gần nhất nên lịch không phụ thuộc jitter hay múi giờ của máy worker. Sửa/xoá lịch đánh thức job đang queued một lần để cấu hình mới có hiệu lực ngay; job đang chạy không bị cắt giữa chừng.
- Hẹn giờ không thay luật ngày: hub quest vẫn đi qua `daily_done`/daily-cap như cũ, đủ chỉ tiêu rồi thì bị bỏ khỏi các vòng sau dù mốc hẹn còn mở. Khi hub đã đủ nhưng một quest hẹn khác còn chờ trong ngày, job thức ở mốc hẹn ấy thay vì ngủ thẳng tới nửa đêm. Có verifier riêng đóng đinh UTC+7, đúng giây, twin VIP/thường, quest tắt và daily-cap.

## 1.3.86 — Hoang Vực hiểu component hồi chiêu mới `g/p/s` (20/09/2026)

- Recording `hoang-vuc-20260920-133800` cho thấy các control chính vẫn còn nguyên cho cả flow VIP và thường: nút Khiêu Chiến, Đổi hệ, hộp xác nhận mới, màn Tấn Công, bảng tổng kết và nút Trở Lại đều giữ selector hiện tại. Lỗi tương thích thật nằm ở component hồi chiêu mới: trang đổi từ câu đầy đủ sang dạng `Hồi chiêu 14p 50s` (và có thể `1g ...`).
- Parser cooldown ở worker Web và parser chạy ngay trong trang nay cùng hiểu `g = giờ`, `p = phút`, `s = giây`. Trước bản này `14p 50s` bị bỏ mất phần phút và thành 50 giây — đủ để làm vòng chạy quay lại quá sớm dù server thật đang khoá gần 15 phút.
- Request/response trong record xác nhận cú đánh được server ghi nhận ngay và số lượt giảm, còn summary/cooldown chỉ hiện sau hoạt ảnh khoảng 12 giây. Vì vậy flow vẫn giữ cửa chờ/tải lại hiện có thay vì thêm một đường đánh thứ hai; fixture Chromium được đổi sang đúng markup `Hồi chiêu · 7p 19s` để lần sau parser trôi lệch sẽ đỏ ngay.

## 1.3.85 — Nhiệm vụ ngày còn dở thì vòng kế nghỉ ít nhất 10 phút (20/09/2026)

- Nhật ký production cho thấy Phần Thưởng Hoạt Động đang hẹn 30 phút nhưng vòng kế vẫn thức sau 31–58 giây. Timer hub không sai: Mê Cung cố ý tự khai 60 giây sau một lượt thành công, còn bộ lập lịch lấy cooldown nhỏ nhất của cả vòng, nên 60 giây lấn át mọi nhịp khác.
- Khi kế hoạch vẫn còn nhiệm vụ ngày chưa được trang xác nhận đủ lượt, vòng kế nay có sàn 10 phút (cộng jitter 0–25 giây). Mê Cung vẫn giữ nhịp 60 giây của riêng nó, nhưng không còn được phép kéo cả đàn quay nóng trong giai đoạn việc ngày còn dở.
- Khi các nhiệm vụ ngày đã vào sổ đủ lượt, sàn 10 phút tự biến mất; cooldown thật của Hoang Vực, Bí Cảnh, Luyện Đan và Mê Cung lại quyết định như trước. Regression test đóng đinh cả hai phía để không đổi một lỗi quay nóng lấy một lỗi thức muộn.

## 1.3.84 — Nhận cookie hoathinh3d.de ngay khi site vừa đổi TLD (19/09/2026)

- File export mới mang wrapper `{url, cookies}` với URL nguồn `https://hoathinh3d.de` cùng các field `hostOnly`, `session`, `storeId`, `sameSite` và `expirationDate`. Các field ấy vốn đọc được; lỗi thật nằm ở bộ lọc domain vẫn đối chiếu với target `.so`, nên cookie `.de` hợp lệ bị loại sạch và giao diện báo nhầm là chuỗi cookie không đọc được.
- Parser nay dùng `url` của wrapper làm nguồn domain khi URL đó vẫn thuộc cùng họ `hoathinh3d.*`. Hàng rào site khác giữ nguyên: wrapper từ domain không cùng second-level domain không thể nới phép lọc. Regression test đóng đinh cả ca `.so → .de` và ca export site lạ.
- Tên miền mặc định chuyển sang `https://hoathinh3d.de`; hướng dẫn lấy cookie cũng cập nhật theo domain hiện tại. Cấu hình production được đổi sang `.de` trong cùng lượt phát hành để khôi lỗi không còn gõ cửa `.so`.

## 1.3.83 — Lỗi tạo kho GitHub nói đúng nguyên nhân (14/09/2026)

- Màn hình trong lượt lỗi 14/09 chỉ báo chung “Không thể chuẩn bị kho GitHub”, trong khi active release `1.3.82` đã được tái hiện trực tiếp: lock artifact đúng bản, payload sinh đủ 22 tệp, local preflight, git staging, database và advisory lease đều qua. Lượt cũ dừng trước khi có slug nhưng raw exception đã bị nuốt, nên không còn bằng chứng để phân biệt PAT bị từ chối, thiếu scope hay input sai.
- Provisioning nay gắn từng bước với một mã lỗi hữu hạn. PAT HTTP 401, scope `repo`/`workflow`/`delete_repo` còn thiếu, tên repo/workflow sai, sổ database, Git/gh, payload, collision, probe, lease và local staging đều có câu trả lời riêng; complaint tên kho của validator không còn bị đổi thành lỗi PAT/cấu hình chung.
- Mỗi thất bại trả một mã chẩn đoán 16 ký tự cho admin. Journal production chỉ ghi `{diagnosticId, stage, step, code}`; không ghi raw error, stack, argv, env, stdin, PAT, token, owner, repo hay slug. Form giữ nguyên phép redaction ở biên và hiển thị mã/code dưới lời lỗi.
- Input tên repo và workflow có thêm pattern trình duyệt để chặn ký tự sai trước khi gửi. Các kiểm tra offline đóng đinh phân loại lỗi, mã chẩn đoán, đường truyền qua server action và cách hiển thị ở modal 390/1366 px.
- `git archive` trên máy Windows từng áp `core.autocrlf=true`, làm release trên Linux mang CRLF và khiến verifier LF-only báo hỏng dù preflight thật đã qua. Backend deploy nay tắt riêng cấu hình ngầm này, giữ đúng byte đã commit cùng các luật BAT=CRLF/SH=LF; các phép đọc workflow chấp nhận cả hai kiểu EOL.

## 1.3.82 — Mỗi kho GitHub mang một diện mạo riêng (13/09/2026)

- README, About, tên workflow và tên job của repo chính nay cùng lấy từ một hồ sơ chủ đề riêng. Mười hai chủ đề đời thường kết hợp sáu bố cục README làm các kho không còn lặp lại câu “Scheduled background task runner” hay cùng một khuôn trình bày.
- Hồ sơ được chọn ổn định bằng SHA-256 của `WORKER_ID`: cùng một repo nhận lại đúng nội dung qua mọi lượt deploy, trong khi repo khác rơi vào tổ hợp khác. Phần công khai không nội suy `WORKER_ID`, URL backend hoặc từ ngữ vận hành.
- Workflow dùng placeholder bắt buộc cho hai tên hiển thị và kiểm tra chúng đã được thay đúng một lần. Tên file workflow, job key `linh-su`, self-dispatch và `WORKER_ID` nội bộ giữ nguyên, nên đổi giao diện không làm đứt dispatch hay điểm danh.
- Luồng tạo repo mới đặt About từ cùng hồ sơ. `github:deploy` nay cũng so About của repo hiện có, đọc lại GitHub ID, nhánh và giá trị ngay trước PATCH rồi GET nghiệm thu; nếu lượt đọc sát ấy thấy thay đổi đồng thời thì dừng thay vì ghi đè.

## 1.3.81 — Sửa quyết định JSON của Ollama (13/09/2026)

- Lượt gọi thật cho `zenon6415/rust-mark-down-parser` cho thấy Ollama trả HTTP 200 nhưng hai câu trả lời liên tiếp đều là JSON sai cú pháp gần cuối. Parser cũ chỉ nhận JSON thuần hoặc một code fence bao trọn, rồi gửi lời repair quá chung nên model lặp lại cùng dạng lỗi.
- Nay chấp nhận đúng một object hợp lệ nằm trong lời dẫn, code fence hoặc sau khối suy luận; dấu ngoặc và chuỗi `<think>` trong source được giữ nguyên. Hai object vẫn bị từ chối, còn toàn bộ kiểm tra field, secret, path, kích thước và quyền không đổi.
- Chuỗi nhiều dòng có control character thô được chuẩn hoá theo đúng phép escape của JSON. Các lỗi cú pháp khác vẫn phải qua lượt repair, với vị trí lỗi, yêu cầu bỏ Markdown fence, escape nội dung file và temperature 0.
- Giữ `done_reason` của Ollama: output bị cắt vì giới hạn token sẽ bỏ phần dở và yêu cầu một thay đổi nhỏ hơn hoặc `wait`. Probe không ghi dữ liệu trên đúng snapshot lỗi đã thành công sau một lượt repair, trả quyết định commit hai file.
- Không bật structured output vì tài liệu Ollama ghi Cloud chưa hỗ trợ khả năng này.

## 1.3.80 — Hoang Vực và Khoáng Mạch theo hộp xác nhận mới (13/09/2026)

- Bản ghi `hoang-vuc-20260913-002546` cho thấy nút `#battle-button` vẫn hiện và bấm được; lỗi `Click hỏng` là hậu quả của hộp `Đổi` phía trước chưa được đóng. Trang đã thay `.swal2-confirm` bằng `#hh3d-confirm-layer .hh3d-confirm__btn--confirm`, nên lớp phủ còn nằm trên màn và chặn cú KHIÊU CHIẾN kế tiếp.
- Cả twin VIP và Thường của Hoang Vực nay chờ rồi bấm nút positive trong component mới. Fixture bắt đầu ở Ngũ Hành bất lợi, chỉ đạt nếu bot đổi thành công, đóng lớp phủ, khiêu chiến, tấn công và đọc lại lượt `5 → 4` cùng cooldown.
- Bản ghi `khoang-mach-20260913-002738` và probes xác nhận mọi selector SweetAlert2 cũ đều `no match`; hộp vào mỏ dùng `#hh3d-confirm-layer`, nút thật mang class `.hh3d-confirm__btn--confirm`, còn AJAX sau cú bấm trả `Đã di chuyển sang khoáng mạch`.
- Ba điểm xác nhận của Khoáng Mạch — vào mỏ, đoạt quyền chủ mỏ và mua Linh Quang Phù — cùng chuyển sang component mới cho cả tài khoản VIP lẫn Thường. Các cổng ngưỡng, hạn mức phù và nhân chứng phản hồi mạng giữ nguyên.
- Schema quest tăng `82 → 83` ở nguồn desktop và hồ sơ web. Profile được xuất lại từ `DefaultQuestProfile.cs`; smoke Chromium chạy `520 thuận, 0 nghịch` với fixture không còn dựng SweetAlert2 cho hai trang này.

## 1.3.79 — Thu gọn tab Kho GitHub (12/09/2026)

- Chia màn quản lý thành ba subtab `Kho chính`, `Ollama` và `API key`; lựa chọn được ghi vào URL và giữ nguyên sau khi tải lại.
- Màn mặc định chỉ hiện trạng thái tóm tắt của kho chính, số repo phụ và cảnh báo cần xem. Chi tiết từng repo phụ vẫn nằm ở trang riêng.
- Form tạo/sửa kho chỉ mở khi bấm nút, nằm trong hộp cuộn riêng có hỗ trợ bàn phím. Cấu hình Ollama và danh sách key cũng được xếp lại gọn hơn.
- Rút các đoạn hướng dẫn dài thành ghi chú ngắn và sửa đường quay lại từ trang chi tiết để trở về đúng tab Kho GitHub.

## 1.3.78 — Giữ tab Tông Môn sau khi tải lại (12/09/2026)

- Tab đang mở trên trang admin được ghi vào tham số `tab` của URL; tải lại trang hoặc render lại từ server vẫn trở về đúng khu đang làm việc.
- Lựa chọn tab giữ nguyên các tham số tìm kiếm/lọc hiện có. Giá trị tab không hợp lệ hoặc tab mà tài khoản không được quyền thấy sẽ tự rơi về tab đầu tiên.

## 1.3.77 — Tách tên repo chính khỏi tên khôi lỗi (11/09/2026)

- Tạo repo chính qua admin, CLI hoặc tên do Ollama chọn đều bị chặn nếu trùng với bất kỳ `WORKER_ID` đã đăng ký hoặc dòng đang điểm danh trong bảng `workers`.
- `WORKER_ID` của repo chính được tạo riêng, không còn lấy theo tên repo. Tên người dùng nhập vẫn được giữ nguyên nếu hợp lệ và không đụng tên khôi lỗi.
- Luồng đặt tên bằng Ollama nhận danh sách tên cần tránh và tự sửa nếu model trả về tên đã dùng, trùng worker hoặc không đúng cú pháp GitHub.
- `github:rename` nay chỉ đổi tên repo chính đang trùng tên khôi lỗi, giữ nguyên `WORKER_ID`, không đụng repo phụ và có thể nhận `--repo owner/repo` để xử lý một kho.

## 1.3.76 — Xóa repo chính theo tài khoản từ admin (11/09/2026)

- Nút Xóa của một station nay xóa mọi repo chính đã đăng ký dưới cùng tài khoản GitHub, xác minh đúng `full_name` và ID đã lưu, đọc lại 404 sau khi xóa rồi mới gỡ các station khỏi sổ.
- Repo phụ không bao giờ trở thành đích của API xóa và vẫn nằm nguyên trên GitHub. Trang xác nhận hiển thị trước số repo chính sẽ mất vĩnh viễn và số repo phụ được giữ.
- Tài khoản đã biến mất, bị đình chỉ hoặc bị chặn pháp lý được phép chỉ gỡ sổ. PAT hỏng trong khi tài khoản vẫn tồn tại, thiếu quyền, rate limit, lỗi mạng và lỗi GitHub tạm thời đều giữ nguyên sổ để tránh bỏ sót repo.
- Khóa theo tài khoản chặn lượt tạo repo mới và vòng nuôi chạy xen lúc xóa. Toàn bộ repo chính được kiểm tra trước lệnh DELETE đầu tiên; nếu xóa dở, sổ vẫn giữ để lượt sau tiếp tục an toàn.

## 1.3.75 — Đọc tên do Gemma trả về (11/09/2026)

- Lượt gọi thật cho thấy Gemma bọc JSON tên kho trong một khối Markdown dù được yêu cầu trả JSON thuần. Chấp nhận đúng một khối JSON đầy đủ, vẫn từ chối văn bản xen ngoài, nhiều kết quả, tên sai cú pháp và dữ liệu bí mật.
- Thêm kiểm tra theo dạng phản hồi quan sát được trên Ollama Cloud để tên hợp lệ không bị báo lỗi sau hai lượt.

## 1.3.74 — Ollama đặt tên repo chính (11/09/2026)

- Bỏ bộ ghép từ và hậu tố hex khỏi tên mặc định của repo chính. Form admin và CLI cùng nhờ Ollama chọn tên khi để trống, dùng model và khóa đã cấu hình; tên người dùng nhập được giữ nguyên.
- Việc đặt tên chỉ chạy sau khi kiểm tra PAT/quyền GitHub, có giới hạn thời gian và kiểm tra tên hợp lệ. Ollama lỗi thì dừng trước khi tạo; tên trùng cũng dừng, không nối thêm hậu tố hay tự nhận kho đã có.
- Dùng chung client Ollama với kho phụ để giữ đúng hành vi khóa/cooldown. Chỉ gửi yêu cầu đặt tên và lịch sử tên gần đây, không gửi PAT hay endpoint backend.
- Luồng xem trước dùng tên mẫu được ghi rõ, không gọi model. Công cụ dựng gói cấp thấp yêu cầu tên cụ thể khi tạo thật; launcher hướng người dùng tới luồng Ollama chung.

## 1.3.73 — About kho phụ và lựa chọn ngôn ngữ (11/09/2026)

- Bỏ hậu tố nhận diện `[companion:…]` khỏi About khi tạo repo; ID và tiến độ chỉ lưu trong backend. Lượt tạo mất phản hồi và chưa lưu được ID sẽ dừng để kiểm tra, không tự nhận repo cùng tên.
- Thêm công cụ dọn About của các kho phụ đã đăng ký: mặc định xem trước, kiểm định danh, lưu ID trước khi bỏ dấu cũ, giữ nguyên mô tả và xác minh lại sau cập nhật.
- Ollama tự chọn ngôn ngữ trước khi chọn dự án mới. Lịch sử tám kho gần nhất trên các tài khoản giúp tránh lặp ngôn ngữ vừa dùng hoặc đang chiếm đa số; kết quả không đạt được yêu cầu sửa lại.
- Chấp nhận ngôn ngữ và phần mở rộng source mới qua khai báo tệp, kiểm tra khớp với các ngôn ngữ nhận diện được và giữ ngôn ngữ của dự án đang phát triển.
- Bổ sung kiểm tra hồi phục theo ID riêng, làm sạch metadata, đa dạng ngôn ngữ, đọc/commit phần mở rộng chưa biết và bảo toàn giới hạn quyền ghi source.

## 1.3.72 — Tạo repo GitHub trực tiếp từ admin (11/09/2026)

- Thay form chỉ ghi sổ bằng luồng provisioning chung với CLI: suy ra tài khoản từ PAT, tạo repo, đẩy source/workflow, đặt secret, ghi sổ và khởi động workflow/kho phụ.
- UI và launcher hỏi tên repo, tên workflow và giới hạn lượt đẩy mỗi kho phụ. Bỏ trống dùng tên tự sinh, `linh-su.yml` và `5`; WORKER_ID lấy theo tên repo.
- Repo tồn tại hoặc không xác minh được thì dừng trước khi tạo. Rollback chỉ áp dụng repo vừa được xác nhận tạo bởi lượt này, kiểm ID/HEAD và xác minh đã xóa; kết quả mơ hồ được báo để kiểm tra.
- Web đọc payload từ release không có `.git`, dùng lockfile tạo sẵn; CLI lấy source và lockfile từ cùng Git HEAD. Workflow tùy chỉnh được dùng cả khi gọi lượt kế và deploy sau này.
- Các bước mạng/tiến trình chạy bất đồng bộ, có deadline chung và thời gian dự phòng dọn dẹp. UI phân biệt lỗi tạo với cảnh báo sau khi repo đã được đăng ký.

## 1.3.71 — Ollama quản lý kho phụ và tra cứu tài liệu (10/09/2026)

- Thêm trang chi tiết kho GitHub, mặc định ba repo phụ và ghi đè số lượng theo từng kho; quyền fork/tự xóa mặc định tắt.
- Dùng Ollama Cloud để chọn dự án, viết source và quyết định lần làm tiếp. Admin cấu hình model, context budget và nhập khóa mã hóa với trạng thái/cooldown riêng.
- Thêm WebSearch/SearXNG và WebFetch theo harness Jarvis Code, với context theo tệp đầy đủ, kiểm tra đầu ra, giới hạn tool và truy cập web công khai.
- Lưu tiến độ tạo/xóa, kiểm ID repo, chống ghi đè thay đổi đồng thời và bảo vệ source chưa được model đọc. Timer kiểm tra việc tới hạn mỗi năm phút.
- Bỏ endpoint trong mẫu README; công cụ metadata riêng đã làm sạch hai repo chính đang đăng ký, không thay source/workflow.
- Sửa bảy chẩn đoán kiểu cũ trong script kiểm tra/vận hành. Quy ước phát hành tự động sau patch được lưu trong AGENTS.md.

## 1.3.70 — Tám khôi lỗi còn sống nhưng gõ vào một trạm đã chết

Sáng 08/09, tám khôi lỗi tông môn cùng ngừng điểm danh trong 11 giây. GitHub Actions không
chết: mọi runner vẫn đứng ở bước `Trực ca` và lặp mỗi năm giây. Cái chết nằm trước app — cả tám
workflow nướng `WEB_URL=https://auto-hh3d-4.vercel.app`, còn tài khoản Hobby giữ project ấy bị
Vercel soft-block lúc 07:10:22 giờ VN với `FAIR_USE_LIMITS_EXCEEDED / edgeRequest`. Mép Vercel
trả `402 DEPLOYMENT_DISABLED`; cùng thời điểm, usage 30 ngày đã khoảng 3,06 triệu Edge Requests
trên hạn 1 triệu. Tám lượt poll mỗi năm giây tự tạo khoảng 138.240 request/ngày, gần khớp dải
150–170 nghìn/ngày đo từ API của chính project.

Khôi lỗi trước đây chỉ biết theo `409 + activeUrl` do app phát. Một deployment chết ở mép không
bao giờ chạy được app để phát 409, nên `controlFollow` ném 402, vòng ngoài bắt lỗi rồi lại gõ đúng
cái xác ấy. Cron, nối chuỗi và restart cũng chỉ dựng một runner mới mang cùng URL hỏng.

Bản vá có hai lớp:

- workflow GitHub mới đi thẳng `https://158.180.59.36.sslip.io`; cổng Vercel ổn định còn lại là
  `WORKER_FALLBACK_URL`, không nằm trên đường poll thường;
- worker chỉ nhận fallback là một HTTPS origin sạch do operator cấu hình. Đúng chữ ký
  `402/DEPLOYMENT_*` được replay một lần vì request chắc chắn bị chặn trước app; một câu tương tự
  trong body 500 không được tin. Lỗi mạng, body truyền dở và 502/503/504 chỉ đổi cổng cho lượt kế,
  không replay POST mơ hồ. Redirect tự động bị tắt để Bearer token không thể theo một `Location`
  lạ; response đồng thời dùng compare-and-swap để lời cũ không kéo URL ngược. Fallback không dính
  vĩnh viễn: mỗi năm phút một probe GET không token thử cổng chính, sống lại thì tự trở về.
  Probe chạy nền và có timeout nên một primary blackhole không chặn heartbeat qua fallback;
  chính POST worker cũng hết hạn sau 15 giây, nằm xa dưới cửa reaper ba phút.

Đường dựng kho mới không còn lấy `activeUrl` Vercel từ control doc làm bootstrap worker. Lượt
phát hành vẫn có thể đổi `WEB_URL` tường minh, nhưng template bắt buộc phải giữ cổng cứu hộ.
Lưới env cũng được sửa để neo vào đúng bước `Trực ca` thay vì đọc nhầm khối env của Obscura.

Đo: `verify:worker-follow` 88/88 (gồm failback, blackhole, body đứt, hai chiều 409/fallback);
`verify:worker-env` 25/25. `verify:github-deploy` khóa cả
workflow sinh ra và chạy sau khi commit vì gói cố ý đọc blob `HEAD`. Phát hành production đổi
cả mười kho sang backend trực tiếp; hàng rào `heldJobs` giữ nguyên runner nào còn cầm đàn.

## 1.3.69 — Vấn Đáp chịu được nguồn chập chờn; Khoáng Mạch có hạn mức mua phù

Ảnh lỗi ngày 06/09 ghi đúng một chuỗi nguyên nhân: nguồn `user_search.php` trả HTTP thành
công nhưng parser không đọc được dòng nào, nên câu “Vũ hồn thứ hai của Đường Tam là gì?” dù
có sẵn đáp án **Hạo Thiên Chùy** vẫn bị bỏ lại. Regex cũ đòi thẻ `<tr>`/`<td>` trần và đủ
thẻ đóng; phản hồi gây lỗi không được lưu lại để kết luận nó lệch ở đâu, nhưng chính trang
hiện đã có các dòng HTML thiếu `</td>` và chứng minh giả định ấy không còn an toàn.

Parser mới tách theo thẻ mở, chấp nhận thuộc tính và ô thiếu thẻ đóng nhưng vẫn buộc cột đầu
là ID số để không nuốt bảng khác. Nếu một lần tải trả trang rỗng hoặc lỗi mạng, worker thử
lại đúng một lần rồi mới cảnh báo; cache tốt trước đó vẫn được giữ. Verifier tải nguồn thật,
đóng đinh đúng câu trong ảnh và thêm fixture malformed cho cả web lẫn parser C#.

Khoáng Mạch không còn ghim cứng một Linh Quang Phù mỗi ngày. Hai khung VIP và Thường đều có
ô **Số lá tối đa mỗi ngày**, nhận 1–3 và mặc định 1. Cổng mua lưu `{day,count}` trong
`localStorage`, vẫn đọc được dấu ngày chuỗi của bản cũ. Trên web, mỗi lần mua phát một dấu
duy nhất về sổ của đàn; vì vậy bộ đếm sống qua việc vòng sau chuyển sang khôi lỗi khác và hai
flow hạng tài khoản dùng chung đúng hạn mức của tài khoản.

Schema quest 82 thêm option `phuDailyLimit` cho cả hai flow. Smoke Chromium chạy ba lượt với
trần 2: mua ở lượt một, mua ở lượt hai, chặn lượt ba; toàn bộ 515 phép hồi quy đều xanh.

## 1.3.66 — Sức chứa túi đan theo đúng tài khoản

Bốn con số 10/6/4/2 trong record chỉ thuộc về tài khoản được quay, không phải trần chung của
mọi túi. Dòng trợ giúp ở cấu hình từng biến chúng thành mặc định cố định, khiến người dùng
nâng túi vẫn nhìn thấy sức chứa cũ. Nay mỗi lượt Luyện Đan VIP hoặc Thường đọc bốn mẫu số
ngay trên `#ldBagPillStats .ld-bag-usage--stored` và báo về tài khoản của chính lượt chạy đó.
Không mượn sức chứa của tài khoản trước, không gán mặc định khi chưa đọc được trang.

`game_accounts` giữ lần quan sát gần nhất cùng thời điểm dò; dashboard nhận thay đổi qua
luồng tài khoản sẵn có. Mỗi nhóm cấu hình liệt kê riêng tài khoản VIP hoặc Thường, có ngày giờ
dò và trạng thái chưa biết. Giá trị **Giữ tối đa** do người dùng chọn vẫn giữ nguyên: sức chứa
chỉ là thông tin tham khảo, không tự sửa hạn mức hoặc đổi chính sách phân giải.

Worker gửi đủ bốn số nguyên không âm qua `pillBagCaps`. API kiểm tra quyền của job và chỉ ghi
nếu tài khoản, chủ sở hữu, cookie snapshot và trạng thái đang chạy còn khớp. Đổi cookie xóa
quan sát cũ, báo cáo đến muộn từ cookie trước không thể ghi đè. Trang thiếu hàng, trùng hàng
hoặc dữ liệu lỗi thì không cập nhật; lỗi báo cáo cũng không làm hỏng quest. Worker cũ vẫn chạy
bình thường, chỉ chưa gửi sức chứa cho đến lượt dùng gói mới.

Ba bộ kiểm thử riêng phủ nguồn đọc DOM trong Chromium, cô lập nhiều tài khoản, helper quan
sát, giao diện theo hạng và đường lưu có ràng buộc quyền/cookie. Migration chỉ thêm hai cột
nullable, không đoán sức chứa cho tài khoản chưa được dò.

---

## 1.3.65 — Luyện Đan đếm hạn mức riêng từng phẩm

Bản ghi `luyen-dan-duong-20260901-121715` cho thấy bốn bộ đếm độc lập trong cùng một túi:
**Hạ 6/10 · Trung 0/6 · Thượng 0/4 · Cực 0/2**. Video còn nhắc hai lần rằng hạn mức phải theo
từng loại, không phải tổng đan. Phản hồi `/wp-json/hh3d/v1/luyen-dan/state` xác nhận cùng sự
thật ở `data.pill_bag`: mỗi phẩm có `stored` và `cap` riêng; `pill_stacks` của record chỉ có
`ha:4 × 6`.

Flow schema 75 từng đọc dòng `Đan trong túi (phẩm)` trong hộp viên đan. Trang hiện tại không còn
dòng ấy, và cú mở `.ld-cell--pill` chung chung còn có thể lấy ô của phẩm đứng đầu thay vì phẩm
đang cấu hình. Schema 80 thay cả hai giả định:

- quét đúng hàng Hạ/Trung/Thượng/Cực trong `#ldBagPillStats .ld-bag-usage--stored`;
- so tử số bằng số thật, không rải danh sách chuỗi và không còn trần giả 30;
- cộng mọi mức sao của **cùng phẩm**, không cộng phẩm khác;
- chỉ đánh dấu và mở cell có `data-tier` khớp cấu hình;
- áp cùng logic cho hai flow VIP và Thường, nhưng vẫn giữ hai bộ cấu hình độc lập.

Các cửa an toàn đi cùng thay đổi nguồn đếm. Mọi lượt Thu Đan được gắn marker riêng để lượt chờ
không bám nhầm một viên cũ; túi được đếm lại sát trước Craft; nhánh phân giải phải đi trọn tới
bảng hoàn dược. Nếu bảng báo còn dư sau các lượt xử lý, hoặc báo có đan mà không có cell đúng
phẩm, flow hỏng an toàn và chưa khai lô mới.

Record cũng có một bẫy khác: Cực Phẩm đang khóa trong khi Hạ Phẩm vẫn active. Trước đây click
chọn Cực là bước tùy chọn, nên nó có thể trượt rồi Craft tiếp Hạ. Nay Craft chỉ được phép chạy
sau khi chính phẩm cấu hình mang `is-active`, không `is-locked` và không bị `aria-disabled`.
Phần mô tả chi phí trên form cũng sửa theo phản hồi recipe thật: Hạ/Trung/Thượng/Cực lần lượt
tốn **20/35/55/80 Tiên Ngọc**, không còn nói mọi mẻ đều 20.

`verify:luyen-dan-stars` dựng nguyên bốn hàng/cell của record trong Chromium: 45 phép thử xanh,
gồm ca Thường chọn Trung nhưng Hạ đang có 6, ca VIP chọn Thượng giữa nhiều phẩm, tên hàng đổi
hoa-thường/bỏ dấu, thiếu row/cell, backlog vượt hạn mức, phẩm bị khóa và ba race Thu Đan.

---

## 1.3.64 — Phòng Chat: ba nút đáy trở lại hình tròn

Tỉ lệ desktop `5488:3177` của 1.3.63 thấp hơn ảnh gốc đúng 25%, nên ba nút vốn được vẽ sẵn
trong bitmap — kẹp tệp, cảm xúc và gửi — bị bè thành ellipse **4:3**. Hotspot trong suốt phủ
lên chúng cũng méo theo; vì thế cả nút nhìn thấy, quầng hover và viền focus đều rộng ngang.

Bản sửa không vẽ lại nét vàng hay icon. Mỗi hotspot desktop lấy một crop từ chính
`/chat-frame.webp`, dựng ảnh nguồn ở `75% × 100%` hộp khung để trở về đúng tỉ lệ 1372:1059,
rồi đặt crop trùng tâm nút. Phần nền sát nút trong cùng crop che kín ellipse cũ; artwork ở giữa
trở lại tròn mà vẫn là đúng pixel gốc.

Vùng bấm co riêng trục X còn 75%; pseudo chứa crop bù ngược `4/3`, nên artwork vẫn phủ hết
vùng cũ trong khi hit target, hover và focus là hình tròn thật. Quy tắc chỉ chạy từ 768px và
không đụng `.chat-full`, do đó mobile thường lẫn mobile toàn màn hình đứng nguyên.

`verify:chat-window` có thêm phép đo ba `getBoundingClientRect`: cả ba phải lệch rộng/cao không
quá 1px và pseudo phải thực sự dùng ảnh khung gốc. Nó chặn cả hai kiểu tái phát: nút lại thành
ellipse, hoặc lớp bù còn hình học nhưng mất artwork.

---

## 1.3.63 — Phòng Chat: giữ ngang, hạ chiều cao 25%

Sau lượt nới ngang, tông chủ yêu cầu khung chat thấp xuống 25% nhưng **giữ nguyên bề rộng vừa
chỉnh**. Hai chiều vì thế thôi đi cùng một tỉ lệ: desktop đổi từ `1372:1059` sang
`5488:3177`, bởi:

```text
cao mới = rộng × 3177 / 5488
         = rộng × 1059 / 1372 × 0,75
```

Ở khung nhìn 1900×930, bề ngang đứng nguyên **1214,589px** còn chiều cao đi từ **937,5 →
703,125px**, đúng 75% cỡ vừa phát hành. Công thức bề rộng và trần hữu dụng 1500px của 1.3.62
không đổi một chữ.

Chỉ desktop nhận tỉ lệ mới (`min-width: 768px`). Khung thường trên điện thoại vẫn 1372:1059:
nếu nén cả nơi ấy thì một màn 390px sẽ từ 358×276 còn 358×207px, ô nhập và vùng bấm quá thấp;
chế độ trải kín vẫn `height: 100dvh` + `aspect-ratio: auto` như cũ.

Khung là một tấm ảnh duy nhất nên giảm riêng một chiều tất yếu nén hoa văn và ba nút tròn theo
trục dọc. Ảnh và lớp tương tác cùng phủ một hộp, cùng nhận đúng phép nén, nên mọi toạ độ phần
trăm vẫn bám đúng hình; đây là phép nén có chủ ý, không dùng `transform` để tránh chiều cao bố
cục và vùng cuộn đứng lại ở cỡ cũ.

---

## 1.3.62 — Phòng Chat: khung rộng thêm đúng 25%

Tông chủ yêu cầu tăng riêng bề ngang khung chat thêm 25%. Có **hai** cái trần phải đi cùng
nhau; đổi một cái thì con số trong mã đổi mà khung trên màn hình có thể đứng nguyên:

1. `<main>` từng rộng tối đa 78rem, nhưng 48px trong đó là đệm hai bên — phần khung dùng thật
   chỉ có 1200px. Mốc mới vì thế là **1500px** đúng 1,25 lần, cộng lại đệm thành
   `max-w-[96.75rem]`; nhân thẳng 78 × 1,25 sẽ cho phần dùng thật 1512px và thành 26%.
2. Ở phần lớn desktop, nhánh theo chiều cao khung nhìn của `.chat-frame` mới là nhánh thắng.
   Nhánh ấy cũng nhân `1.25`; nếu không, nới `<main>` không làm khung rộng thêm một pixel nào.

`min(100%, …)` vẫn là van ngang: màn hẹp và điện thoại chỉ rộng đúng phần chứa, không sinh
thanh cuộn ngang; chế độ trải kín điện thoại vẫn `width: 100%` như cũ. Tấm khung giữ nguyên tỉ
lệ 1372:1059 để ảnh và mọi vùng bấm còn khớp, nên chiều cao desktop cũng đi theo mức tăng và
màn hình thấp có thể cuộn cả trang — đổi lại không kéo méo hoa văn theo riêng một trục.

Phép đo ở khung nhìn 1900×930: **971,671 → 1214,589px**, đúng hệ số **1,25**. Trần cuối cũng
đúng **1200 → 1500px**; production build sinh đủ cả utility 96,75rem lẫn công thức mới.

---

## 1.3.60 — Phòng Chat: khung nới theo màn hình, chữ và chân dung thu một bậc

Đạo hữu đưa hai ảnh cạnh nhau — sảnh của ta và một sảnh chat mẫu — rồi bảo「chỉnh kích thước
khung cũng như content bên trong cho giống」. Đo trên hai ảnh ấy ở cùng khung nhìn 1900×930:

|                | sảnh của ta | sảnh mẫu |
| -------------- | ----------- | -------- |
| bề ngang khung | 912px       | 1113px   |
| chân dung      | 62px        | 36px     |
| chữ bong bóng  | 16px        | 13px     |

Tức sảnh của ta vừa NHỎ hơn ở bề ngang vừa TO hơn ở mọi thứ bên trong — nhìn như đang phóng to.

### Vì sao khung đứng yên ở 912px

`.chat-frame` từ lâu đã có một phép kẹp theo chiều cao khung nhìn, đúng thứ cần cho một tấm
khung khoá tỉ lệ 1372:1059. Nhưng `<main>` của trang lại đeo thêm `max-w-[60rem]`, và trong
`min(100%, …)` thì **trần bề ngang ấy luôn thắng** trên desktop. Hai hệ quả, cả hai đều lặng lẽ:

- màn 1080p còn chỗ cho 971px mà khung vẫn 912px;
- màn 1440p, khung nhìn cao 1300px, khung **vẫn** 912px — càng màn to càng phí;
- và hệ số `1.15` thêm ngày 10/08/2026 theo yêu cầu「nới khung thêm 15%」**chưa từng có hiệu
  lực một ngày nào** trên desktop, vì nó nằm ở vế thua.

Nay trần lên `78rem` để vế chiều cao thật sự cầm quyền, và `1.15` gỡ đi: giữ nó cùng với trần
mới là khung cao 851px trong khung nhìn 930px — **trang** mọc thanh cuộn dọc trong khi vùng
tin đã có thanh cuộn của riêng nó, đúng thứ một trang chat không được phép có.

Con số trừ đi là chiều cao vỏ trang, **đo trên ảnh chụp thật** chứ không ước: thanh đầu trang
74px + dòng ký tên 65px + `pb-6` của `<main>` 24px = 163px. Lấy 180 để chừa chỗ cho lượt cụm
menu xuống dòng ở màn hẹp hơn.

### Thu ruột: một hệ số cho tất cả, không thu lẻ

Chân dung 62 → 50px (hệ số 0,806) kéo theo bài vị 60 → 48px và tên 1,05 → 0,88rem — ba con số
mà chú thích cũ đã dặn là **không được đổi lẻ**. Hai tỉ lệ mà lượt 21/08/2026 vừa chỉnh trúng
bản thiết kế vẫn được giữ nguyên sau lượt thu:

- bề ngang biển / chân dung: 2,26 → **2,25** (thiết kế 2,28)
- chiều cao dùng thật / chân dung: 0,61 → **0,60** (thiết kế 0,60)

Hai lề âm của bài vị (`margin-block`, `+ .chat-tagframe`) cũng phải co cùng hệ số: chúng ôm lấy
quầng sáng nằm TRONG chính tấm ảnh, mà quầng ấy co theo `height`. Giữ nguyên `-23px` ở chiều
cao 48px là hai cái biển bắt đầu ăn vào nhau.

Chữ bong bóng 1rem → 0,875rem, **không** xuống 13px như sảnh mẫu: cả sảnh mặc chữ chân, vốn có
nét thanh nét đậm nên mảnh hơn chữ không chân ở cùng cỡ. 14px là đáy của chữ chân trên màn 1×.

### Mốc giờ: chỗ duy nhất không co theo hệ số (1.3.61)

Soi lại chính bản vừa phát hành thì mốc giờ ở `0.62rem` (9,9px) là chữ nhỏ nhất sảnh, và màu
của nó là một `rgba(143,137,179,.9)` gõ tay — gần như `--color-mist` bị 10% alpha kéo tối đi.
Tính ra trên nền bong bóng (#22254A sau khi trộn `rgba(41,42,78,.55)` lên ruột khung) thì nó
chỉ được **3,9:1**, dưới ngưỡng AA 4,5:1 — một lỗi CÓ SẴN, nhưng lượt thu vừa làm chữ nhỏ đi
nên nó mới thật sự cắn. Nay `0.65rem` và dùng thẳng `--color-mist`: **5,25:1**, và sảnh bớt đi
một màu đứng ngoài bảng màu.

### Cái bẫy ở điện thoại

`zoom: 0.72` của bản mobile được đo trên **cỡ chữ 16px** (16 × 0,72 = 11,5px, sàn đọc được).
Hạ cỡ nền xuống 14px mà để nguyên `0.72` là chữ trên điện thoại rơi xuống **10,1px** — dưới hẳn
cái sàn ấy, và không một dòng CSS nào kêu lên. Nên `--chat-zoom` lên `0.82`: 14 × 0,82 = 11,5px,
đúng con số cũ. Lượt thu này vì thế **chỉ đụng tới desktop**, đúng như bản tin nói với người dùng.

---

## 1.3.56 — Hoang Vực: phiên đánh hết hạn thì ĐÁNH LẠI, không bỏ lượt (schema 78)

Bản vá 28/08 lo được ca「đòn ĐÃ ăn mà trang đứng hình」. Ảnh của tông chủ 30/08 là ca KHÁC hẳn:
toast nói「Phiên tấn công đã hết hạn do bạn không hoạt động quá 15 phút」— server TỪ CHỐI cú đánh,
lượt vẫn nguyên, và sau lượt tải lại nút KHIÊU CHIẾN vẫn còn. Nhân chứng bắt buộc hết 30s rồi hỏng
cả nhiệm vụ, trong khi thứ đúng ra phải làm là **đánh lại** — trang vừa tải xong đã có phiên mới.

**Đo trước khi vá, 48 giờ toàn đội:** toast phiên hết hạn **2** lần, chết ở nhân chứng **2** lần —
tương quan 1:1; Hoang Vực **63 thuận / 2 lỗi**. Và **không mất lượt nào**: cả hai lần vòng sau đều
nhặt lại được (29/08 `01:38` chết → `02:00` chạy tiếp; `15:37` chết → `16:38`「đã hết 5 lượt hôm
nay」). Nên bản vá này chữa **tiếng ồn và một vòng chờ**, không phải chữa mất mát — nói rõ để lượt
sau không ai đọc nhầm mức nghiêm trọng.

Cụm đánh nay nằm trong một `repeat`, `until` = *nút KHIÊU CHIẾN đã ẩn*, trần **2 vòng / 400s**.

**Vì sao an toàn:** `until` được kiểm **TRƯỚC** mỗi vòng, trên trang **vừa tải lại**. Đòn đã ăn thì
nút đã biến mất và vòng hai không bao giờ chạy. `until` chính là phép phân định「đòn có vào không」
mà cụm tải-lại của 28/08 dựng ra — nay dùng để **quyết định** thay vì chỉ để phán xử.

Hai `repeat` là **anh em cùng tầng** (cụm đổi ngũ hành đứng ngoài): `MAX_REPEAT_DEPTH` của engine
là 2, lồng vào là dùng sạch biên độ ấy.

### Cái bẫy suýt biến bản vá thành thảm hoạ

Định kết cụm bằng `stopIf` cho「êm」. Nhưng `stopIf` cho ra `alreadyDone` kèm `dailyCapReached`, mà
`dailyQuota.mjs:193` đọc cờ ấy thành「Hoang Vực xong HÔM NAY」. Đòn không vào thì không có đồng hồ
nên nó rơi đúng nhánh ấy — **mất sạch lượt boss còn lại của ngày**, tệ hơn hẳn dòng đỏ đang chữa.
Bỏ hẳn hướng đó; trượt cả hai vòng thì để nhân chứng hỏng như cũ, vì `failed` được vòng sau chạy lại.

### Lưới phải học cách đi trong cây bước

Từ schema 78 cụm đánh nằm trong thân vòng lặp, nên mọi phép `.find`/`.filter` trên mảng bước **cấp
cao** đều hỏi một cái cây đã cụt cành. Thêm `flatSteps` / `eachStep` / `dropSteps` và chuyển bảy chỗ
sang dùng chúng — hỏi theo **ý nghĩa**, đúng nguyên tắc chính khối ấy tự đặt ra từ schema 76.

Nguy hiểm nhất không phải sáu chốt cấu trúc mà là **hai phép đối chứng**: chúng dựng「flow CŨ」bằng
cách lọc bớt bước rồi đòi nó phải hỏng. Lọc không tới nơi thì flow cũ vẫn đủ tốt và báo **xong** —
phép đối chứng thôi có răng đúng lúc cần răng nhất.

Và `noBuffer` còn phải **gỡ vòng lặp ra** (`unwrapRepeat`) trước khi lọc: giữ vòng lặp lại thì
`until` kiểm trước vòng đầu, thấy nút đã ẩn vì cooldown nên bỏ qua cả cụm đánh — flow「cũ」đi qua
êm ru. Nhận diện theo `until` chứ không gỡ mọi `repeat`: cụm đổi ngũ hành cũng là một `repeat` và
nó vốn có từ đời trước.

> **Một lỗi tôi tự gây ra, thuộc loại âm thầm nhất.** `filter` nhận vị từ「GIỮ」, `dropSteps` nhận vị
> từ「BỎ」— đổi tên hàm mà để nguyên lambda có dấu `!`, thành ra nó giữ đúng mấy bước đáng bỏ và bỏ
> sạch phần còn lại. Cả hai chỗ dính đều là flow đối chứng, mà một flow đối chứng bị băm nát thì vẫn
> `failed`, tức **vẫn có vẻ đúng**: chốt `noReload` đã XANH với một flow chỉ còn vài bước rời rạc.
> Chỉ vì truy tới tận `refused=0` mới lộ ra.

Chỉ hai quest đổi (`hoang-vuc`, `hoang-vuc-thuong`), bước 29 → 21. `smoke` 494/0.

---

## 1.3.55 — Hoạt động gọi mục cài đặt bằng tên người đọc, không bằng khoá của lập trình viên

Tông chủ chỉ vào mấy dòng vàng: `Option 'kickIdle' của「Mê Cung」nhận giá trị tự nhập: '20'.`
`kickIdle`, `minBonus`, `chatLobby` là KHOÁ NỘI BỘ — chỉ có nghĩa với người viết mã. Người dùng
đọc xong không biết mình vừa đặt cái gì.

**Nhãn người đọc đã nằm sẵn trong dữ liệu.** Mỗi option trong `profile.json` mang `label`, và mỗi
lựa chọn cũng vậy — chính những chữ giao diện Ngọc Giản đang hiện. Không phải dựng bảng ánh xạ
nào cả; chỉ là chưa ai dùng tới.

```
trước:  Option 'kickIdle' của「Mê Cung」nhận giá trị tự nhập: '20'.
sau:   「Mê Cung」· Trục xuất nếu không sẵn sàng sau (giây): dùng giá trị đạo hữu tự đặt '20'.

trước:  Giá trị '250000' không có trong option 'kickHp' của「Mê Cung」— giữ mặc định '0'.
sau:   「Mê Cung」· Ngưỡng HP để trục xuất: không dùng được giá trị '250000',
        giữ nguyên mức "Không trục xuất".
```

Câu thứ hai còn sửa thêm một chỗ câm: nó từng in `giữ mặc định '0'` — con số thô ấy chẳng nói gì.
Nay in NHÃN của lựa chọn đang giữ.

Tên nhiệm vụ vẫn nằm trong mọi câu, có chủ ý: phép chống trùng ở `profileForConfig` dedupe theo
NGUYÊN VĂN, và cặp flow VIP/thường dùng chung tên — bỏ tên ra là hai nhiệm vụ khác nhau bị gộp
làm một.

### Một lỗi mà lớp jargon cũ đang che

Viết lại xong thì dòng này lộ ra, và nó ăn **mọi người dùng mặc định**:

```
「Khoáng Mạch」· Tên mỏ: dùng giá trị đạo hữu tự đặt ''.
```

`mineName` mặc định RỖNG từ 1.3.26. Rỗng không nằm trong danh sách lựa chọn nên `allowFreeform`
nhận nó rồi kể lại — nghĩa là ai chỉ bật Khoáng Mạch mà không gõ gì cũng ăn một dòng vàng nói rằng
họ "tự đặt" một giá trị rỗng. Sai cả nghĩa lẫn màu.

Rỗng ở đây có nghĩa riêng của nó — tên mỏ rỗng = *đào tiếp mỏ đang ở* — và cái nghĩa ấy là MẶC
ĐỊNH, tức không phải tin. Nay giá trị rỗng vẫn được NHẬN (engine vẫn hiểu đúng, `allowCustom` vẫn
bật) nhưng thôi kể.

Đo lại: người dùng mặc định từ **1 dòng vàng vô nghĩa → 0 dòng**. Và kiểm cả chiều ngược để chắc
không nuốt mất tin thật: tên mỏ `"Thông Thiên Kiếm Phái"` CÓ trong danh sách nên im lặng là đúng,
còn `"Mỏ Không Có Thật"` thì vẫn được kể.

### Điều KHÔNG làm, và vì sao

Cả ba loại tin ở lớp dịch đang bị `runCycle` ép chung một mức (`say(note, "warn")`), nên một lời
XÁC NHẬN mặc áo cảnh báo giống hệt một lời TỪ CHỐI. Tách mức là việc đáng làm — nhưng nó buộc đổi
`translationNotes` từ chuỗi thành object, mà `smokeQuestEngine` đang canh
`new Set(notes).size === notes.length`. Với object thì phép ấy **xanh vĩnh viễn** (mỗi object là
một tham chiếu khác nhau), tức là làm hỏng một cái lưới trong im lặng để đổi lấy một cải tiến
không ai yêu cầu. Dừng lại và hỏi.

> **Bằng chứng, và giới hạn của nó.** `smokeQuestEngine.mjs` đang bị một phiên khác mổ dở (125
> thêm / 294 xoá, ghim schema 72 trong khi `profile.json` đã ở 77 và SẠCH), nên không thể có một
> lượt smoke xanh trọn lúc này — 6 ca đỏ đều thuộc `hoang-vuc` và schema, không ca nào chạm tới
> dòng log. Bản vá này được nghiệm bằng cách CHẠY THẲNG `profileForConfig` trên bốn kịch bản
> (mặc định / có gõ / giá trị có trong danh sách / giá trị tự đặt thật) và đọc chuỗi thật in ra,
> chứ không dựa vào smoke. Cũng vì smoke đang có chủ, chốt hồi quy cho luật「rỗng thì thôi kể」
> CHƯA được gài — nợ lại, nói thẳng.

---

## 1.3.54 — Mê Cung: hai chỗ trang mới mọc thêm mà hồ sơ chưa biết (schema 77)

Bản ghi `me-cung-20260829-100237` — 222 sự kiện, 40 mốc lật của `probes.json`, 23 lượt HTTP
và một video 11 phút. Cả 25 điều kiện của hồ sơ vẫn khớp trang thật, nên đây không phải một
lượt chữa cháy; hai chỗ dưới đây là những thứ trang có mà hồ sơ chưa nhìn thấy.

**Bế Quan Trợ Chiến — một trạng thái giết cả nhiệm vụ.** Khối `#mc-tro-chien-lobby` nói thẳng:
*"Bế quan để vào Trợ Chiến (ATK ≥ 7000). Không thể Lập Đội / Vào Phòng. Phải bế quan tối thiểu
10 phút mới được Ngưng."* Một tài khoản đang đỗ ở đó thì lượt ghé bấm "Lập Đội" vào hư không,
form độ khó không bao giờ mở, và bước chờ `#cr-mode-block` — bước **không** optional — giết cả
nhiệm vụ bằng một timeout 10 giây chẳng nói được vì sao. Nay có cổng `stopIf`: dừng êm, đúng lý
do, một giờ sau ghé lại. **Không** tự bấm "Ngưng Trợ Chiến": bế quan là quyết định của đạo hữu,
và trong 10 phút đầu chính trang cũng từ chối cho ngưng.

Cổng ấy **đo hai nút chứ không hỏi một selector**, và đó là chỗ đáng kể lại: bản đầu viết
`stopIf` thẳng vào `#btn-tro-chien-ngung` visible — trang giấu nút bằng thuộc tính `hidden`, mà
bản ghi **không lưu stylesheet ngoài**, nên "hidden thì chắc chắn không nhìn thấy" là một giả
định không kiểm chứng được từ chứng cứ đang có. Một luật CSS ngoài đặt `display` cho nút ấy sẽ
biến cổng thành dương tính giả, và dương tính giả ở đây nghĩa là Mê Cung **thôi chạy vĩnh viễn**
mà không ai được báo. Nay một script đòi cả hai chiều — nút Ngưng hiện VÀ nút Vào ẩn — rồi mới
cắm cờ `jvz-mc-beq`; `stopIf` chỉ đọc cờ. Lưới có ca "cả hai nút cùng hiện" và nó phải nghiêng
về phía CHẠY TIẾP.

**Hộp "🏆 CHINH PHỤC MÊ CUNG!" che phòng.** `#modal-b5-reward` là một `.modal-overlay` phủ kín
màn hình sau mỗi lượt thắng; probe cùng bản ghi đọc `#btn-start` ở `op=0.6` trong lúc nó còn
trên màn. Lần này site tự tắt sau ~9 giây nên chưa ai thấy đau, nhưng không dòng nào trong hồ sơ
bắt trang phải làm thế. Nay: chờ nó tự tắt, còn thì đóng hộ bằng chính class `.hidden` của trang.

**KHÔNG bấm "Quay Về Sảnh"** dù nút ấy nằm ngay đó: `onclick` của nó là `window.location.reload()`,
và một cú nạp lại quét sạch hai thứ vòng lặp đang dựa vào — class `jvz-cap-full` trên `<body>`
(chính là `until` của vòng ngoài, vừa được cắm ở bước liền trước) và `window.__jvz.battle` (cờ
"đã đánh" mà phép đếm không-đủ-đội đọc). Đổi một tấm phủ lấy một vòng lặp không biết mình đã đầy
trần là một cuộc đổi chác tồi. Vì thế cụm đóng hộp đứng **sau** bước đọc rương, và lưới chốt
đúng thứ tự ấy.

**Luật độ khó viết vào chỗ người ta chọn.** Hộp "Lập Đội Mới" ghi: *"Mỗi ải & rương ải 5 chỉ nhận
thưởng một lần trong ngày. Đi Thường trước rồi mới đi Khó / Ác Mộng = không còn phần thưởng độ khó
thêm."* Tức thứ tự trong NGÀY quyết định phần thưởng, mà ô chọn thì trông như một công tắc đổi lúc
nào cũng được. Nhãn ba lựa chọn nay mang luôn hệ quả của từng lựa chọn.

Đo được từ cùng bản ghi, để lần sau khỏi đoán: một lượt 5 ải của chủ phòng VIP mất **103 giây**
(`vip_rounds: 2` — x2 là của CHỦ PHÒNG, huy hiệu `#vip-round-badge` ghi "Tốc độ tấn công VIP chủ
phòng"); rương ải 5 trả `huyen_tinh_daily_total: 104 / cap: 645` (thứ Bảy +50%), tức ~6 lượt mới
đầy trần; và phòng mất **7 phút 34** mới đủ 5 người thật.

---
## 1.3.51 — Hoang Vực: trang ăn đòn rồi đứng hình (schema 76)

Tông chủ đưa một dòng nhật ký và một bản ghi:

```
00:12:01  Hoang Vực: Hết 120s chờ: #battle-button hidden
```

> "ở quest hoang vực thì button đánh boss đang bị lỗi ko tìm thấy như hình, cho nên cần update
> cho flow quest hoang vực nhé (tài khoản thường + vip)"

và ghi ngay trong lúc quay: *"tạm thời page đang bị bug đánh boss ở đoạn này, tạm patch như thế"*
— "như thế" là cú bấm **Tải lại ngay** ngài vừa làm.

### Không phải selector sai. Trang ăn đòn rồi câm

Bản ghi `hoang-vuc-20260828-001635` bắt trọn. Cú POST đánh boss trả về:

```json
{"success":false,"data":{"error":"Phiên tấn công đã hết hạn do bạn không hoạt động quá 15 phút.
 Vui lòng tải lại trang để tiếp tục.","error_code":"token_expired"}}
```

Trang dựng một toast cảnh báo rồi **đứng yên**: màn đánh vẫn mở, không hoạt ảnh, không
`#damage-summary-container`, không đồng hồ, và `#battle-button` **vẫn hiện**. `probes.json` của
chính bản ghi đo đúng thế ở cả hai lượt lấy mẫu sau cú bấm. Nhân chứng cũ —「chờ nút KHIÊU CHIẾN
biến mất」— vì vậy không bao giờ đúng, và lượt chạy đốt trọn 120 giây rồi báo hỏng.

**Nhưng đòn đã ăn.** Đo trên chính HTML server dựng, không phải trên thứ JS vẽ ra:

| | trước cú bấm (`dom/01,02,03`) | sau lượt tải lại (`dom/04`) |
|---|---|---|
| `.remaining-attacks` | Lượt đánh còn lại: **5** | Lượt đánh còn lại: **4** |
| `#countdown-timer` | `display:none`, rỗng | "Chờ 7 phút 25 giây…" |
| `#battle-button` | hiện | `display:none` |

Server đã trừ lượt và đã mở cooldown; chỉ tầng giao diện là kẹt. (Máu boss tụt thì **không**
phải bằng chứng — websocket `update_hp` chạy liên tục vì cả server cùng đánh một con boss. Hai
con số trong bảng mới là của riêng tài khoản này.)

Nên bản vá không phải chờ lâu hơn, mà là **thôi tin cái trang đang kẹt**: tải lại rồi hỏi lại.
Đúng cách tông chủ tự làm, chỉ khác ở chỗ đi bằng `Navigate` thay vì bấm cái link trong toast —
toast tự tắt sau ~5 giây, mà một bước phụ thuộc vào thứ đang đếm ngược là một bước sẽ có ngày
trượt.

### Cụm mới, đặt giữa cú bấm và nhân chứng

1. `waitMilliseconds 2500` — cho trang kịp kêu. Bản ghi: bấm 17:16:57.563, toast có mặt ở lượt
   lấy mẫu 17:16:58.521 — dưới một giây.
2. Cửa sổ chờ **120s** của đường thường, nay `optional`, và **bỏ qua hẳn** khi
   `ul.notifications` đã mang chữ「phiên tấn công đã hết hạn」. Chờ 120 giây một thứ vừa được
   tuyên bố là sẽ không xảy ra là 120 giây vứt đi, nhân 5 lượt đánh mỗi ngày mỗi tài khoản.
3. Một dòng kể chuyện, nói **trước** lượt tải lại — vì tải lại là xoá sạch hiện trường.
4. `Navigate /hoang-vuc` khi `#battle-button` vẫn hiện. **Không đánh thêm cú nào.**
5. Đệm chờ XHR trạng thái 12s, y như ở đầu script: vỏ trang mới tải lại luôn vẽ sẵn nút KHIÊU
   CHIẾN và một đồng hồ rỗng `display:none` (bản ghi: 17:17:01 nút còn hiện, 17:17:02.7 mới hết).
6. Nhân chứng bắt buộc, `hidden #battle-button`, nay **30s** thay vì 120s.

Con số 30 là một cú **rút ngắn có lý do**, không phải bước lùi khỏi hai lần đã đo thấy 45s là
thiếu. Ngân sách dài dời **lên** bước (2), nơi nó vẫn giữ trọn 120s. Tới bước (6) thì một trong
hai chuyện đã xảy ra rồi: cửa sổ ấy được thoả, hoặc trang vừa tải lại và đệm XHR vừa chạy. Không
còn gì đang chạy hoạt ảnh, nên hai phút nữa chỉ mua được hai phút đứng nhìn một cái trang đã nói
xong.

**Và nó tự kiểm chứng.** Lượt tải lại chỉ đọc, không đánh. Đòn có ăn thì đồng hồ chạy và nút biến
mất — nhân chứng nhận ra. Đòn **không** ăn thì nút vẫn còn sau lượt tải lại, và lượt chạy vẫn hỏng
to như trước. Không ngả nào biến một trận chưa đánh thành một dòng "xong" — đó là cả giá trị của
bản vá 0.29.0, và nó còn nguyên.

### Fixture đang nói dối, đã sửa

Trang boss trong `smokeQuestEngine.mjs` không hề có `<ul class="notifications">`, trong khi trang
thật ship sẵn nó **rỗng** ở cả bốn bản chụp DOM. Thiếu phần tử ấy thì `textNotMatches` trả FALSE
(selector không khớp gì), tức fixture khai rằng trang **đang** kêu phiên hết hạn — và cửa sổ chờ
ở bước (2) bị bỏ qua ở mọi lượt chạy thử. Các phép kiểm vẫn xanh, nhưng xanh nhờ may: fixture cũ
giấu nút sau 200ms, lọt thỏm trong cái chờ 2500ms ở bước (1).

Đây đúng bằng cái lỗi `#ldModal` của trang Luyện Đan hồi 12/08 — một fixture bịa ra phần tử trang
thật không có, và một tính năng chết lặng suốt nhiều tuần trong khi bộ chạy thử xanh mướt. Nên
fixture nay ship khay toast rỗng, và có thêm chế độ `stale` dựng lại đúng cảnh đã ghi hình: server
trừ lượt + mở cooldown, trang chỉ hiện toast rồi đứng im.

Ba phép kiểm tĩnh cũng đổi theo, vì nhân chứng KHÔNG còn đứng ngay sau cú bấm nữa: hỏi theo **ý
nghĩa** ("có một nhân chứng bắt buộc ở đâu đó sau cú bấm", "ngân sách 120s vẫn còn ở bước optional
đứng trước", "giữa hai thứ ấy có lượt tải lại") thay vì ghim số thứ tự bước.

Ca sống mới, kèm **đối chứng** giữ vĩnh viễn: bỏ cụm tải lại đi thì chính cái bẫy ấy phải quay lại
cắn — fixture nào để flow không-tải-lại đi qua êm là fixture đang nói dối về sự cố này.

### Một chỗ chưa trả lời được

`securityToken` nằm trong `hh3dData` của HTML, và **hai lượt tải trang trong bản ghi mang cùng một
token**, đúc lúc 16:15:12 UTC — tức 61 phút trước cú đánh. Nó là token của PHIÊN ĐĂNG NHẬP, không
phải của lượt tải trang, nên một cú tải lại không đúc token mới. Vì sao server vẫn nhận đòn thì
bản ghi không nói, và cũng không cần: flow này không đoán lý do, nó chỉ hỏi lại `.remaining-attacks`
và `#countdown-timer` — hai thứ server dựng sẵn trong HTML.

Đáng ngờ, chép lại để ngày sau còn lần: cooldown hạng thường là **900 giây = đúng 15 phút**, bằng
khít cái ngưỡng「không hoạt động quá 15 phút」trong lời từ chối. Nếu quả thật vậy thì tài khoản
thường sẽ gặp cảnh này gần như mỗi lượt ghé — và đó chính là lý do cụm vá này phải rẻ, chứ không
phải một đường hiếm gặp.

---

## 1.3.50 — Luyện Đan Đường: hạn mức giữ đan (schema 75)

Yêu cầu của tông chủ, nguyên văn:

> "chỗ config quest luyện đan đường bổ sung input nếu user chọn giữ sao bất kỳ loại nào thì cũng
> sẽ cho user tùy chọn nhập thêm số lượng đan loại đó cần giữ lại"

và khi được hỏi đếm theo cái gì:

> "chọn ý 2, nhưng phải có checkbox có đk enable input đó ko nhé"
> "thêm checkbox chọn 1 trong 2 ý trên, riêng ý 2 bổ sung nếu đã đủ chỉ tiêu … và dừng luôn
> luyện đan (nhớ check mỗi lần khai đàn mới đã đủ chỉ tiêu chưa tránh luyện thừa đan)"

### Đếm bằng con số nào — và vì sao không phải con số kia

Hộp thông tin viên đan mang HAI con số đếm được (markup chép nguyên văn từ `dom/12-click.html`
của bản ghi `luyen-dan-duong-20260812-195342`, nay nằm trong `verifyLuyenDanStars.mts`):

```
Dược khí             4 sao
Số lượng ô này       1
Đan trong túi (phẩm) 1/10 viên
```

Hạn mức đọc dòng **thứ ba**. Dòng「Số lượng ô này」chỉ nói về đúng cái ô đang mở, nên muốn cộng
đủ mọi bậc sao thì phải mở lần lượt từng ô — một vòng lặp mà flow này không có và không đáng
dựng cho một hạn mức. Dòng「Đan trong túi (phẩm)」là con số DUY NHẤT một lần mở hộp trả lời
trọn vẹn, và nó cũng chính là thứ tông chủ chọn khi được hỏi.

### Hai chế độ, hai option, không chế độ nào biết chế độ kia

`capOver` và `capFull` là hai option riêng chứ không phải một option kèm cờ chế độ, vì chúng mở
hai nhánh khác nhau — mà `when` của một bước chỉ nhận ĐÚNG MỘT điều kiện. Mỗi lượt dịch thắp
đúng một cái; cái còn lại giữ nguyên `«không hạn mức»`, một chuỗi không lời văn nào của trang
chứa nổi (cùng mẹo ngoặc nhọn với `«luôn phân giải»`), nên nhánh của nó câm hẳn.

- **Phân giải viên dư** — danh sách đếm từ `cap + 1`, tức chỉ đụng viên VƯỢT hạn mức. Nhánh đi
  trọn cụm xác nhận của riêng nó (Phân Giải → chờ hộp → OK), nên xong cú ấy hộp đan đã đóng và
  nhánh sao bên dưới không còn gì để giữ.
- **Thôi khai lô mới** — danh sách đếm từ chính `cap`, và kết bằng `stopIf`. Đặt TRƯỚC cụm khai
  lô nên「đủ chỉ tiêu」biết trước khi tốn 20 Tiên Ngọc, đúng câu dặn "tránh luyện thừa đan".
  `luyen-dan-duong` không nằm trong `DAILY_QUOTA_QUEST_IDS` nên lượt dừng KHÔNG vào sổ ngày —
  mỗi lượt ghé sau vẫn thu mẻ đang chín rồi đếm lại, và đan trong túi vơi đi là lò tự chạy lại.

### Ba chỗ đã cân nhắc kỹ, chép lại để khỏi bị "dọn dẹp" mất

**1. Cụm hạn mức nói TRƯỚC nhánh giữ sao.** Nhánh giữ giữ đan bằng cách ĐÓNG hộp, và cú đóng ấy
mang luôn nút Phân Giải đi. Nên thứ gì muốn lật lại chữ「giữ」đều phải nói trước nó, lúc hộp còn
mở và chữ còn sống. Không nhánh nào phải kiểm lại số sao: viên vượt hạn mức thì phân giải bất kể
mấy sao, và đó cũng đúng là phán quyết nhánh sao sẽ đưa ra cho những bậc nó không giữ.

**2. `stopIf` KHÔNG đóng hộp trước khi dừng.** Nó đọc lại chính đoạn chữ ấy, mà một hộp đã đóng
chỉ còn trả lời được nhờ chữ cũ sót trong DOM (`conditionProbe` lùi về `els[0]` khi không phần
tử nào đang hiện). Dựa vào cái sót ấy nghĩa là ngày trang game dọn ruột hộp lúc đóng, lượt dừng
câm lặng và lò lại khai lô — đúng thứ hạn mức này sinh ra để chặn. Hộp còn mở là vô hại: lượt
ghé sau mở lại trang từ đầu.

**3. Mỗi mảnh so chuỗi kết thúc bằng dấu `/`.** Cửa của engine là `textMatches`, tức SO CHỮ chứ
không so số, nên lớp dịch rải sẵn từng con số hợp lệ (`bagCountAtLeast`, trần 30 — túi đo được
là 10 viên mỗi phẩm). Thiếu dấu `/` thì mảnh「… 1」nuốt luôn「… 11/10」— so chuỗi không có ranh
giới từ — và một túi mười một viên bị đọc thành một viên. `verify:luyen-dan-stars` có hẳn cột
11/12 để đóng đinh chỗ này.

Và trần 30 hụt thì cửa THÔI KHỚP, không phải khớp bừa: im lặng ở đây nghiêng về phía GIỮ đan.
Đó là phía an toàn duy nhất chấp nhận được cho một tính năng mà cái giá của phán đoán sai là
đan của người khác.

### Hai vết đã vá ngay trong lượt này

- **Dòng nhật ký 2,4KB.** `setOption` kể NGUYÊN VĂN mọi giá trị tự nhập, và `runCycle` đẩy các
  dòng ấy ra màn hình người dùng ở mức `warn`. Một danh sách hạn mức máy sinh sẽ biến bảng hoạt
  động thành bãi rác mỗi vòng. Thêm tham số `describe` — đổi LỜI KỂ, không đổi giá trị — nên
  dòng ấy nay đọc là「hạn mức giữ đan 5 viên — dư thì phân giải」.
- **`max={20}` của ô nhập không gác gì cả**, vì `<form>` khai `noValidate` (hai tab dùng
  `hidden`, một ô số invalid trong tab đang ẩn sẽ chặn cả lượt lưu). Con số gõ tay đi thẳng tới
  server action, và để Zod từ chối thì CẢ bản cấu hình không lưu được, chỉ vì một ô. Nên kẹp tại
  biên (`keepCapOf`) thay vì ném.

### Còn lại, nói trước cho rõ

Flow chỉ mở ô đan ĐẦU TIÊN trong túi mỗi lượt ghé — nết cũ, không phải cái mới này sinh ra.
Hệ quả ở chế độ「thôi khai lô」: nếu ô đầu là một viên bậc sao không được giữ, lượt ấy dừng
trước khi kịp phân giải nó, nên viên ấy nằm lại. Vô hại (đã thôi luyện thì túi không đầy thêm),
nhưng nó là lý do chế độ「phân giải viên dư」vẫn là mặc định.

Lưới: `npm run verify:luyen-dan-stars` — nay 33 phép, đo bằng Chromium thật trên markup chép từ
bản ghi, gồm bảng 6 cấu hình × 8 mức túi và cả ca vượt trần.

---

## 1.3.49 — Phúc Lợi Đường (bản thường) nhận cả rương mốc, và thôi bị popup chặn đường (schema 74)

Bản ghi `phuc-loi-duong-20260824-235006`, ba ghi chú của tông chủ theo đúng thứ tự ngài bấm:

> "một lúc nào đó khi đủ điều kiện nhận bonus rương, thì sẽ có popup thông báo như này"
> "bạn bấm nhận bonus các rương nào available dưới đây nhé … rương nào ko available để bấm thì bỏ qua"
> "sau khi nhận bonus rương có thể tiếp tục bấm các rương phúc lợi đường bình thường như flow cũ"

**Đây không chỉ là thêm việc — nó gỡ một cái chốt đang chặn phần việc CŨ.** Popup
`#pl-claim-overlay` là `position:fixed; inset:0; z-index:10050` kèm `backdrop-filter: blur(6px)`:
nó che kín trang. Ngày nào còn rương mốc chưa nhận thì bốn cú bấm `#chest-N` của flow cũ đều bị
chặn; chúng `optional` nên im lặng trượt hết, rồi bước nghiệm thu BẮT BUỘC ở cuối (đồng hồ phải
rời `00:00`) hết giờ và **cả nhiệm vụ báo hỏng**. Tức bug này ăn trọn cả bốn rương ngày, không
riêng phần mốc.

**Hàng mốc là một thứ KHÁC hẳn bốn rương ngày.** Bốn rương ngày đi theo đồng hồ 30 phút, làm mới
mỗi ngày. Hàng mốc nằm ngay dưới, tích điểm theo THÁNG, và chính trang tự dặn trong phần hướng
dẫn:「Điểm tích luỹ sẽ làm mới khi sang tháng mới — nhớ nhận rương mốc (hàng dưới) khi đủ điểm」.
Hai việc, hai đồng hồ, không thay nhau được — đúng chữ "kết hợp" của tông chủ.

Năm bước, selector chép từ `dom/01-load.html`:

1. bấm `#pl-claim-close-btn`「Đến nhận thưởng」khi `#pl-claim-overlay.is-open` — gỡ tấm che trước đã;
2. chờ tấm che rời hẳn;
3. quét hàng mốc, đánh dấu MỘT ô đang chờ, cắm cờ `jvz-pl-bonus`;
4. vòng lặp (trần 6 vòng / 90 giây) `until` cờ hạ: bấm ô đã đánh dấu → chờ nó rụng `active` → quét lại;
5. phán xử: đếm bằng `.received-reward` so với mốc chuẩn lúc quét đầu.

**CHỖ ĐỨNG là quyết định đắt nhất: cụm nằm TRƯỚC cổng `StopIf` đồng hồ.** Hàng mốc chẳng liên
quan gì tới đồng hồ 30 phút. Đặt cụm sau cổng ấy là mọi lượt ghé rơi vào giữa cooldown — tức phần
lớn các lượt — sẽ dừng trước khi kịp nhận, và popup cứ đứng đó sang tháng sau, đúng lúc điểm bị
làm mới. (Cùng một bài học đã trả giá ở Hỷ Sự Đường 1.3.39 và Mê Cung 1.3.40.)

Ba chi tiết mà thiếu là hỏng:

- **"Available" là do CSS của TRANG phán, không phải ta đoán.** Thẻ style của chính trang:
  `.gift-box{pointer-events:none}` · `.gift-box.active{pointer-events:auto}` ·
  `.gift-box.received-reward` = đã nhận. Nên `.active` LÀ định nghĩa của "available" mà tông chủ
  nói tới, và ô chưa đủ điểm tự nó đã không bấm được.
- **DOM chỉ rụng `active` SAU khi AJAX về**, không phải ngay lúc bấm — đo được ở chính bản ghi:
  `dom/03` chụp ngay sau cú bấm vẫn còn `active=1`, mãi `dom/04` mới về `active=0, received=2`.
  Nên cụm đánh dấu MỘT ô mỗi vòng rồi chờ nó rụng; bấm cả loạt là bấm trùng vào một rương đang
  chờ trả lời.
- **Bước quét phải đứng TRƯỚC vòng lặp.** `until` hỏi cờ, mà cờ do bước quét cắm — quét ở đầu
  THÂN vòng thì lần kiểm `until` đầu tiên thấy cờ chưa ai cắm và vòng thoát ngay lập tức.

**CHỈ bản thường**, đúng như tông chủ dặn — và điều đó tự nhiên ở đây: hai bản Phúc Lợi Đường
KHÔNG phải cặp twin sao chép nhau như Mê Cung hay Hỷ Sự Đường. Bản VIP đi đường hoàn toàn khác
(bấm `#nv-phucloi-open-btn` ngay trên trang nhiệm vụ ngày, không ghé `/phuc-loi-duong` bao giờ),
nên nó không có hàng mốc nào để mà nhận. Lưới kiểm đóng đinh luôn điều đó.

**Kiểm chứng.** Lưới riêng mới `npm run verify:welfare-bonus`: 28 phép thử thuận trên
Chromium thật, markup CHÉP NGUYÊN VĂN từ `dom/01-load.html` (còn mốc chờ) và `dom/04-click.html`
(đã sạch) kèm đúng mấy dòng CSS quyết định chuyện bấm được, script đọc TỪ `profile.json` đang
ship. Có đủ ca ngược: hàng báo còn chờ mà không ô nào bấm được thì phải KÊU nhưng KHÔNG cắm cờ
(cắm là vòng quay không tải 90 giây), và bấm mà máy chủ không nhận thì phán xử phải kêu chứ không
nhận vơ. `npm run smoke` **457 thuận, 1 nghịch** — ca đỏ duy nhất là chốt schema, vì bản smoke trong cây làm việc là
việc đang viết dở của một phiên khác và còn ghim 72 (HEAD đã ở 73); commit này chở bản HEAD cộng
đúng dòng nhích chốt lên 74. Nguồn C# build sạch. Lưới ghép hồ sơ: chỉ `phuc-loi-duong-thuong`
đổi so với HEAD, web khớp nguồn ở MỌI quest, thứ tự 27 id nguyên vẹn, bản VIP không suy suyển.

---

## 1.3.48 — Khối đã gấp thôi để lại một hộp viền rỗng

Ảnh chụp production ngay sau 1.3.47 cho thấy mỗi khối gấp lại vẫn để một ô viền trống cao chừng
40px dưới dòng tiêu đề: `p-4` của `<fieldset>` còn nguyên trong khi thân khối đã ẩn, nên cái hộp
vẫn giữ chỗ. Nhìn như lỗi vẽ, và làm mất gần hết cái lợi của phép gấp.

Gấp xong thì khung phải ôm lấy đúng dòng tiêu đề: padding dọc về 0, giữ nguyên padding ngang và
khoảng cách giữa các khối.

**Đây là chỗ chỉ ẢNH CHỤP mới nói ra.** `tsc` sạch, và lưới `verify:config-collapse` 41 phép thử
xanh — nó hỏi「thân khối có ẩn không」và「input còn trong DOM không」, hai câu đều đúng cả trước lẫn
sau bản vá này. Không tấm ảnh nào thì cái hộp rỗng ấy đã sống qua nhiều lượt phát hành, đúng bài
học「đo DOM không thay được mắt」đã chép ở Mê Cung.

---

## 1.3.47 — Gấp được từng khối nhiệm vụ trong Ngọc Giản Cấu Hình

Ngọc giản đã dài tới mức phải cuộn qua Mê Cung, Luyện Đan Đường, Khoáng Mạch rồi mới tới lưới
nhiệm vụ ngày. Nay mỗi khối có một mũi tên cạnh tên để gấp lại, và trang nhớ lựa chọn ấy qua các
lượt mở (`localStorage`, khoá `jvz.config.collapsed`).

Năm khối gấp được: Mê Cung · Luyện Đan Đường · Khoáng Mạch · Nhiệm vụ ngày (tab VIP) · Nhiệm vụ
tài khoản thường (tab Thường). Hai bản VIP/Thường của Luyện Đan và Khoáng Mạch dùng CHUNG một
khoá — chúng là một nhiệm vụ, chỉ khác hạng, nên gấp ở tab này thì tab kia cũng gấp; còn hai lưới
nhiệm-vụ-ngày là hai danh sách khác nhau nên mỗi bên một khoá.

**Điều kiện cứng của bản vá này, và là chỗ dễ hỏng nhất: GẤP KHÔNG ĐƯỢC PHÉP DỰNG LẠI THÂN KHỐI.**
Form này uncontrolled — giá trị sống trong DOM, không trong state, đúng như ghi chú đầu tệp đã
dặn. Dựng thân khối theo điều kiện (`{!collapsed && <div>…</div>}`) là mọi input bên trong biến
khỏi DOM, không được nộp lên, và zod ở máy chủ điền mặc định đè lên — tức **xoá sạch cấu hình của
người dùng trong im lặng, chỉ vì họ gấp một khối lại cho đỡ rối mắt**. Nên thân khối chỉ mang
thuộc tính `hidden`, y hệt cách hai tab VIP/Thường vẫn ẩn nhau từ trước. (`hidden` thắng được class
`grid` là nhờ preflight của Tailwind v4 khai `display: none !important` — đã mở tệp ra đọc chứ
không đoán.)

Ba chi tiết nhỏ mà thiếu là hỏng:

- **`type="button"` trên nút gấp.** Nút trần trong một `<form>` mặc định là `submit`, nên thiếu
  nó thì mỗi cú gấp là một lần khắc ngọc giản.
- **`<span>` chứ không phải `<div>` bọc trong `<legend>`.** Nội dung hợp lệ của `<legend>` là
  phrasing content; `<div>` là flow content. Trình duyệt vẫn vẽ ra nên rất dễ để nguyên, nhưng đó
  là markup sai — và `flex` chạy y hệt trên `<span>`.
- **Đọc `localStorage` trong `useEffect`, không phải lúc render.** Máy chủ không có
  `localStorage`, nên đọc lúc render là hai bên dựng ra hai cây khác nhau và React kêu hydration
  mismatch. Lượt vẽ đầu vì thế luôn là「mở hết」— đúng hành vi cũ — rồi những khối đã gấp mới xếp
  lại ngay sau.

Kèm một chỗ đã sửa trong lượt soát ngược: phép ghi `localStorage` lúc đầu nằm TRONG hàm cập nhật
state, tức hàm ấy không thuần và React gọi nó hai lần ở chế độ nghiêm ngặt. Nay nó ở một
`useEffect` riêng, có chốt「chỉ ghi sau một cú bấm thật」— không có chốt ấy thì lượt vẽ đầu tiên
ghi đè `{}` lên đúng thứ vừa đọc lên, vì hiệu ứng nạp gọi `setCollapsed` nhưng lần render mang giá
trị mới chỉ tới ở nhịp sau.

Trình duyệt cấm `localStorage` (chế độ riêng tư, cookie bị chặn) thì ngọc giản vẫn dùng được y
nguyên, chỉ là lần sau mở lại mọi khối đều mở — mọi phép đọc/ghi đều nuốt lỗi có chủ ý.

**Kiểm chứng.** `npx tsc --noEmit` sạch. Ảnh chụp trên production ở cả hai trạng thái (mở hết và
gấp hết), kèm một phép đo đếm số input còn nằm trong DOM khi đã gấp — vì đó mới là thứ quyết định
cấu hình có bị xoá hay không. KHÔNG chạy `next build` ở máy này: cây làm việc dùng chung `.next`
với các phiên khác, nên bản dựng thật là bản trên VM.

---

## 1.3.41 — Khôi lỗi tông môn tự phát lượt kế, thôi lệ thuộc cron của GitHub

Tông chủ hỏi vì sao vài khôi lỗi tông môn tắt. Truy ra thì chúng KHÔNG hỏng: lượt Actions gần
nhất `completed / success`, tức khôi lỗi tự rút lui đúng hạn tuổi thọ. Cái thiếu là lượt thay thế.

**Đo được, không đoán.** Cron của GitHub không mất nhịp — đếm 22/08/2026 ra đủ 6 lượt/ngày như
`0 */4 * * *` khai. Nó chỉ **trễ**:

```
trễ so với mốc cron, 13 lượt gần nhất:  nhỏ nhất 52 · trung vị 67 · lớn nhất 211 phút
```

Ngân sách gối đầu của thiết kế cũ chỉ là `tuổi thọ − chu kỳ cron` = `290 − 240` = **50 phút**.
Một dao động 159 phút không thể lọt qua khe 50 phút. Lỗ mở ra bất cứ khi nào lượt sau trễ hơn
lượt trước quá 50 phút — hôm 22/08 lượt `20:00` trễ 54 phút còn lượt `00:00` trễ 188 phút, chênh
134, **hở 84 phút**. Ngay cả lượt trễ ÍT NHẤT (52) cũng đã vượt biên.

**Bản vá: lượt chạy tự phát lượt kế.** Hết lệ thuộc giờ giấc của cron.

### Đính chính một lời cảnh báo SAI của chính tôi

Lượt trước tôi bảo cách này đắt vì `GITHUB_TOKEN` bị cấm kích hoạt workflow, nên phải nhét một
PAT `repo`+`workflow`+`delete_repo` vào từng kho. **Sai.** GitHub Docs viết rõ:

> events triggered by the GITHUB_TOKEN will not create a new workflow run, **with the following
> exceptions: `workflow_dispatch` and `repository_dispatch` events always create workflow runs**

Không cần PAT nào. Chỉ thêm `actions: write` vào `permissions`. Cái giá bảo mật tôi nêu ra —
lý do khiến tôi khuyên chọn cách khác — **không tồn tại**. May là tông chủ vẫn chọn cách này.

### Phanh chống vòng lặp — phần đáng nói hơn cả cái chuỗi

GitHub cấm `GITHUB_TOKEN` kích hoạt workflow CHÍNH VÌ sợ đệ quy, và chừa hai cửa ấy cho người
biết mình đang làm gì. Đi qua cửa là phải tự gánh phần GitHub vừa buông: một lượt chết yểu mà
vẫn phát lượt kế sẽ chết yểu tiếp, mãi mãi, đốt sạch phút Actions của tài khoản.

Phanh: **chỉ nối chuỗi khi lượt đã sống quá NỬA tuổi thọ**, và ngưỡng ấy **suy từ**
`WORKER_MAX_LIFETIME_MS` chứ không gõ tay. Hằng số gõ tay sẽ trôi khỏi cấu hình lúc ai đó chỉnh
tuổi thọ, và trôi lặng lẽ — nên đó là điều lưới mới canh gắt nhất.

Mốc giờ được ghi ở bước ĐẦU TIÊN, trước cả `checkout`: một lượt chết lúc `npm ci` cũng phải bị
phanh giữ lại, mà ghi mốc sau bước cài là phanh đo hụt mất mấy phút đắt nhất.

`if: always()` chứ không `success()`: lượt thoát 1 vì hụt hạn thu đàn VẪN là một lượt đã sống
trọn đời, bỏ nối ở đó là tự tay mở lại đúng cái lỗ vừa vá.

**Cron GIỮ NGUYÊN làm lưới đỡ.** Chuỗi đứt thì tối đa 4 giờ sau cron dựng lại đội. Bỏ cron đi là
đổi một lỗ 84 phút lấy một lỗ vĩnh viễn.

### Đã chạy thật — bảng chín ca trên chính đoạn script rút từ tệp

Không chép lại đoạn bash rồi thử bản chép: rút thẳng khối `run:` của bước「Phát lượt kế」, chèn một
hàm `curl()` giả, rồi cho `BAT_DAU_LUC`/`TUOI_THO_MS` chạy qua bảng.

| ca | gọi dispatches? | kết quả |
| --- | --- | --- |
| chết yểu 1 phút (đời 290p) | không | phanh giữ |
| sống 8699s — ngay DƯỚI nửa đời | không | phanh giữ |
| sống 8700s — ĐÚNG nửa đời | có | phát |
| rút lui bình thường | có | phát |
| ca thử đời 3 phút, sống 100s | có | phát — phanh tự co giãn |
| ca thử đời 3 phút, sống 50s | không | phanh giữ |
| tuổi thọ `0` / rỗng | không | cảnh báo, để cron đỡ |
| dispatches trả HTTP 403 | có | `::error::` + thoát 1 |

Biên chính xác tới giây: 8699 chặn, 8700 cho qua.

### Lưới mới `npm run verify:sect-chain` (19 phép, thuần)

Canh những bất biến đọc được: quyền đủ-mà-không-thừa (`contents: read` phải CÒN — khai
`permissions` là ghi đè TRỌN bộ mặc định, xoá nó là `checkout` mất quyền và lượt chết ngay), mốc
giờ đứng trước `checkout`, không PAT nào lọt vào workflow, không nội suy `${{ }}` vào thân bash
(cửa tiêm mã), phanh suy từ tuổi thọ, hai chỗ cùng đọc MỘT biểu thức tuổi thọ, hỏng thì kêu, và
cron + concurrency vẫn còn.

Đã đo là có răng: thay ngưỡng suy-ra bằng hằng số `8700` thì lưới đỏ đúng chỗ ấy.

**Nói thẳng giới hạn:** lưới này KHÔNG chạy đoạn bash — bảng chín ca ở trên là chạy TAY. Kho
không có parser YAML, và thêm một phụ thuộc chỉ để chạy một lưới là cái giá sai. Cách chạy lại
bảng ấy được ghi trong đầu tệp lưới.

`workflow_dispatch` nay nhận input `tuoi_tho_ms` — CHỈ để nghiệm chuỗi trong vài phút thay vì 6
giờ. Lượt theo cron không bao giờ nhận input nên luôn rơi về mặc định; hạ nó không chạm được
production.

---

## 1.3.40 — Mê Cung thôi đuổi sạch cả đội ngay sau hiệp đầu (schema 73)

Tông chủ báo: *"mê cung chưa đánh đủ trần của ngày thì tự dưng giải tán phòng rồi đàn bị treo luôn
ko tiếp tục quest nào cả, làm mình phải thu đàn rồi khai đàn lại."*

Nhật ký của đàn ấy (`c242fcb5`, khôi lỗi `vine-citadel`, 22/08/2026) kể lại từng giây, và con số
tự tố cáo:

```
17:11:58  «Hoang Qui Em» vào phòng · «Bạch Dạ» vào phòng · «Kim Kull» vào phòng
17:12:38  Đủ đội — BẮT ĐẦU! Cả đội đang đánh ải
17:14:34  Xong lượt đánh — huyền tinh hôm nay 142/860 (+142)
17:14:34  Trục xuất «Hoang Qui Em» — không sẵn sàng sau 155s (ngưỡng 20s)
17:14:34  Trục xuất «Bạch Dạ» · «Kim Kull» · «Huyền Phá Nguyên»
```

**17:11:58 → 17:14:34 là ĐÚNG 156 giây.** Tức cái đồng hồ mang tên「không sẵn sàng」đã chạy suốt
trận đánh 116 giây. Đọc lại script thì thấy ngay: `S.since[tên]` được đặt lúc THẤY NGƯỜI LẦN ĐẦU
và **không bao giờ đặt lại** — không khi họ bấm sẵn sàng, không khi một hiệp kết thúc. Nên hết
trận, cả đội về sảnh ở trạng thái chưa bấm sẵn sàng, đồng hồ đã 155s > ngưỡng 20s, và **cả đội
vừa cùng mình đánh xong bị đuổi sạch trong một giây**. Người mới vào sau cũng chịu đúng số phận
ấy sau 20 giây — chưa kịp bấm sẵn sàng: nhật ký ghi «Bun Bin Thiên Tôn» và «Videl» vào lúc
17:18:19 rồi rời lúc 17:18:39, đúng hai mươi giây tròn.

Từ đó là một chuỗi domino, và cả ba mắt đều được vá:

**1. Đồng hồ đo đúng cái tên nó mang.** Nay `since` về 0 ở **đầu mỗi vòng** (hết trận là cả phòng
được một ân hạn mới trọn vẹn) và mỗi khi người ấy **đang** sẵn sàng (bấm rồi bỏ thì tính lại từ
lúc bỏ). Ngưỡng vẫn còn răng: ai vào rồi ngồi im quá ngưỡng thì vẫn bị đuổi như cũ.

**2. Vòng hụt đội thôi bịa ra một lượt đánh.** Bản ghi in `142/860 (+142)` **hai lần** trong khi
tổng không nhúc nhích — vì script báo cáo cuối vòng đọc `sessionStorage.__jvz_mc_chest`, thứ chỉ
được xoá một lần ở đầu LƯỢT GHÉ chứ không phải đầu mỗi vòng. Vòng thứ hai không lập nổi đội, không
đánh ải nào, nhưng vẫn đọc phải số của vòng trước rồi khai là vừa xong một lượt. Nay sổ rương và
cờ trận đánh cùng về trắng mỗi vòng, và bản tin đọc cờ ấy — ghi chú trong nguồn C# đã hứa điều này
từ lâu (*"the flag lets the round report below distinguish a fought round from one that never
began"*) nhưng dây chưa bao giờ được nối. Vòng không đánh nay nói thẳng:「Vòng này không lập được
đội nên không đánh ải nào」.

**3. Sảnh vắng thì trả đàn về, đừng giữ trọn 35 phút.** Đây là cái tông chủ thấy thành「đàn treo」:
mỗi vòng hụt vẫn tiêu ~7 phút (5 phút chờ đủ đội + 90 giây thử bấm Bắt Đầu), và vòng ngoài có ngân
sách 35 phút, nên Mê Cung ôm đàn suốt nửa tiếng mà không đánh thêm ải nào — mọi nhiệm vụ sau nó
đứng chờ. Nay **hai vòng liền không lập được đội** thì cắm cờ `jvz-mc-noteam`, vòng ngoài thoát
theo đường bình thường (giải tán phòng đàng hoàng, khai nhịp ghé lại), và nhịp ấy lùi hẳn **10
phút** thay vì 1 phút — quay lại sau một phút chỉ để đứng nhìn thêm 15 phút nữa là đốt lượt chạy
của mọi nhiệm vụ khác.

**Vì sao lỗi này ship được: Mê Cung KHÔNG có một fixture nào trong `npm run smoke`.** Nay có
`npm run verify:maze-kick` — 26 phép thử chạy CHÍNH ba script đang ship (đọc từ
`profile.json`, không chép tay) trong Chromium thật, với `Date.now` bị ghim để thời gian là thứ
điều khiển được, dựng lại đúng mốc 156 giây của bản ghi. Nói thẳng giới hạn của nó: máy này không
có bản ghi hình Mê Cung nào, nên markup dựng từ đúng những selector script đang đọc chứ không chép
từ `dom/*.html` — nó đóng đinh NGỮ NGHĨA CỦA CÁI ĐỒNG HỒ, không chứng minh được trang thật còn
dùng những selector ấy. Có bản ghi thì việc đầu tiên nên làm là thay khối markup ấy bằng bản chép.

**Hai lỗi của chính bản vá này do lưới bắt được trước khi ship**, ghi lại vì cả hai đều là loại
lặng lẽ: (a) script nhịp ghé lại đọc `document`/`sessionStorage` mà không bọc try/catch — bộ smoke
gọi nó trong Node, ném ở đó là cả nhiệm vụ rơi về trần một giờ; (b) phép reset đầu vòng lúc đầu
viết `window.__jvz = window.__jvz || {}`, phá vỡ bất biến「`__jvz` luôn có `told: []`」và làm script
quét phòng ném ở `S.told.includes` — mà `evaluate` nuốt lỗi trả `undefined`, nên cả phép đuổi người
sẽ chết câm.

Phép so parity giữa desktop và web cũng được nới đúng một nấc: cổng ở sảnh và `until` của vòng
hiệp vẫn phải hỏi CÙNG MỘT câu về cờ đầy trần, nhưng vòng hiệp nay được mang thêm lý do thoát, nên
phép so hỏi TIỀN TỐ thay vì đòi hai chuỗi khớp byte.

**Kiểm chứng.** `npm run verify:maze-kick` 26 phép thử thuận. `npm run smoke` **457 thuận, 1 nghịch** — ca đỏ duy nhất là chốt schema, vì bản smoke trong
cây làm việc là việc đang viết dở của một phiên khác và vẫn ghim 72; commit này chở bản HEAD
cộng đúng dòng nhích chốt lên 73.
Nguồn C# build sạch 0 cảnh báo. Lưới ghép hồ sơ: chỉ hai quest `me-cung*` đổi so với HEAD, web
khớp nguồn ở MỌI quest, thứ tự 27 id nguyên vẹn, hai twin giống hệt nhau.

---

## 1.3.39 — Hỷ Sự Đường vét nốt lì xì không còn phòng nào để ghé (schema 72)

Tông chủ ghi thẳng trong bản ghi `hy-su-duong-20260822-222109`: *"ngoài việc vào từng phòng nhận
lì xì thì chúng ta còn phải check thêm button mở lì xì nhanh nữa nhé, kết hợp cả 2 luôn mới ko
sót phòng nào."*

**Bằng chứng nằm ngay trong thân trả lời `show_all_wedding` của bản ghi ấy**, và nó là thứ giải
thích vì sao ghé hết phòng vẫn chưa đủ:

```
unopened_li_xi_count: 1      ← còn một lì xì chưa mở
data[0].has_li_xi: false     ← mà CẢ HAI phòng đang hiện
data[1].has_li_xi: false     ← đều khai là không có
```

Tức có lì xì **không thuộc phòng nào còn trong danh sách** — tiệc đã tan, hoặc phòng đã rơi khỏi
trang — và vòng ghé từng phòng không có đường nào với tới nó. Nút「Mở Lì Xì Nhanh」là đường duy
nhất. Chiều ngược lại cũng đúng nên không bỏ được việc ghé phòng: nút chỉ mở LÌ XÌ, còn lời chúc
(30 Tiên Ngọc đổi 120 Tu Vi) vẫn phải gửi trong phòng. Hai việc, không thay nhau được — đúng chữ
"kết hợp cả 2".

**CHỖ ĐỨNG của cụm là quyết định đắt nhất, không phải nội dung của nó.** Ngày「đã chúc hết」là
ngày bước đếm cắm `jvz-hy-su-done` và `StopIf` KẾT THÚC nhiệm vụ sớm. Bản ghi 22/08 chụp đúng
ngày ấy — `unbless_count: 0`, nút chúc nhanh xám ngắt「Đã Chúc Hết」— mà vẫn còn một lì xì. Nên
cụm đặt TRƯỚC hai cổng ấy; đặt sau là mỗi ngày như thế lì xì nằm lại nguyên vẹn còn nhật ký vẫn
báo xong.

Chín bước, selector chép từ `dom/02..05` của bản ghi: dò nút + cắm cờ → bấm
`#quick-open-li-xi-btn` → chờ `.td-confirm-overlay.active` → bấm `.td-confirm-btn-confirm` →
chờ `.li-xi-result-modal.active` → phán xử bảng kết quả → bấm `.li-xi-result-ok-btn` → chờ bảng
đóng → **đếm lại danh sách**.

Ba chi tiết mà thiếu là hỏng:

- **Cả cụm bám vào CỜ trên body, không hỏi lại cái nút.** Cú bấm là AJAX và trang thay HẲN nút
  bằng `.no-li-xi-status`(「Không có lì xì nào chưa mở」), nên mọi bước sau mà hỏi
  `#quick-open-li-xi-btn` sẽ bị bỏ qua ĐÚNG ở ca thành công — cùng bẫy đã trả giá ở cụm đoạt mỏ.
- **Đếm lại sau khi vét.** Cú「Mở Tất Cả」tự gọi lại `show_all_wedding` nên các dòng
  `.wedding-now-li-xi-available` đã rụng; không đếm lại thì hai cổng `StopIf` và `until` của vòng
  lặp vẫn xử theo ảnh chụp TRƯỚC lúc vét, và lượt chạy quay lại những phòng chỉ「đáng ghé」vì cái
  hồng bao vừa được khai mất.
- **Phán xử đọc THẲNG bảng kết quả**, không suy từ việc cái nút biến mất. Không thấy bảng thì KÊU
  nhưng không giết lượt — lì xì còn nguyên bên máy chủ cho lượt sau.

**VÀO CẢ HAI TWIN dù nút mang huy hiệu VIP — và bản đầu của tôi làm ngược, bị lưới bắt.** Tông chủ
dặn "(tài khoản vip)" nên tôi bọc cụm trong `if (requiresVip)`; `npm run smoke` đỏ ngay ở bất biến
「hai twin phải giống nhau ở phần TRI THỨC VỀ SITE, chỉ được khác id/hạng/nhịp ghé lại」, và cả ở
chốt riêng chặt hơn của chính Hỷ Sự Đường. Đọc lại thì bất biến ấy đúng hơn tôi: `RequiresVip` là
PHỎNG ĐOÁN CỦA TA về hạng tài khoản, còn việc cái nút có được vẽ ra hay không là quyết định của
SITE. Gác bằng cờ DOM chặt hơn — hạng đọc hụt một lượt là mất trắng phần lì xì, còn thừa một bước
dò thì không mất gì. Trên tài khoản thường, bước dò không thấy nút nên cả cụm nằm im: hiệu quả
vẫn đúng「chỉ VIP mới chạy」, chỉ là cái quyết định ấy do trang đưa ra chứ không do ta đoán.

**Kiểm chứng.** Lưới riêng `npm run verify:hy-su-quick` (tệp mới): 32 phép thử thuận trên
Chromium thật, markup chép nguyên văn từ `dom/*.html`, điều kiện hỏi bằng chính `conditionProbe`
engine gửi xuống trang, script chạy qua đúng lớp bọc `session.evaluate`, selector đọc TỪ
`profile.json` đang ship. Có đủ ca ngược: nút Hủy Bỏ đứng TRƯỚC trong hộp xác nhận (rút gọn
selector là bấm nhầm ở mọi lượt), và「bấm xong mà không bảng nào lật ra」phải kêu TRƯỢT chứ không
nhận vơ là xong. `npm run smoke` 458 thuận, 0 nghịch. Nguồn C# build sạch.

Lưới ghép hồ sơ: xuất lại từ `DefaultQuestProfile.cs` rồi so — chỉ hai quest `hy-su-duong*` đổi so
với HEAD, **web khớp nguồn ở MỌI quest** (deep-equal bỏ `note`), thứ tự 27 id nguyên vẹn, hai twin
giống hệt nhau.

---

## 1.3.38 — Thông báo có thời hạn riêng, thay cái cửa sổ bảy ngày cứng

Ô soạn của tab Phát Thông Báo tự gợi ý「Tối nay 21h tông môn bế quan trùng tu khoảng 15 phút」
— một lời nhắn hết nghĩa lúc 21h15. Mà `unseenNotices`/`guestNotices` lại hỏi cứng
`created_at > now() - interval '7 days'`, nên nó còn nhảy ra chặn màn hình suốt một tuần,
kể cả với người vừa nhập môn hôm sau. Nay người phát tự đặt: một ô số + đơn vị giờ/ngày.

**Mốc, không phải khoảng.** Cột mới là `expires_at`, đóng dấu MỘT LẦN lúc phát
(`now() + make_interval(hours => …)`), nên cả hai đường đọc rút về đúng một mệnh đề
`expires_at > now()` — dùng được index, và giống hệt nhau ở đường thành viên lẫn đường khách.
Một cột「sống mấy giờ」thì mỗi câu truy vấn phải tự cộng lại, và mỗi chỗ cộng là một chỗ quên.
Hạn cũng tính bằng đồng hồ của DATABASE, không phải `Date.now()` của tiến trình web: `created_at`
vốn lấy từ đồng hồ ấy, và ràng buộc mới so hai cột với nhau.

**Ba chỗ trong migration mà một câu SQL gọn hơn sẽ làm hỏng:**

- Thêm cột NOT NULL kèm `DEFAULT now() + interval '7 days'` trong một câu thì DỰNG DẬY mọi
  thông báo đã chết — dòng phát từ tháng trước bỗng có hạn tới bảy ngày TỚI, và cả tông môn ăn
  một chồng popup cũ ngay lần vào kế tiếp. Nên: thêm cột rỗng → vá theo `created_at` của chính
  từng dòng → mới siết NOT NULL. Sau lượt vá, mọi dòng cũ giữ ĐÚNG hạn nó vốn có.
- Nhưng cột vẫn phải CÓ default, vì một lý do khác hẳn: `deploy:backend` có nút lùi bản, và bản
  cũ thì `INSERT` không biết cột này. Thiếu default thì một cú lùi bản biến「phát thông báo」
  thành lỗi NOT NULL — đúng lúc người ta cần nó nhất, vì lùi bản là lúc đang có sự cố.
- Ràng buộc `expires_at > created_at` là hàng rào cho MÃ: một lời nhắn chào đời đã hết hạn thì
  không đường đọc nào trả nó về, mà trong bảng nó trông y hệt một lượt phát thành công.

**Một coupling suýt vỡ:** `GUEST_SEEN_MAX_AGE_SECONDS` — hạn cookie「đã xem」của khách — được
neo vào đúng bảy ngày ấy, kèm chú thích「ngắn hơn là hiện lại lời cũ」. Cho phép hạn tới 30 ngày
mà giữ nguyên cookie thì một tấm bảng treo 30 ngày sẽ hiện LẠI với chính người đã bấm「Đã hiểu」
vào ngày thứ tám. Nay cookie neo vào hạn DÀI NHẤT có thể, không phải hạn mặc định.

Khoảng cho phép: 1 giờ tới 30 ngày, mặc định vẫn 7 ngày. Trần 30 ngày là hàng rào chứ không
phải số cho tròn — cái lẽ「đừng để popup xếp hàng」vẫn đúng, và thứ cần đứng lâu hơn thế thì chỗ
của nó là Bản Tin chứ không phải popup. Lược đồ nhận「số + đơn vị」rồi mới gộp thành giờ ở một
chỗ duy nhất (`.transform`), nên phía sau không nơi nào phải nhớ nhân với 24 — phép nhân bị quên
đúng một chỗ là một lời nhắn sống 7 giờ thay vì 7 ngày, mà không có gì đỏ lên cả.

`verify:notices` thêm nhóm ca thứ 9: 16 ca lược đồ (hai đầu khoảng và đúng một nấc ngoài mỗi
đầu, ô rỗng, số lẻ, chữ, đơn vị lạ, form cũ thiếu hẳn hai ô), hạn đóng dấu đúng 5 giờ sau lúc
phát, hết hạn thì cả hai đường đọc đều thôi trả về, và database từ chối hạn nằm trước lúc phát.

---
## 1.3.31 — Gói 1.3.30 phát ra đã hỏng, và vì sao không lưới nào thấy

`worker.mjs` của 1.3.30 `import` một module mới (`selfUpdate.mjs`), nhưng `buildWorkerBundle.mjs`
chép tệp theo DANH SÁCH GÕ TAY và không ai thêm nó vào. Gói phát ra mang đúng số bản `1.3.30`,
đủ `worker.mjs`, đủ `quest-engine` — và chết ở dòng `import` đầu tiên bằng `ERR_MODULE_NOT_FOUND`.
Vòng nuôi thì cứ dựng lại mỗi 10 giây để chết tiếp: một cái máy tắt ngóm, đúng thứ cả bản vá
1.3.30 dựng lên để tránh.

**Lộ ra thế nào:** không phải bởi lưới nào cả. `smoke` 450/0, `verify:worker-selfupdate` 46/0,
`tsc` sạch — tất cả xanh, vì tất cả đều đọc mã NGUỒN, nơi `selfUpdate.mjs` nằm đúng chỗ. Chỉ lượt
mở GÓI PRODUCTION ra soi sau khi deploy mới thấy. Bài học: một lưới xanh trên cây mã nguồn không
nói gì về thứ thật sự được phát đi.

**Kho mã ĐÃ TỪNG trả giá đúng lỗi này — ở nửa kia.** Khối bình chú của `COPIED_PATHS` trong
`khoiloiPayload.mjs` kể lại: commit「khôi lỗi đi theo trạm」thêm `controlFollow.mjs` mà quên chép,
kho sinh ra chết ngay giây đầu. Bên ấy dựng `assertImportsResolve` để chặn. **Gói máy nhà thì
không ai dựng gì cả**, nên nó dính lại y hệt, bảy ngày sau.

**Bản vá — và chỗ đặt nó mới là phần đáng nói.** Chốt nằm TRONG `buildWorkerBundle.mjs`, không
phải trong một `verify:*` riêng: đây là chỗ DUY NHẤT mọi lượt dựng gói đều đi qua, còn một lưới
phải nhớ chạy là một lưới sẽ có ngày quên chạy. Nó duyệt cây gói đã dựng, đọc mọi `.mjs`, và đòi
mọi `import` tương đối trỏ tới một tệp CÓ THẬT trong gói — cùng ba hình dạng import mà
`assertImportsResolve` bắt (`from "…"`, `import("…")`, và `import "…"` chỉ-để-chạy).

**Chốt bắt được nhiều hơn tôi tưởng.** Tôi thêm `cpSync` cho `selfUpdate.mjs` rồi dựng lại — vẫn
đỏ. Vì gói là PHẲNG: `worker.mjs` trong gói vẫn giữ đường `../src/lib/worker/selfUpdate.mjs`, và
`importRewrites` cũng là một danh sách gõ tay mà tôi chưa cập nhật. Nghĩa là bản vá「chép thêm
tệp」của tôi TỰ NÓ vẫn phát ra một gói hỏng, và chỉ chốt mới thấy.

**Đã chạy thật:** giải nén gói vừa dựng rồi cho chạy với một `WEB_URL` bịa — nó tự giới thiệu,
vào vòng hỏi việc, báo `fetch failed` như phải thế. Không `ERR_MODULE_NOT_FOUND`. Đó mới là bằng
chứng, không phải `grep`.

`selfUpdate.mjs` cũng vào `COPIED_PATHS` của gói tông môn. Bên ấy `assertImportsResolve` sẽ chặn
lượt phát hành nếu quên — nó vốn đã làm đúng việc của mình.

---

## 1.3.30 — Khôi lỗi máy nhà tự thay gói, và nói ra khi chưa thay được

Tông môn có `github:deploy --restart`; máy nhà không có gì tương đương, nên ba máy đang chạy nằm
lì ở `1.2.0`/`1.3.0` trong khi tông môn ở `1.3.29`. Lượt này dựng đường nối ấy.

**Số bản đi được HAI chiều.** Trước nay khôi lỗi khai bản lên, máy chủ không hề nói lại bản của
mình. Nay mọi hồi đáp `claim` chở kèm `webVersion` — đi cùng `claim` chứ không dựng op riêng, vì
claim là op dày nhịp nhất và là op DUY NHẤT một khôi lỗi nhàn rỗi vẫn gọi đều (đúng lý do
`recordWorkerSeen` được đặt ở đó). Một op「hỏi bản」riêng là thêm một nhịp mạng cho mọi khôi lỗi,
mỗi 5 giây, để chở một chuỗi sáu ký tự.

**VÒNG NUÔI thay gói, KHÔNG phải khôi lỗi tự gọi bộ cài.** Đây là quyết định kiến trúc của cả bản
vá, và lý do nằm ở một chi tiết của `install.ps1`: nó **giết tiến trình trước, tải gói sau**. Mất
mạng đúng quãng giữa là máy tắt ngóm, không còn ai dựng lại — đổi một cú lệch bản vô hại lấy một
cái máy chết. Vòng nuôi thì ngược: tải xong, mở ra, soi đủ ba mặt (`worker.mjs`, `package.json`,
`quest-engine`) rồi mới đụng thư mục cài. Hỏng ở bất kỳ nhịp nào cũng chỉ là「thôi, chạy tiếp bản
cũ」. Vòng nuôi cũng KHÔNG nằm trong gói, nên nó không bao giờ tự ghi đè lên chính mình giữa chừng.

Khôi lỗi thấy lệch bản thì `beginDrain` — cơ chế rút lui SẴN CÓ, dựng cho hạn đời runner GitHub,
không chế thêm cái thứ hai. Nó thôi nhận việc mới, chờ đàn đang chạy đi nốt vòng, rồi thoát bằng mã
**90**. Không cắt ngang ai. Job vừa được phát vẫn được nhận trước khi thu — bỏ ngang là để nó nằm
chờ phép dọn kết liễu, tức một người mất một vòng chỉ vì ta nôn nóng.

**Cờ là XIN VÀO, mặc định TẮT** — và đây là một lỗi tôi tự bắt được lúc soi lại. Mặc định BẬT nghĩa
là khôi lỗi TÔNG MÔN cũng thu đàn rồi thoát mỗi khi lệch bản, mà chúng chạy trong GitHub Actions,
**không có vòng nuôi nào** để nhặt mã thoát lên. Thoát như thế chỉ đổi một cú lệch bản vô hại lấy
thời gian chết có thật. Bộ cài máy nhà bật cờ; nơi nào không dùng được thì không bật.

**Ba cửa từ chối, mỗi cửa chống một tai nạn:**

| cửa | chống |
| --- | --- |
| gói không khai số bản | không tự kiểm chứng được ⇒ vòng thay-gói vô tận |
| máy chủ chưa nói bản | luật「tuyệt đối không đoán là cũ」của `version.ts` |
| vòng nuôi tắt cờ | trạm hứa một đằng gói phát một nẻo ⇒ thoát-thay-thoát mãi mãi |

Cửa thứ ba là cửa quan trọng nhất mà cũng dễ quên nhất: sau một lượt thay gói mà số bản KHÔNG đổi,
vòng nuôi tự tắt cờ trong sáu giờ. Không có nó, một lượt deploy đang dở đủ để mọi máy nhà ngừng cày.

**So BẰNG chứ không so thứ tự.** Cùng lẽ đã chốt ở `version.ts`: trạm gương có thể mang bản CŨ hơn
gói đang chạy. So thứ tự thì khôi lỗi đứng lệch với chính trạm nó đang nói chuyện; so bằng thì hai
bên luôn hội tụ về một bản mã.

**Lời nhắc**, nguyên văn tông chủ đặt:「Khôi lỗi máy nhà đã cũ, cần được update để theo kịp tông
môn.」Đặt TRÊN danh sách chứ không cạnh từng dòng: nhãn `· bản x.y.z` nói được máy nào lệch, nhưng
nó là chữ xám nhỏ cạnh một tên máy — người ta đọc lướt qua suốt nhiều ngày mà không thấy đó là việc
phải làm. Chỉ nhắc về máy ĐANG TRỰC; máy đã tắt mang số bản của lần chạy cuối, giục nó là dựng một
việc phải làm mà người dùng không có cách nào làm.

**ĐÃ CHẠY THẬT, không chỉ đọc mã.** Phần PowerShell là nửa không kiểm được bằng lưới thuần, nên nó
được chạy trong một sa bàn trên máy Windows thật — 11 phép, gồm cả cửa sống còn:

```
WEB_URL rỗng      → trả false, thư mục cài còn nguyên
URL hỏng          → trả false, KHÔNG làm hỏng bản đang chạy, không để lại mảnh vụn
URL thật          → thay được, 0.0.1 → 1.3.29, đủ worker.mjs + quest-engine + node_modules
```

**Một lỗi tôi TỰ GÂY RA giữa chừng, và cách nó bị bắt.** Phép ghép chuỗi nuốt mất dấu xuống dòng,
biến `}` + `'@` thành `}'@`. Trong PowerShell dấu đóng here-string phải đứng đầu dòng — dính vào
dòng trên là here-string không bao giờ đóng và **cả bộ cài vỡ**. Không lưới nào bắt được, vì mọi
phép kiểm khi ấy chỉ đọc NỘI DUNG chứ không đọc CẤU TRÚC.

Tệ hơn: phép kiểm đầu tiên tôi dựng để soi nó **báo động giả** — PowerShell 5.1 đọc tệp UTF-8 không
BOM theo bảng mã ANSI, nên chữ Việt làm lệch phép ghép nháy và **BẢN GỐC cũng "hỏng" y hệt**. Chỉ
lượt chạy ĐỐI CHỨNG trên bản gốc mới lộ ra là phép kiểm sai chứ không phải tệp sai. Nay `verify:
worker-env` canh cấu trúc bằng phép đọc dòng — không phụ thuộc bảng mã, chạy được cả trên VM Linux.

Hai lưới: `verify:worker-selfupdate` (46 phép) và `verify:worker-env` (21, thêm 2 phép cấu trúc).
Cả hai đã ĐO là có răng: gỡ cờ ra thì lưới đỏ từ ba hướng; tái tạo lỗi `}'@` thì đỏ từ hai hướng và
chỉ đúng số dòng.

**Điều bản vá này KHÔNG làm.** Ba máy đang chạy `1.2.0`/`1.3.0` KHÔNG có mã này, nên không tự cập
nhật được — con gà và quả trứng, nói thẳng ra chứ không giấu sau chữ「tự động」. Chúng phải chạy lại
bộ cài MỘT LẦN CUỐI; từ đó về sau mới tự theo kịp. Đó cũng đúng là lý do lời nhắc phải có: nó là
nửa duy nhất với tới được những máy đã lỡ nhịp.

---

## 1.3.29 — Lời hứa "tắt trình duyệt thoải mái" chỉ đúng một nửa

Tông chủ chỉ vào đúng câu dưới danh sách đàn:

> Tắt trình duyệt thoải mái. Còn tắt máy thì tuỳ ai đang chạy: khôi lỗi tông môn không sao,
> khôi lỗi nằm trên máy bạn sẽ dừng theo.

và sửa: **tắt trình duyệt hay tắt máy thì khôi lỗi máy nhà đều dừng theo** — không riêng cú tắt
máy. Vế đầu của câu cũ («thoải mái») chỉ đúng với khôi lỗi tông môn, mà nó lại đứng trần trụi ở
đầu câu như một lời hứa cho tất cả.

Nay tách hẳn hai ngả, mỗi ngả nói đủ cả hai cách tắt:

> Khôi lỗi tông môn cày tiếp dù bạn tắt trình duyệt hay tắt máy. Còn khôi lỗi nằm trên máy bạn
> thì dừng theo — cả khi tắt trình duyệt lẫn khi tắt máy.

**Sửa BA chỗ, không phải một** — cùng một lời hứa được chép ở ba nơi trong cùng một màn hình, nên
chữa mỗi chỗ tông chủ chụp là để trang tự cãi nhau:

- `ControlPanel.tsx` — câu dưới danh sách đàn (chỗ trong ảnh).
- `ControlPanel.tsx` — `RUN_BY_OPTIONS`, dòng mô tả lối «Máy nhà của tôi»: «tắt máy là auto nghỉ»
  → «tắt trình duyệt hay tắt máy là auto nghỉ».
- `LinhSuPanel.tsx` — dòng mở đầu mục cài đặt: «Máy bật là auto chạy, tắt máy là auto nghỉ» →
  thêm vế trình duyệt.

Chỗ thứ tư KHÔNG đụng tới, cố ý: `page.tsx` khai «khôi lỗi trên server tự vận hành — đóng trình
duyệt, tắt máy, đàn pháp vẫn chạy». Câu ấy đã tự khoanh vùng đúng vào khôi lỗi server nên nó
không hứa thừa.

**Một điều ghi lại cho người sau, vì mã trong kho này nói ngược.** `public/linh-su/install.ps1`
dựng khôi lỗi máy nhà thành tiến trình NỀN: `launcher.vbs` chạy `run.ps1` qua `wscript //B`, cắm
khoá `Run` để tự lên ca mỗi lần đăng nhập, và `worker.mjs` không hề truyền `headless` nên nó lấy
mặc định `true` — tức không có cửa sổ trình duyệt nào để mà tắt. Đọc riêng mã ấy thì kết luận sẽ
là «tắt trình duyệt không ảnh hưởng gì». Tông chủ nói ngược lại, và câu chữ đi theo tông chủ vì
hai lẽ: người ra lệnh nắm cách người dùng thật sự chạy auto (có thể qua đường cài khác, hoặc bản
PC), và trong hai kiểu sai thì «hứa thừa rồi auto đứng lặng mà không ai hiểu vì sao» tệ hơn hẳn
«dặn kỹ quá». Nên **đừng đọc `install.ps1` rồi sửa câu này ngược lại** — nếu ngày nào đó muốn
đổi, hỏi tông chủ trước.

Kiểm chứng: `npx tsc --noEmit` sạch; ảnh chụp lại đúng vùng ấy sau khi phát hành.

---

## 1.3.28 — Cờ Turnstile bật ở đúng chỗ nó KHÔNG ăn thua, tắt ở đúng chỗ nó ăn thua

Soát khôi lỗi máy nhà so với khôi lỗi tông môn, và khe hở lộ ra ngay ở dòng đầu tiên của bảng:
`WORKER_SOLVE_TURNSTILE=1` chỉ được khai trong `deploy/github/linh-su.yml`. Hai bộ cài máy nhà
(`install.ps1`, `install.sh`) ghi đúng BA biến — `WEB_URL`, `WORKER_TOKEN`, `WORKER_ID` — nên cờ
ấy nằm ở mặc định TẮT.

Mà chính mã nguồn đã viết sẵn nó nên bật cho ai: cú tự bấm ô Turnstile chỉ ăn thua ở màn TƯƠNG
TÁC, và màn tương tác chỉ hiện với IP dân dụng — thứ máy nhà có, runner GitHub không. Tức suốt
thời gian qua cờ này **bật ở đúng chỗ nó ít ăn thua nhất, và tắt ở đúng chỗ nó ăn thua nhất.**
Ngược hoàn toàn, và không lượt kiểm nào bắt được vì chưa từng có ai đối chiếu hai bên.

Hai bộ cài nay khai cờ ấy. Sửa tay trong `.env` vẫn tắt được; cài lại thì `.env` ghi mới nên
lựa chọn ấy trở về 1 — nói rõ trong chú thích ngay cạnh.

**Soát nốt phần còn lại của bảng, để không dừng ở cái đầu tiên tìm thấy:**

| biến | tông môn | máy nhà | phán |
| --- | --- | --- | --- |
| `WORKER_MAX_JOBS` | 2 | mặc định 2 | khớp, không phải khe hở |
| `WORKER_MAX_LIFETIME_MS` · `_DRAIN_TIMEOUT_MS` | có | không | **cố ý khác** — Actions cắt ở 6 giờ, máy nhà chạy vô hạn |
| `WORKER_QUEST_TABS` | 3 | không | **biến chết**, không mã nào đọc — rác ở phía tông môn |
| `WORKER_SOLVE_TURNSTILE` | 1 | **thiếu** | **khe hở thật** |

**Lưới mới `npm run verify:worker-env`** (19 phép, thuần — không mạng, không database). Nó rút tên
biến từ ĐÚNG khối khai chứ không quét cả tệp, vì `install.ps1` nhắc `WORKER_TOKEN` trong chú thích
lẫn trong regex đọc `.env` cũ, quét cả tệp là tưởng đã khai trong khi chưa.

Điều khiến nó khác một danh sách cho qua: **mọi miễn trừ kiểm được thì đều bị kiểm lại.** 「Biến
chết」phải thật sự không được `worker.mjs` đọc; 「mặc định đã bằng」phải khớp cả mặc định trong mã
lẫn con số trong yml. Một biến chết sống lại, hay một mặc định bị đổi, là lúc miễn trừ thành nói
dối — và lưới đỏ ngay lúc ấy chứ không đợi ai phát hiện.

> Đã đo là lưới CÓ RĂNG chứ không tin lời: gỡ cờ khỏi `install.ps1` rồi chạy lại thì đỏ từ BA
> hướng độc lập (khớp ps1↔sh, phủ tông môn→máy nhà, và phép ghim riêng cho cờ). Phục hồi xong
> xanh lại 19/0.

**Điều bản vá này KHÔNG làm, nói thẳng:** ba khôi lỗi máy nhà đang chạy (`1.2.0`, `1.3.0`, `1.3.0`)
vẫn ở nguyên bản cũ. Không lệnh nào với tới máy người khác, và gói mới chỉ tới tay họ khi họ tự
chạy lại bộ cài. Bản vá này chỉ bảo đảm lượt cài lại ấy CHO RA một khôi lỗi ngang hàng tông môn.

---

## 1.3.27 — Sổ kho GitHub chia trang, và cái giá của phép chia ấy

Tab Kho GitHub vẽ trọn sổ trong một cuộn: sáu kho production, mỗi kho là một tấm thẻ mang
đếm ngược, trạng thái lịch, ghi chú lượt ngó, mốc ghi và lưới hai kho phần mềm phụ — dài quá
một màn hình từ lâu. Nay nó dùng chung `@/components/Pager` với sổ môn đồ và hàng đợi.

Hai chỗ phải nghĩ, không chỗ nào là「gắn cái pager vào rồi xong」:

**Thang mức chung cắt hụt.** `PAGE_SIZES` là `[10, 20, 50, 100]` và mặc định 20 — hợp cho một
dòng bảng cao một dòng. Đem nguyên sang đây thì với sáu kho, phân trang KHÔNG BAO GIỜ cắt gì:
thêm một tính năng mà người vận hành không thấy khác gì. Nên `usePageSize`/`PageSizeSelect`
nhận thêm hai tham số có mặc định (`sizes`, `initial`) — hai chỗ gọi cũ không đổi một chữ — và
sổ kho đưa thang riêng `[5, 10, 20, 50]`, mở ở 5. `initial` tách khỏi `sizes[0]` vì hai thứ ấy
độc lập thật: sổ môn đồ mở ở 20 trong khi thang của nó bắt đầu từ 10.

**Phép chia trang ĐÁNH ĐỔI đúng cái tab này sinh ra để làm.** Chú thích đầu `GithubStationPanel`
viết rõ: thứ đáng nhìn nhất ở đây là đếm ngược, liếc một cái là biết có kho nào sắp chết. Cắt
trang là giấu mất một phần cái liếc ấy — kho đỏ nằm ở trang hai thì không ai thấy. Nên khi trang
đang xem giấu kho đang đếm ngược, một dòng nói thẳng ra: *「Trang này không phải cả sổ — ngoài nó
còn N kho sắp tắt lịch」*. Nó chỉ hiện khi thật sự có kho bị giấu, nên chọn mức 50 là nó biến mất.

Ba chi tiết của dòng cảnh báo ấy:

- Đếm bằng `countdownLevel` — phần phân hạng vừa tách khỏi `countdownTone`. Đếm bằng cách so
  chuỗi class màu thì lệch ngay lượt đầu ai đó đổi một mã màu.
- CHỈ đếm kho `enabled`. Kho tắt đứng ngoài vòng nuôi hoàn toàn (`runKeepalive` lọc `enabled`),
  nên đếm ngược của nó chắc chắn trôi về 0 — đó là trạng thái đã chọn, không phải sự cố. Đếm nó
  vào thì dòng ấy đỏ vĩnh viễn và người vận hành học được đúng một điều: bỏ qua nó.
- Là hiệu của「cả sổ」trừ「trang này」, nên nó tự đúng ở mọi mức và mọi trang, không cần luật riêng.

KHÔNG đưa về trang đầu khi `stations` đổi: mọi thao tác ở tab này (nuôi, sửa, xoá) đều
`revalidatePath("/admin")` rồi trả về cùng một sổ chỉ khác vài mốc thời gian — ném người đang đọc
trang 2 về đầu sau mỗi cú「Nuôi ngay」là phá đúng việc họ đang làm. Trang vượt tầm sau một lượt xoá
thì phép kẹp sẵn có trong `usePaged` lo.

Ô「Mỗi trang」đứng TRƯỚC nút「Chạy vòng nuôi」: nút ấy đã đậu ở góc phải từ trước, và một tuỳ chọn
mới không đáng đẩy một cái nút người ta đã quen tay đi chỗ khác. Nó ở lại cả khi sổ trống — cùng
lẽ với chính nút nuôi ngay bên cạnh, thứ cũng không làm gì được với một cuốn sổ rỗng.

---
## 1.3.26 — Tên mỏ: gợi ý là gợi ý, đừng giả làm lựa chọn của người dùng

Ô「Tên mỏ」của Khoáng Mạch hiện sẵn `Thông Thiên Kiếm Phái` — trông y như đạo hữu đã tự gõ, dù họ
chưa hề chạm vào. Nguồn không nằm ở form mà ở lược đồ: `khoangMachQuest.mineName` khai
`.default("Thông Thiên Kiếm Phái")`, và ô nhập lấy `defaultValue` từ chính giá trị đã parse. Nên
một giá trị mặc định ở tầng dữ liệu KHÔNG nằm yên tại đó — nó trèo lên mặt người dùng và tự nhận
là lựa chọn của họ. Hậu quả thật: người chưa hề chọn mỏ vẫn bị dời sang mỏ của người viết mã.

Mặc định về rỗng. Mọi thứ khác đã sẵn sàng đón rỗng từ trước, nên bản vá đúng MỘT dòng:

| chỗ | vốn đã đúng |
| --- | --- |
| chú thích lược đồ | đã ghi「RỖNG = đào tiếp mỏ đang ở」 |
| bước chọn mỏ trong `profile.json` | `want.length > 0 ? … : null` rồi rơi về mỏ ĐANG Ở |
| `profile.mjs` | `km.mineName ?? ""` |
| `ConfigForm.tsx` | đã có `placeholder="vd: …"` |

Nói cách khác chỉ mỗi `.default(...)` đi ngược lại tài liệu của chính nó. Sau bản vá, `mineName`
khớp đúng khuôn `chatMessage` nằm ngay dưới nó trong cùng tệp: `.default("").transform(sanitize…)`.

**Ai bị đổi hành vi, nói thẳng:** người ĐÃ từng Khắc Ngọc Giản thì tên mỏ đã nằm trong sổ, không
suy suyển. Chỉ người CHƯA từng lưu mới đổi — từ「bị lùa sang Thông Thiên Kiếm Phái」thành「đào tiếp
mỏ đang ở」, tức thôi đụng vào tài khoản họ. Tôi KHÔNG đụng tới dữ liệu đã lưu của ai.

Chốt canh ở `verify:worker-pref`, chỗ `configSchema.parse({})` vốn đã chạy sẵn nên thêm phép kiểm
là miễn phí — và có kèm đối chứng: tên gõ tay phải đi qua NGUYÊN VẸN, bằng không một lược đồ hỏng
kiểu luôn-trả-rỗng vẫn xanh.

> Lượt này bản tin người dùng chạm TRẦN 50 mục và `verify:changelog` chặn lại đúng như thiết kế
> (「thứ để liếc, không phải sử biên niên」). Đã cắt mục cổ nhất — 0.82.0 — để nhường chỗ.

---

## 1.3.25 — Log kernel không có cửa lên Hoạt động

Tông chủ chỉ vào đúng một dòng trên màn Hoạt động: `Trình duyệt: mở bằng Chromium đầy đủ.`
Chuyện binary là ruột gan bộ máy — người dùng không đọc được nó, không làm gì được với nó, và
mỗi dòng như thế chen vào là một dòng đẩy tin thật ra khỏi màn.

Dòng ấy hạ xuống `log.debug`, tức **tầng khôi lỗi**: console của khôi lỗi GitHub được Actions
giữ nguyên, nên cần tra vẫn tra được — đúng tầng, đúng người cần đọc. Nó KHÔNG bị xoá, vì nó
vẫn là thứ duy nhất phân biệt「vẫn bị chặn vì bản vá không ăn thua」với「vẫn bị chặn vì máy này
lặng lẽ lui về shell」.

**Đây là lỗi của chính lượt 1.3.24.** Tôi nâng dòng ấy lên `info` để bản vá kênh trình duyệt tự
chứng minh, và đã đúng — nó chứng minh xong. Nhưng `info` trong bộ máy này nghĩa là *lên thẳng
màn người dùng*, và tôi đổi cái mù của mình lấy cái ồn của họ. Bằng chứng cho tôi, không phải
tin cho họ: hai thứ ấy khác tầng.

**Soát cả nhà chứ không sửa mỗi dòng bị chỉ**, vì lời dặn nói về một LOẠI tin. Kết quả: dây nối
`session.mjs` → info/warning là dây ngủ yên (`session.mjs` chỉ phát `debug`); `engine.mjs` dùng
`log.info(scope…)` với scope là tên nhiệm vụ nên đúng là tin cho người đọc. Còn đúng ba chỗ mang
chất kernel, và chỉ MỘT chỗ là tin thông báo thuần:

| chỗ | loại | xử |
| --- | --- | --- |
| `Trình duyệt: mở bằng …` | thông báo nội bộ | **hạ xuống debug** |
| cú LUI về shell hụt kế hoạch đầu | đường đi có thiết kế | **hạ xuống debug** |
| không đè được client hints | cảnh báo bất thường thật | giữ — chờ tông chủ định |
| đóng trình duyệt hụt hạn | cảnh báo bất thường thật | giữ — chờ tông chủ định |

**Chỗ rò thứ hai lộ ra lúc tự soi, không phải lúc được chỉ.** `openBrowserPreferringFullChromium`
kêu `log.warning` mỗi lần một kế hoạch mở hụt — nghĩa là trên một máy CHỈ CÓ shell, người dùng ăn
dòng `Trình duyệt: Không mở được bằng Chromium đầy đủ: …` ở MỌI vòng, vĩnh viễn. Cú lui là đường đi
có thiết kế chứ không phải sự cố, nên nó cũng xuống `debug`. Không nuốt thông tin: hụt HẾT mọi kế
hoạch thì `lastError` vẫn được ném, lỗi thật vẫn đi lên theo đường lỗi bình thường.

Chốt của smoke KHÔNG bắt được chỗ này — trong smoke kế hoạch đầu luôn thành công, nên nhánh lui
không bao giờ chạy. Nó được canh ở `verify:browser-channel` (nay 14 phép), bằng một CẶP chốt tự
chứng minh lẫn nhau: một cái đòi Hoạt động rỗng, cái kia đòi tầng debug có tin. Đổi mức theo chiều
nào cũng làm đỏ đúng một cái, nên không có cửa xanh giả.

Hai chỗ sau là *cảnh báo về một sự cố có thật*. Giấu cảnh báo là một quyết định khác hẳn với dọn
tin ồn, và nó thuộc về tông chủ chứ không phải về tôi, nên tôi để nguyên và hỏi.

**Chốt canh, và chốt ấy tự chứng minh là có răng.** `smokeQuestEngine` nay bắt theo TỪ VỰNG
kernel trên đúng những dòng một vòng thật đẩy lên Hoạt động — sửa lời văn mà vẫn để nó lên thì
vẫn đỏ. Nhưng một phép「không có gì lọt」đứng một mình vẫn xanh hồn nhiên kể cả khi từ vựng gõ
sai và cái lưới thủng hoàn toàn, nên có thêm một phép đối chứng: chốt phải bắt được ĐÚNG câu đã
lọt ra thật hồi 1.3.24, và phải KHÔNG bắt nhầm một dòng nhiệm vụ bình thường.

Mục 1.3.24 trong bản tin người dùng cũng sửa: nó hứa「đọc Hoạt động là biết ngay」, mà lượt này
gỡ đúng dòng ấy khỏi Hoạt động — để nguyên là bản tin nói dối người đọc.

---

## 1.3.24 — Vòng chạy NÓI RA mình mở bằng binary nào

Bản vá kênh trình duyệt (1.3.23) đặt dòng「mở bằng …」ở mức `log.debug`, mà debug chỉ vào console
của runner chứ KHÔNG vào `job_events`. Thế là đúng cái bằng chứng quyết định — máy này chạy
Chromium đầy đủ hay đã lặng lẽ lui về shell — lại không ai đọc được. Đây là lần THỨ BA cùng một
lỗi trong tuần: bật một thứ rồi không đo được nó.

Nâng lên mức info. Từ nay mỗi vòng mở đầu bằng một dòng nói thẳng binary đang dùng, nên câu hỏi
「vẫn bị chặn — vì bản vá không ăn thua, hay vì bản vá chưa hề chạy?」trả lời được bằng cách đọc,
không phải bằng cách đoán.

---

## 1.3.23 — Thủ phạm là chrome-headless-shell, không phải IP và không phải tên miền

Sáu lượt vá đi tìm nhầm chỗ. Lượt này công cụ chẩn đoán được mở rộng thành chế độ **đi bộ** —
ghé đúng chuỗi trang của một vòng thật, trong MỘT phiên — và chạy TRÊN VM. Lặp ba lượt, kết quả
y hệt cả ba:

```
chrome-headless-shell   1. /                    ok
                        2. /nhiem-vu-hang-ngay  CHẶN     ← dừng ở đây, cả ba lượt

Chromium đầy đủ         1..8  ok ok ok ok ok ok ok ok   ← đi hết, không lần nào bị chặn
```

> **Đính chính (20/08/2026).** Bản đầu của mục này viết rằng phép đo trên VM chạy「đúng dải IP
> trung tâm dữ liệu mà khôi lỗi GitHub dùng」. SAI: VM là IP của Oracle Cloud, khôi lỗi chạy trên
> IP của GitHub Actions — hai dải khác hẳn. Phép đi bộ chứng minh được chuyện BINARY, nó không
> chứng minh gì về IP. Câu đã gỡ; bằng chứng cho dải IP GitHub nằm ở đoạn dưới, đo trên production.

**Xác nhận trên production, đúng dải IP GitHub** (đo 20/08/2026, nhóm theo giờ UTC):

```
giờ    lần bị CHẶN   việc xong   vòng đi trọn
15h          4            0            0        ← bản cũ (chrome-headless-shell)
16h          0            4            1        ← bản này (Chromium đầy đủ)
```

Và khôi lỗi tự khai binary nó dùng: `Chromium đầy đủ` — không lượt nào phải lui về shell. Mẫu
một giờ thì nhỏ, nói thẳng vậy; nhưng **`vòng đi trọn` nhảy từ 0 lên 1 là lần đầu tiên có một
vòng nào đi hết kể từ lúc lỗi bắt đầu**, và đó là thứ sáu lượt vá trước không lượt nào làm được.

**Cái bẫy đã giấu nguyên nhân suốt sáu lượt: TRANG CHỦ QUA ĐƯỢC Ở CẢ HAI.** Mọi phép đo một
trang — kể cả phép đo của chính lượt 1.3.22, thứ đã dẫn tới kết luận「không phải Cloudflare, là
tên miền」— đều báo xanh. Chỉ phép đi bộ nhiều trang trong cùng một phiên mới lộ ra, đúng thứ
khôi lỗi làm mà chẩn đoán trước đó không làm.

**Nguyên nhân.** Từ Playwright 1.49, `headless: true` KHÔNG còn mở Chromium: nó mở
`chrome-headless-shell`, một bản dựng riêng, gọn hơn, thiếu nhiều thứ của trình duyệt thật.
Cloudflare phân biệt được hai thứ ấy và chặn đúng cái shell.

**Bản vá.** `launchProfile` khai `channel: "chromium"`, và mọi lượt mở đi qua
`openBrowserPreferringFullChromium`: ưu tiên Chromium đầy đủ, **lui về shell** nếu máy này không
có nó. Đường lui bắt buộc phải có — `npx playwright install chromium` cài cả hai binary, nhưng một
khôi lỗi cũ, một máy nhà cài tay, hay một image gọt bớt thì có thể chỉ có shell; đòi cứng ở đó là
đổi một cú chặn Cloudflare lấy một cú CHẾT HẲN từ dòng mở trình duyệt. Lượt chạy cũng nói ra mình
mở bằng binary nào, để bản vá tự chứng minh thay vì hứa.

**Về pupflare** (repo tông chủ chỉ sang): tinh thần đúng — đừng chạy cái binary tự khai là bot —
nhưng ta KHÔNG cần dựng proxy hay thêm `puppeteer-extra-plugin-stealth`. Bệnh của ta cụ thể hơn:
sai BINARY, không phải thiếu vá dấu vân tay. Đổi kênh rẻ hơn và ít rủi ro hơn hẳn việc chèn một
tầng proxy vào đường chạy của mọi đàn.

Lưới mới `npm run verify:browser-channel` — 12 phép kiểm trên một `chromium` giả: có đòi kênh đầy
đủ không, máy chỉ có shell thì có LUI được không (nhánh nguy hiểm nhất), hồ sơ bền có đi cùng lối
không, và hỏng cả hai kênh thì có NÉM chứ không nuốt lặng lẽ. Lưới này cố ý KHÔNG giả vờ đo
Cloudflare — nó đo phần đo được.

> Ghi lại một ca chập chờn, không giấu: lượt smoke đầu sau bản vá ra 447/1 (một ca Khoáng Mạch),
> lượt sau 448/0. Đã loại một giả thuyết bằng đo đạc — Chromium đầy đủ có xin thêm `/favicon.ico`
> nhưng fixture trả nhánh mặc định nên KHÔNG đổi trạng thái. Ca ấy đáng theo dõi ở những lượt sau.

---

## 1.3.22 — KHÔNG phải Cloudflare: khôi lỗi vào nhầm một tên miền đã dời

Năm lượt vá (1.3.14 → 1.3.21) đều đi chữa trình duyệt, vì triệu chứng đọc y hệt một cú chặn của
Cloudflare. Lượt này tông chủ chỉ sang bản PC — máy vừa CHẠY ĐƯỢC vừa SOI ĐƯỢC — và chuỗi bằng
chứng lật ngược toàn bộ chẩn đoán.

**1. Trình duyệt vô can.** `npm run diagnose:cf` (công cụ mới) hỏi thẳng trang game bằng ba biến
thể — `chrome-headless-shell` (đúng thứ khôi lỗi chạy), Chromium đầy đủ headless mới, và bản có
giao diện. Trên `hoathinh3d.so`: **cả ba vào sạch, không màn kiểm tra nào.**

**2. Hai nửa hệ thống trỏ hai tên miền khác nhau.**

| | tên miền | từ máy nhà | từ VM |
|---|---|---|---|
| app PC (`settings.json`) | `hoathinh3d.so` | HTTP 200 | 403 (curl trần — bình thường) |
| worker web (hằng số) | `hoathinh3d.one` | treo 15s rồi đứt | **301 → `hoathinh3d.so`** |

**3. `.one` là tên miền ĐÃ DỜI.** Nó 301 sang `.so`, mà cookie gắn chặt theo tên miền nên KHÔNG
đi theo cú nhảy. Tới `.so`, khôi lỗi là **khách lạ**: Cloudflare dựng màn kiểm tra, hub không bao
giờ dựng bảng nhiệm vụ, mọi nhiệm vụ chết ở một selector vô tội. Mọi triệu chứng của năm ngày qua
rơi ra từ đúng một sự thật này.

**4. Tông chủ ĐÃ đặt đúng `.so` ở trang Tông Môn — giá trị ấy không có đường nào tới khôi lỗi.**
`user_configs.config` giữ `gameBaseUrl` RIÊNG của từng người (mặc định rỗng — và cả 29 người đều
rỗng), `claimNextJob` chép thô đúng document ấy, còn workflow khôi lỗi tông môn không đặt
`GAME_BASE_URL`. Nên `runCycle` rơi xuống nấc cuối cùng của thứ tự nguồn: hằng số trong mã, vẫn
là `.one`. Lời báo thành công của form đổi tên miền hứa「khôi lỗi dùng ngay từ vòng kế」— lời hứa
suông từ ngày viết ra.

**Bản vá.** Cửa phát việc (`api/worker/route.ts`) ghép tên miền của tông môn vào snapshot khi
người dùng để trống — chỗ duy nhất mọi vòng chạy đều đi qua, và snapshot được dựng lại ở MỖI lượt
claim nên đúng nghĩa「từ vòng kế」. Ai tự gõ tên miền riêng vẫn được tôn trọng, đúng thứ tự nguồn
`runCycle` vẫn theo. Hằng số cuối nguồn cũng nhích `.one → .so`, và doc của nó nay chép lại cú dời
này để lần sau không mất năm lượt nữa.

Ba lưới ghim ba mệnh đề: cửa phát việc CÓ ghép, CHỈ ghép khi để trống, và hằng số không còn trỏ
vào `.one`. Lưới cuối cố ý không ghim một chuỗi cụ thể — site đổi TLD định kỳ — chỉ ghim điều bất
biến: không được là tên miền ta đã biết chắc là chết.

**Bài học đắt nhất, ghi để đời sau đọc:** một cấu hình có UI, có lời báo thành công, và KHÔNG có
đường dây tới nơi dùng nó thì tệ hơn là không có cấu hình ấy — nó khiến người ta tin rằng việc đã
làm xong. Cả năm lượt vá trước đều đi tìm lỗi ở chỗ triệu chứng kêu to nhất (Cloudflare), trong
khi nguyên nhân nằm ở một sợi dây chưa bao giờ được nối.

Kèm theo: `npm run diagnose:cf` — công cụ sinh ra vì câu hỏi「chặn vì IP hay vì trình duyệt?」đã
không ai trả lời được suốt năm lượt. Nó phân biệt rõ ba trạng thái (vào được / màn kiểm tra / đứt
kết nối), vì gộp「đứt TLS」với「màn kiểm tra」chính là cách chẩn đoán sai chỗ.

---

## 1.3.21 — Gỡ màn kiểm tra GIỮA VÒNG, chỗ nó thật sự xuất hiện

Đo sản xuất ngay sau khi bật cờ ở 1.3.20, và số liệu bác một giả định của chính tôi:

```
19:08:27  Trang game dựng màn kiểm tra (Cloudflare) GIỮA VÒNG …
19:08:28  (lần nữa)
--- 25 phút qua: việc thuận=0 · lần chặn=2
```

**Không một dòng「Đã bấm ô kiểm tra」.** Cú bấm dựng ở 1.3.18 vẫn chưa từng chạy, dù cờ đã bật ở
1.3.20 — vì nó chỉ nằm trong vòng chờ của `ensureReady`, tức CỔNG ĐẦU VÒNG, còn màn kiểm tra thì
đến GIỮA VÒNG. Lượt 1.3.19 tôi cố ý hoãn chỗ ấy với lý lẽ「vòng sau cổng sẽ bắt được」; sản xuất
vừa chứng minh là không: cổng qua sạch (`phiên đăng nhập còn hiệu lực`), rồi mới bị chặn ở nhiệm
vụ đầu tiên. Cứ thế lặp, nên cú bấm vĩnh viễn không có cơ hội nào.

**Bản vá.** Engine nhận `clickTurnstile` **tiêm vào** thay vì tự biết cách bấm: nó không sở hữu
danh tính trình duyệt (việc của runCycle), và nhập thẳng `attemptTurnstileClick` từ runCycle.mjs
sẽ tạo vòng import. Gặp màn kiểm tra giữa vòng: bấm → hỏi lại trang tối đa 12 giây (nhịp 1,5s) →
qua được thì **chạy lại nhiệm vụ ấy và đi tiếp**; không qua mới ném `CycleBlocked` như cũ, kèm
câu「Đã thử bấm ô kiểm tra mà không qua」để lần đọc nhật ký sau phân biệt được hai cảnh.

**MỘT DEFECT DO REVIEW BẮT ĐƯỢC, không phải do lưới:** nhánh「gỡ được → chạy lại」dùng `continue`,
mà `continue` NHẢY QUA phép kiểm `attempt >= MAX_PAGE_RENDER_ATTEMPTS`. Một trang cứ dựng lại màn
kiểm tra sau mỗi cú bấm sẽ giữ khôi lỗi trong **vòng lặp vô tận** — mỗi vòng 25 giây chờ + 12
giây hỏi lại, ghế bị giữ mãi mà nhật ký không có dấu hiệu gì bất thường. Thêm trần
`MAX_CHALLENGE_CLEARS = 2`, và thêm ca thử giả lập đúng cái bẫy ấy (một `clickTurnstile` luôn
khai「gỡ được」trong khi trang vẫn là challenge).

Lưới `verify:challenge-abort` lên **16 phép kiểm**: thêm nhánh gỡ-được-thì-đi-tiếp (đúng một cú
bấm), nhánh chạm-trần-thì-dừng, và nhánh **cờ TẮT giữ nguyên nết 1.3.19** — kể cả việc lời báo
không được nhận vơ là đã thử bấm.

> Nói thẳng phần chưa biết: lưới chứng minh CƠ CHẾ (bấm, chờ, hỏi lại, dừng đúng lúc). Nó KHÔNG
> chứng minh Cloudflare chấp nhận cú bấm — chuyện đó chỉ sản xuất trả lời được, và câu trả lời sẽ
> nằm ngay trong Hoạt động ở dạng một trong hai dòng mới.

---

## 1.3.20 — Bật cú bấm Turnstile cho khôi lỗi tông môn, và bắt nó NÓI RA

Tông chủ báo「vẫn dính」. Bản vá 1.3.19 chạy đúng thiết kế — vòng dừng sau ~25 giây thay vì 16
phút và gọi đúng tên Cloudflare — nhưng nó chữa *lãng phí*, không chữa *bị chặn*. Lượt này đo
tiếp và tìm ra hai điều.

**1. Cú bấm Turnstile dựng ở 1.3.18 CHƯA TỪNG CHẠY.** Nó ship mặc định TẮT, và
`deploy/github/linh-su.yml` không hề đặt `WORKER_SOLVE_TURNSTILE` — nên bốn khôi lỗi tông môn
chưa một lần thử bấm. Cân nhắc hồi 1.3.18 (tắt mặc định vì「một cú bấm sai chỗ trên hạ tầng CHUNG
có thể làm Cloudflare nghi hơn」) nay đã đổi: đo 20/08/2026 thì **cả bốn khôi lỗi đều bị chặn,
`việc xong = 0` suốt ba giờ**. Không còn gì để mất. Bật ở WORKFLOW chứ không đổi mặc định trong
mã — máy nhà vẫn tự quyết.

**2. Bật một thứ KHÔNG ĐO ĐƯỢC thì bằng không.** Cú bấm chỉ ghi `log.debug`, mà `log.debug` đi
vào console của runner chứ **không** vào `job_events` — bật lên rồi cũng không ai biết nó có bấm
hay không, càng không biết bấm xong có qua không. Nên lượt này:

- cú bấm ĐẦU TIÊN của mỗi lượt ghé cổng nói đúng **một** dòng lên Hoạt động (vòng poll chạy mỗi
  2 giây — nói mỗi nhịp là rác);
- lời báo cuối kể **đã bấm mấy lần**: phân biệt「chưa từng thử」với「thử rồi mà vẫn không qua」—
  hai kết luận dẫn tới hai việc phải làm hoàn toàn khác nhau. Không bật cờ thì câu chữ y như cũ.

**Điều thứ ba, không sửa bằng mã được, nhưng là gốc của「vẫn dính」:** đo sổ điểm danh thì cả ba
máy nhà (`desktop-9jg1gme` 1.2.0, `pc-photo` 1.3.0, `desktop-br33ug2` 1.3.0) đều mang linh phù
**CÁ NHÂN** — chúng chỉ nhận đàn của chính chủ. Nên mọi đàn của thành viên khác **chỉ** khôi lỗi
tông môn phục vụ được, mà khôi lỗi tông môn thì nằm trọn trên IP trung tâm dữ liệu của GitHub
Actions — thứ Cloudflare chặn. Ba máy IP dân dụng đứng không suốt ba giờ trong lúc bốn máy
datacenter đâm đầu vào tường.

Đường ra không nằm ở mã: chạy **một worker mang `WORKER_TOKEN` tông môn trên máy nhà** là có ngay
IP dân dụng phục vụ mọi đàn (token quyết định vai trò — xem đầu `scripts/worker.mjs`). Cái giá
phải cân: token ấy là chìa toàn cục, đặt lên máy nhà là một quyết định của tông chủ, không phải
của tôi. Và ba máy ấy còn đang chạy bản quá cũ (1.2.0/1.3.0) — thiếu cả bản vá client hints
(1.3.14) lẫn phép dừng sớm (1.3.19).

---

## 1.3.19 — Bị chặn ở cổng thì DỪNG NGAY, thay vì mười ba nhiệm vụ cùng đâm vào một bức tường

Tông chủ báo「vẫn lỗi」kèm ảnh, và đoán là cần nâng chờ trang từ 25s lên. Đo trước khi sửa, và số
liệu **bác giả thuyết ấy** — đây là chỗ đáng ghi nhất của lượt này.

**Bằng chứng, cùng MỘT đàn (`3ea5ccf0`), cùng một khôi lỗi, cùng một tài khoản:**

| giờ | cảnh |
|---|---|
| 05:10 | vòng KHOẺ — mỗi nhiệm vụ **~9 giây**, không một lượt treo |
| 14:18 | vòng CHẶN — mọi trang câm, mỗi lượt **đúng 25s**, 3 lượt mỗi nhiệm vụ |
| 14:51 | vòng CHẶN — engine gọi **đích danh**「màn kiểm tra (Cloudflare)」|
| 15:23 | lại câm | 
| 15:56 | lại đích danh Cloudflare |

Hai loại vòng chặn ấy **là cùng một sự kiện**, chỉ khác ở chỗ cổng đầu vòng có bắt được màn kiểm
tra trên TRANG CHỦ hay không. Khi không bắt được, cổng báo「phiên đăng nhập còn hiệu lực」rồi thả
cả vòng vào mười ba nhiệm vụ, mỗi nhiệm vụ tự chứng minh lại đúng một điều.

Nên **25s không phải chỗ thắt**: một vòng khoẻ chỉ cần ~9 giây cho cả navigate + render + đọc,
tức 25s đã rộng gấp ba. Còn khi bị chặn thì trang KHÔNG BAO GIỜ dựng — nâng lên 60s chỉ biến một
vòng chết 16 phút thành một vòng chết 39 phút, và giữ ghế khôi lỗi suốt chừng ấy.

**Bản vá.** `CycleBlocked` (engine.mjs) — một kiểu lỗi nói về CẢ VÒNG, cùng lối `QuestAborted`.
Khi một bước `waitForSelector` gục, trước khi tốn lượt thử lại thứ hai, engine **hỏi lại xem đó
có còn là trang game không** (`readinessProbe`, phép đọc sẵn có). Gặp màn kiểm tra thì ném
`CycleBlocked`; `runCycle` bắt, nói đúng tên nguyên nhân, nhả ghế và hẹn vòng sau theo nhịp
thường.

Ba điều cố ý giữ nguyên: (1) probe **chỉ chạy trên đường hỏng** — đường khoẻ không tốn một mili
giây nào; (2) probe hỏng hoặc trả `undefined` thì coi như không có màn kiểm tra — một phép chẩn
đoán không bao giờ được tự nó giết một vòng chạy; (3) trang hỏng THẬT (không màn kiểm tra) vẫn
thử đủ 3 lượt như cũ.

**Một cái bẫy do chính lưới bắt được:** bản đầu ném `CycleBlocked` từ trong `runCustomSteps`,
nhưng `engine.run` có một `catch` gói mọi lỗi thành outcome `failed` — chỉ `QuestAborted` được
xuyên qua. Thế là lệnh dừng bị nuốt thành một dòng nhật ký, và mười hai nhiệm vụ sau vẫn lần lượt
đâm vào đúng bức tường ấy. Lưới đỏ ngay ca đầu; đã cho `CycleBlocked` xuyên qua cùng lối.

Lưới mới: `npm run verify:challenge-abort` — 9 phép kiểm trên engine THẬT + Chromium THẬT, ba
fixture: trang challenge (phải dừng sau ĐÚNG một lượt tải, và lời báo phải gọi tên Cloudflare chứ
không đổ cho `.nv-quest`), trang CHẬM 1,2s (không được nhầm là bị chặn), và trang hỏng thật (vẫn
thử đủ 3 lượt — nết cũ không đổi).

---

## 1.3.18 — Tự bấm ô Turnstile khi vấp màn Cloudflare (cách 2, tắt mặc định)

Tông chủ chọn「cách 2」sau khi cân nhắc: chín khôi lỗi đều SỐNG, đúng bản mới, mà vòng nào cũng
`0 thuận` vì trang game dựng màn Cloudflare「Just a moment」và IP trung tâm dữ liệu không qua nổi.

**Vì sao KHÔNG mượn được repo solver.** Cả `Turnstile-Solver` (harvest token) lẫn
`cloudflare-bypass-2026` (SeleniumBase UC) đều solve ở MỘT NƠI rồi trả token/cf_clearance để dùng
chỗ khác. Không dùng được cho ta: `cf_clearance` bị Cloudflare khoá theo **IP + User-Agent + dấu
tay TLS**, nên token giải ở IP khác (hoặc bằng Python/Selenium — khác TLS với Node/Playwright của
worker) là vô hiệu ngay khi worker dùng. Đường duy nhất đúng kiến trúc: để CHÍNH browser của
worker bấm ô Turnstile, cùng phiên, cùng IP.

**Bản vá.** `attemptTurnstileClick` (runCycle.mjs) tìm iframe `challenges.cloudflare.com`, tính
toạ độ ô tick (`turnstileCheckboxPoint` — thuần, kiểm được), di chuột một quãng ngắn rồi bấm qua
toạ độ trang (xuyên được iframe khác gốc). Best-effort: không bao giờ ném, trả `{ clicked, note }`.
Gọi trong vòng chờ của `ensureReady`, nhiều nhất 2 lần mỗi màn, cách nhau 6s — màn managed
non-interactive không có ô thì `clicked=false`, ghi Debug rồi chờ tiếp như cũ.

**TẮT mặc định (`WORKER_SOLVE_TURNSTILE=1` để bật).** Chưa đo được với Cloudflare thật, và một cú
bấm sai chỗ trên hạ tầng CHUNG (nhiều đàn của người khác trên cùng worker) có thể làm Cloudflare
nghi hơn. Đáng bật nhất cho máy **IP dân dụng** — nơi nó có cửa ăn thua.

**Hai giới hạn nói thẳng:** (1) chỉ giúp màn Turnstile *tương tác*; (2) **không chữa gốc IP** —
một IP đã bị đánh dấu thì bấm kiểu gì cũng bị phát lại màn kiểm tra, đường chữa gốc là proxy dân
dụng. Lưới `verify:turnstile` (10 phép kiểm, Chromium thật + fixture iframe) đo được CƠ CHẾ — tìm
iframe, tính toạ độ, cú bấm rơi đúng vùng ô tick — nhưng KHÔNG đo được liệu Cloudflare có chấp
nhận, vì không dựng lại được màn ấy từ máy.

---

## 1.3.15 — Dính chân: một đàn ở lại với một khôi lỗi, thay vì đi tuần mười cái IP

Tông chủ, sau bản vá client hints: *"vẫn bị CF phát hiện nếu 1 tk chạy ở nhiều IP khác nhau cùng
lúc"*, kèm ảnh Turnstile「Xác minh bạn là con người」của `hoathinh3d.so`.

**Đo trước khi sửa** (`job_events`, 6 giờ gần nhất):

| tài khoản | số vòng | số khôi lỗi khác nhau |
|---|---|---|
| `fptshop` | 39 | **10** |
| `long01` | 41 | **10** |
| `vinhhades` | 8 | 7 |
| `gaga` | 11 | 7 |

Mỗi khôi lỗi là một IP khác — runner GitHub đổi IP mỗi lượt chạy — nên với Cloudflare thì đó
không phải mười lượt khách, mà là **một phiên đăng nhập nhảy qua mười địa chỉ trong một buổi
sáng**. `cf_clearance` gắn chặt với IP đã giải nó, nên mỗi cú nhảy là một lần trình diện từ một
địa chỉ chưa từng qua cửa: một màn Turnstile mới, và lần này là loại phải bấm.

Nguyên nhân nằm ở chính bộ cân tải luân phiên (0027): nó trải việc đều theo TỪNG VÒNG — đúng
điều nó sinh ra để làm, và cũng chính là thứ đẩy một tài khoản đi tuần khắp đội máy.

**Luật mới thêm một nấc TRƯỚC luân phiên** (`preferredRunner` trong `services/dispatch.ts`): đàn
nào đã có khôi lỗi chạy nó thì trả về đúng khôi lỗi ấy — **miễn là** nó còn trực, còn ghế, và vẫn
đủ tư cách. Ba điều kiện ấy là toàn bộ cái van an toàn, và cả ba đều có ca kiểm riêng.

**Dính chân là ƯU TIÊN, không phải sợi xích.** Bốn đường thoát, mỗi đường một ca:

- chủ cũ **vắng mặt** → đàn về luân phiên ngay, không chờ một giây nào;
- chủ cũ **hết ghế** → cũng ngay, và đây là đánh đổi có chủ ý: chờ một ghế trống có thể mất vài
  phút (trọn một vòng chạy), đắt hơn hẳn cái lợi của việc ở lại đúng IP;
- chủ cũ **không còn trong sổ** (đã bị gỡ) → về luân phiên;
- **van chống đói** (20 giây, có sẵn từ 0027) vẫn thắng tất cả — đàn quá hạn thì ai đủ tư cách
  cũng nhận được, dính chân thôi giữ chỗ.

Và dính chân **đi trước luân phiên cho chính chủ cũ**: nó không phải chờ tới lượt để nhận lại đàn
của mình. Thiếu vế này thì mỗi vòng lại là một cuộc đua mới, tức lại nhảy IP — đúng cái vừa vá.

**Cột thứ hai, không dùng lại `worker_id`** (migration `0029`): `worker_id` cố ý bị xoá về null
lúc đàn quay lại hàng chờ (0027) để bảng Hàng Đợi thôi vẽ ra một sự phân công không có thật. Phép
dính chân thì cần đúng cái ký ức ấy sống qua quãng cooldown, nên `last_worker_id` chỉ để NHỚ.
Migration điền sẵn từ `worker_id` cho những đàn đang chạy; đàn đang nghỉ vốn đã null nên không có
gì để chép, và null mang đúng nghĩa「chưa từng chạy, không ưu ái ai」.

`verify:dispatch`: **46 phép kiểm** (35 cũ + 11 ca dính chân), tất cả xanh · `tsc` sạch ·
`typecheck:scripts` đỏ đúng bốn tệp nợ cũ.

**Điều KHÔNG hứa:** đây chữa cảnh một tài khoản đi vòng quanh đội máy theo THỜI GIAN. Nếu đạo hữu
tự mở trang game ở nhà trong lúc khôi lỗi đang chạy chính tài khoản ấy thì vẫn là hai IP cùng lúc,
và không dòng mã nào ngăn được — đó là hai người dùng thật của cùng một phiên.

---

## 1.3.14 — Chromium thôi tự khai「HeadlessChrome」với Cloudflare

Tông chủ: *"fix lỗi chromium ở các khôi lỗi đang bị CF đánh captcha"*. Sổ `job_events` hôm nay có
đúng cảnh ấy — ba lượt chạy chết ở dòng「Màn kiểm tra (Cloudflare) của trang game không tự qua」—
và chỗ rò nằm ở nửa mà `userAgent` **không với tới được**.

**Đè `userAgent` chỉ sửa được một nửa danh tính.** Nó rewrite header `User-Agent` và
`navigator.userAgent`. Bộ **client hints** — `Sec-CH-UA`, `Sec-CH-UA-Full-Version-List`,
`navigator.userAgentData` — do CHÍNH BINARY tự khai và không đi theo phép đè ấy. Đo trên VM ngày
19/08/2026, đúng cấu hình khôi lỗi đang chạy:

```
user-agent : … Chrome/151.0.0.0 Safari/537.36            ← thứ ta đè
sec-ch-ua  : "Not=A?Brand";v="99", "HeadlessChrome";v="151", "Chromium";v="151"
```

Hai dòng nói hai chuyện khác nhau, và dòng thứ hai còn tự xưng là trình duyệt không đầu.
Cloudflare đối chiếu đúng cặp ấy. Chú thích cũ trong `runCycle.mjs` đã lo về chính phép đối chiếu
này và ghim số hiệu「151」cho khớp — nhưng nó chỉ khớp được phần SỐ, còn phần THƯƠNG HIỆU thì vẫn
là lời tự thú, nằm nguyên đó từ đầu.

**Chữa bằng CDP** `Emulation.setUserAgentOverride`, cửa duy nhất Chromium mở cho client hints. Ba
luật giữ nó khỏi thành một dấu vân tay tự chế:

1. **Mọi con số đọc từ chính binary** (`Browser.getVersion`) — hết ghim tay. Cái ghim「151」từng là
   một quả bom hẹn giờ: nâng playwright là nó lệch mà không ai thấy. Nay UA, client hints và
   binary không thể lệch nhau nữa vì cả ba lấy từ một nguồn.
2. **Chỉ thay đúng chữ「HeadlessChrome」thành「Google Chrome」**, giữ nguyên brand GREASE và
   「Chromium」của chính bản dựng ấy. Bịa cả danh sách là dựng một dấu vân tay không tồn tại ngoài
   đời — dễ nhận ra hơn cả cái nó định giấu.
3. **Hỏng thì KÊU rồi đi tiếp.** Không có phép đè, lượt chạy vẫn chạy (và trước hôm nay nó vẫn
   chạy như thế) — chỉ dễ ăn captcha hơn. Ném ở đây là đổi một cái bất lợi lấy một lượt chết hẳn.

Phiên CDP cố ý **không** `detach()`: phép đè sống theo phiên, gỡ phiên là trả trang về lời tự thú
cũ. Nó tự tan khi trang đóng.

**Đo được, trước và sau** (`verify:browser-fingerprint`, máy chủ nội bộ, không chạm mạng — vì
`127.0.0.1` là secure context nên client hints vẫn được gửi đủ):

```
sau : "Not=A?Brand";v="99", "Google Chrome";v="151", "Chromium";v="151"
      user-agent … Chrome/151.0.0.0 …    ← UA · hints · binary cùng một số hiệu
```

12 phép kiểm, gồm cả ca「UA, client hints và binary phải cùng số hiệu」— thứ sẽ đỏ ở lượt nâng
playwright sau này, đúng chỗ cái ghim cũ từng trôi lặng lẽ.

**Bản PC nhận cùng bản vá** (`jarvis-hh3d-pc@fa5276f`), và ở đó vết thương còn sâu hơn: UA ghim
`Chrome/131` trong khi Microsoft.Playwright 1.61.0 ship **Chromium 149.0.7827.55** — lệch 18 đời.
Đo trên chính bản Chromium ấy bằng đúng khối mã đã port: `sec-ch-ua` nay khai
`"Google Chrome";v="149"` khớp UA `Chrome/149.0.0.0`. Bản desktop còn áp phép đè cho **cả tab do
site mở lẫn tab worker tự mở** — phép đè là của từng target, một tab bỏ sót là một tab đi khai
HeadlessChrome trong khi tab chính thì không.

**Điều KHÔNG hứa:** đây là gỡ một tín hiệu bot **chắc chắn** đang tự phát ra, không phải một lời
hứa hết captcha. Danh tiếng IP (khôi lỗi GitHub chạy trên dải IP trung tâm dữ liệu) là một yếu tố
lớn hơn và nằm ngoài tầm mã nguồn. Đo thử ngay lúc vá từ IP của VM thì trang **không** dựng màn
kiểm tra cho cả bản cũ lẫn bản mới, nên lượt vá này **chưa tái hiện được** cảnh captcha để chứng
minh kết cục — thứ chứng minh được là tín hiệu đã tắt. Một dấu hiệu ủng hộ: máy nhà của một đạo hữu
(IP dân cư, không phải trung tâm dữ liệu) cũng ăn màn kiểm tra hôm nay, tức dấu vân tay có phần của
nó trong đó.

---

## 1.3.13 — Hỷ Sự Đường có bản VIP (schema hồ sơ 71)

Tông chủ chốt: chép flow Hỷ Sự Đường từ hạng thường sang cho hạng VIP. Và chép ở đây nghĩa là
**dùng lại**, không phải nhân bản: `WeddingHallFree(L)` thành `WeddingHall(L, requiresVip)`,
hai lượt gọi, đúng khuôn mọi cặp sinh đôi khác trong tệp (Hoang Vực, Khoáng Mạch, Mê Cung,
Luyện Đan). Hai bản khác nhau ĐÚNG hai trường: `Id` và `RequiresVip`.

**Vì sao một bộ bước phục vụ được cả hai hạng** — điều này KHÔNG đúng với mọi quest, nên phải
nói rõ: cả đường đi của Hỷ Sự Đường đều nằm trên trang chung. Sảnh treo trên `/tien-duyen`,
phòng cưới là `/hong-nhan` và `/phong-cuoi`; không trang nào có nhánh riêng cho hạng, không
selector nào trong bộ bước hỏi tới hạng. Ba quest cùng mục tiêu mà dùng selector khác nhau
giữa hai hạng (Điểm Danh, Phúc Lợi, Thí Luyện) là lý do `questsForAccount` tồn tại — cặp sinh
đôi ở đây sinh ra vì cái cửa chia việc ấy, chứ không vì hai trang khác nhau.

**Một khác biệt đã đo được nhưng chưa có bản ghi**, ghi ra để khỏi phát hiện lại: thân trả lời
`show_all_wedding` mang `is_vip` và `show_auto_blessing` — bản ghi 18/08 quay trên tài khoản
thường nên cả hai đều `false`. Nếu site vẽ thêm nút chúc-tự-động cho VIP thì bộ bước này không
biết dùng: nó vẫn đi từng phòng, tức CHẬM HƠN chứ không sai. Muốn dạy nó phải có bản ghi trên
tài khoản VIP; đừng đoán markup của cái nút ấy.

**`FREE_ONLY_QUESTS` đã gỡ.** Hỷ Sự Đường là thành viên cuối cùng của khái niệm「nhiệm vụ chỉ
hạng thường」; giữ lại một mảng rỗng cùng hai chỗ spread không bao giờ spread gì là mã chết.
Luật nó canh thì vẫn còn giá trị nên được chép vào doc của `FREE_QUESTS`: một khoá chỉ được vào
`SIMPLE_QUESTS` khi hồ sơ CÓ bản VIP để chạy, bằng không ô tick ở tab VIP là lời hứa suông.

Lưới: năm phép kiểm mới — đủ cặp và đúng hạng mỗi bản; hai khối khác nhau đúng hai trường (kể
cả `note`); hai bản cùng TÊN, vì lớp dịch cấu hình tìm quest theo tên nên lệch tên là cách im
lặng nhất để một tài khoản VIP bật mà không có gì chạy; một công tắc `hySuDuong` bật cả hai;
và `questsForAccount` phát đúng một bản cho mỗi hạng, không tài khoản nào chạy cả hai.

---

## 1.3.12 — Nhật ký của đàn thôi hiện đôi

Tông chủ chụp lại hai dòng liền nhau, cùng giây `16:49:38`:

```
Quest:Mê Cung: đã đủ huyền tinh hôm nay
Mê Cung: đã đủ huyền tinh hôm nay
```

Soi ra **HAI** nguồn chứ không phải một, và cả hai đều tất định. Đo trên `job_events` thật của ba
ngày gần nhất (7.490 dòng, trong đó 2.031 mang tiền tố `Quest:`):

**Lớp 1 — 323 đôi, trải 11 nhiệm vụ.** `stopIf` khớp thì `engine.mjs` kể lý do dừng ở mức info
(`Quest:<tên>: <lý do>`), rồi chính `stopReason` ấy đi tiếp vào `result.message` và `OUTCOME_TEXT`
của `runCycle` kể lại y hệt (`<tên>: <lý do>`). Hai dòng khác nhau đúng tiền tố `Quest:` của
scope. Đo được cách nhau **3ms** — và vì cả hai đều là POST bắn-rồi-quên nên thứ tự còn đảo qua
đảo lại giữa các lượt, khiến một lỗi trông như hai.

**Lớp 2 — 414 dòng.** Từ schema 45 mỗi tên nhiệm vụ là một CẶP flow VIP/thường dùng chung cấu
hình, nên mọi vòng dịch trong `profileForConfig` chạy hai lượt và `setOption` kể lại hai lần:
`Option 'kickIdle' của「Mê Cung」nhận giá trị tự nhập: '20'.` × 2, cách nhau **156ms**.

**Chữa ở NGUỒN, không lọc ở chỗ hiển thị — và đây là phần đáng ghi nhất.** Một phép lọc
「hai dòng giống nhau trong N giây thì bỏ một」nghe gọn hơn nhiều, nhưng nó quét luôn một lớp thứ
ba mà ta KHÔNG được mất: `Quest:Khoáng Mạch: Đang ở đúng mỏ «Hỗn Độn»` lặp lại là hai VÒNG CHẠY
khác nhau (đo được cách nhau 8 phút), và vòng `repeat` kể lại sau một cú tải lại trang là lời khai
ĐÚNG rằng nhiệm vụ đã được thử hai lần. Lọc theo thời gian không phân biệt nổi「nói hai lần」với
「xảy ra hai lần」; sửa ở nguồn thì không phải phân biệt.

- **`engine.mjs`**: gỡ `log.info(scope, state.stopReason)` ở nhánh `stopIf`. Lý do dừng vẫn tới tay
  người đọc — người kể nay là vòng chạy, và dòng của nó sạch hơn (không tiền tố `Quest:`) lẫn đúng
  khuôn với mọi nhiệm vụ khác. Ngả `onCooldown` còn gộp được đồng hồ vào cùng một dòng:
  `Mê Cung: đang chờ — còn 2h 5m (đã đủ huyền tinh hôm nay)`.
- **`profile.mjs`**: `profileForConfig` lọc trùng ngay tại CỬA RA (một `Set` bọc lấy hàm `say` của
  người gọi), chứ không lọc ở từng vòng dịch. Đặt ở cửa ra vì hai lẽ: người gọi nào cũng khỏi tự
  lọc, và một vòng dịch thêm sau này không kéo cái lỗi ấy sống lại. Lọc được mà KHÔNG mất gì, vì
  tên nhiệm vụ nằm sẵn trong mọi câu — trùng chữ nghĩa là trùng cả nhiệm vụ lẫn option.

**Một lưới cũ đang bám đúng dòng vừa gỡ, và nó nói lên vì sao dòng ấy từng tồn tại.** Chốt
「nhật ký kể lý do trần, không lộ từ ngữ của script」(sinh từ ảnh 05/08) đọc `infos` để chắc rằng
người đọc thấy「đã tế lễ hôm nay」chứ không phải「stopIf khớp」. Ý định ấy còn nguyên giá trị — chỉ
là nó phải hỏi ĐÚNG CHỖ. Nay nó hỏi `result.message`, hợp đồng thật của engine; nửa canh
「không lộ stopIf/repeat/until」giữ y nguyên. Đây là chỗ dễ sa vào việc sửa lưới cho vừa mã: phân
biệt nằm ở chỗ ý định được giữ, chỉ đổi nhân chứng.

Thêm ba chốt canh chính cái lỗi này: engine KHÔNG được tự kể lý do dừng; một câu dịch phải ra đúng
một lần dù nhiệm vụ có cặp flow; và không câu dịch nào được kể hai lần.

**Kiểm chứng.** `npm run smoke` **440 thuận, 0 nghịch** (bốn chốt liên quan đều xanh, trong đó chốt「engine KHÔNG tự kể lý do dừng」chạy qua trình duyệt thật trên nhiệm vụ Tế Lễ). Đo trực tiếp lớp 2 trước/sau trên cùng
một cấu hình: **10 dòng (5 bản sao) → 5 dòng, 0 bản sao**. Và một phép so sâu 24 ca cấu hình giữa
`profileForConfig` cũ và mới: hồ sơ trả về **giống hệt** — phép lọc không chạm gì tới việc dịch,
cả hai twin vẫn nhận đủ option. `npx tsc --noEmit` sạch; `typecheck:scripts` đỏ đúng bốn tệp nợ cũ.

Hai lưới đang đỏ SẴN, không liên quan bản vá này (phép so sâu ở trên là bằng chứng): `verify:maze-cap`
đòi vòng ngoài 6 lượt trong khi hồ sơ nay khai 18, và `verify:phu-daily` đòi chuỗi「doat thanh cong」
mà `ca2cd48` đã đổi sang nghe xác nhận ở ngả mạng.

---

## 1.3.11 — Từ điển tên kho: 38 chữ → 465 chữ

Tông chủ: *"random ít tên quá dẫn tới dễ trùng nhiều"*. Đúng, và chỗ nó trùng không phải chỗ dễ
đoán nhất — nên ghi lại cho rõ **cái gì hỏng và cái gì thì không**.

**Không hỏng:** tên trùng khít. Đuôi 4 hex vốn đã lo việc ấy — 360 cặp × 65536 ≈ 23,6 triệu, nên
một cú đụng độ thật là chuyện của thần thoại.

**Hỏng:** **giống mặt nhau**. Cả cú đổi sang tên ngẫu nhiên ngày 17/08 sinh ra để mỗi kho đứng một
mình, mà 20 từ đầu × 18 từ đuôi thì chín kho gần như chắc chắn có mấy cái chung một nửa. Sổ ngày
19/08 đo được đúng thế: `vellum-loom-ee60` và `vellum-loom-bd35` trùng **cả cặp**, `amber-bridge` /
`amber-render` chung từ đầu, `jade-pier` / `garnet-pier` chung từ đuôi. Ba cái tên như vậy nằm trên
ba tài khoản khác nhau vẫn nhận ra nhau bằng mắt thường — tức cái đàn vẫn lộ, chỉ là lộ chậm hơn.

Nay **221 từ đầu × 244 từ đuôi = 53.924 cặp**, và đây là con số đo được chứ không phải ước:

| với 9 kho | 20 × 18 = 360 | 221 × 244 = 53.924 |
|---|---|---|
| trùng cả cặp | 9,59% | **0,07%** |
| chung từ đầu | 88,10% | **15,21%** |
| với 50 kho, trùng cặp | 97,19% | **2,25%** |
| trần cả tên (× 65536) | 23,6 triệu | **3,53 tỉ** |

Chạy 200.000 lượt rút thử 9 kho bằng chính `randomSoftwareName`: trùng cặp ở **0,06%** số lượt —
khớp với lý thuyết. Con số「chung từ đầu」vẫn còn 15%: đó là trần của 221 từ, và nới tiếp thì lợi
giảm dần, nên dừng ở đây là có chủ ý chứ không phải quên.

**Cái giá của một cú trùng, thứ khiến việc này đáng làm hơn vẻ ngoài của nó:** phép soát trùng
`WORKER_ID` bên `newGithubStation.mts` đứng **SAU** lượt dựng kho, nên một cú đụng để lại một **kho
công khai mồ côi** trên GitHub, phải vào xoá tay. Đó là lý do lời giải là nới rổ từ chứ không phải
thêm một vòng rút-lại ở cửa ấy.

Ba luật mới do lưới canh, mỗi luật chống một kiểu hỏng riêng: mỗi từ chỉ `a-z` và dài 3–10 (một
dấu gạch lọt vào là `GENERATED_NAME_SHAPE` thôi khớp chính cái tên ta vừa sinh, tức lượt XOÁ mất
bộ lọc khoanh vùng); không từ nào chép hai lần trong một rổ (một từ được rút với xác suất gấp đôi
là thứ không ai thấy khi đọc mảng); và **hai rổ không giao nhau** (`prism-prism-4f2a` đọc lên là
biết ngay có máy sinh ra nó). Sàn 150 từ mỗi rổ + 20.000 cặp cũng vào lưới, thay cho sàn 10 cũ —
sàn ấy chỉ chống được cảnh「ai đó xoá gần hết rổ」, không chống được cái hỏng thật.

`verify:khoiloi-naming`: **502 phép kiểm**, tất cả xanh — trong đó 465 phép soi từng từ một trong
hai rổ trước danh sách cấm mười một chữ. Kho và khôi lỗi đang chạy giữ nguyên tên; luật chỉ áp cho
tên sinh ra từ hôm nay.

---

## 1.3.10 — `github:revive`: dựng dậy khôi lỗi đã chết đứng, không chờ hết bốn giờ

Tông chủ gửi ảnh tab Khôi Lỗi 19/08/2026: năm khôi lỗi「đang trực」ở bản 1.3.9, bốn cái khác xám
ngắt kèm「vắng 1 giờ 37 phút」và đứng nguyên ở bản 1.3.6. Lượt Actions của chúng vẫn còn đó —
runner bên trong đã chết (hết RAM, đứt mạng, GitHub cắt ngang) mà lượt chạy thì chưa kết thúc, nên
`schedule` không phát lượt mới và bốn cái ghế ấy nằm chết tới bốn giờ.

**Vì sao `--restart` không chữa được cảnh này** — và đây là lý do lệnh mới đáng tồn tại chứ không
phải một cờ nữa: hai bên hỏi hai câu khác nhau, bằng hai loại bằng chứng khác nhau.

| | câu hỏi | bằng chứng | chừa ai |
|---|---|---|---|
| `deploy --restart` | lượt này có mang MÃ CŨ không | `head_sha` | khôi lỗi đang giữ đàn |
| `github:revive` | khôi lỗi này còn SỐNG không | sổ điểm danh | khôi lỗi đang trực |

Một runner đã ngừng gõ cửa là một cái xác còn chiếm ghế — dù nó đang chạy đúng bản mới nhất, nên
phép so `head_sha` không nhìn thấy nó. Ngược lại, `revive` không quan tâm mã cũ hay mới; nó chỉ
hỏi sổ điểm danh.

**Nó KHÔNG hỏi `heldJobs`, và đó là chủ ý.** Nghe liều nhưng ngược lại: một khôi lỗi im quá
`STALE_AFTER_MS` (3 phút) đã bị `reapStaleJobs` tước sạch đàn từ lâu, nên tới lúc ngưỡng mặc định
(10 phút) chạm tới thì không còn đàn nào để cắt. **Hàng rào thật là NGƯỠNG**, và nó rộng có lý do:
10 phút = 20 lần cửa sổ「vắng mặt」30 giây của sổ điểm danh, đủ cho một lượt bàn giao giữa hai lượt
Actions hay một nhịp mạng xấu. Khôi lỗi gõ cửa mỗi 5 giây thì không đời nào lọt vào danh sách.

**Lượt ĐANG XẾP HÀNG không bị cắt.** `cancel-in-progress: false` giữ đúng một-chạy-một-chờ, nên
lượt đang chờ chính là thứ sắp hồi sinh khôi lỗi ấy — cắt nó rồi phát lại một lượt y hệt là tự làm
chậm mình. Cùng lẽ ấy: đã có lượt chờ thì KHÔNG phát thêm.

Ba chi tiết nhỏ mà thiếu là hỏng: `WORKER_ID` đọc theo luật cũ (sổ trước, tệp workflow sau — đoán
bừa ở đây là đọc sổ điểm danh của một khôi lỗi KHÁC rồi cắt nhầm lượt); nhánh để `dispatch` **hỏi
GitHub** (`default_branch`) chứ không đoán là `main`; và sổ điểm danh chỉ lấy dòng `user_id is
null` — máy nhà của đạo hữu không do lệnh này dựng lên.

Lệnh này **không đẩy một byte mã nào**. Muốn vừa hồi sinh vừa nâng bản thì `github:deploy
--restart` trước, `github:revive` sau.

Cửa bấm đúp: `revive-github-khoiloi.bat` (xem trước → hỏi → làm thật, cùng khuôn với
`force-github-khoiloi.bat`). Lưới: `verify:github-deploy` thêm mục 6b — 13 khẳng định thuần cho
`reviewRevive`, gồm cả hai ca biên ngưỡng, ca「chưa từng điểm danh」và ca「đã có lượt xếp hàng」
— 91 phép kiểm, tất cả xanh.

---

## 1.3.9 — Hỷ Sự Đường khai hồng bao ở CẢ phòng Đạo Lữ (schema hồ sơ 70)

Bản ghi `hy-su-duong-20260819-110345`, kèm lời dặn của tông chủ nằm ngay trong `steps.json`:
「check phòng cưới loại đạo lữ nào mà có Trạng thái lì xì: Đã phát lì xì nhé, sau đó bấm vào chúc
ngay để vào phòng đó nhận lì xì」→「sau khi vào phòng bấm mở lì xì」.

Cụm hồng bao của schema 69 chỉ biết bộ id **`#hn*`** của phòng Hồng Nhan. Phòng **Đạo Lữ**
(`/phong-cuoi`) dùng bộ id TRẦN — `#liXiModal` · `#openButton` · `#closeButton`, thiệp thưởng là
`#rewardReveal > #rewardItem` với `.lixi-reward-name` / `.lixi-reward-amount`. Nên flow vào tới
phòng, đứng nhìn cái khay, rồi đi ra: hồng bao hết hạn theo tiệc mà mọi dòng nhật ký vẫn xanh.

**Mọi thứ khác trùng khít giữa hai họ phòng** — khay mở sẵn che kín trang, nút khai nhận
`display:none` ngay khi máy chủ nhận, thiệp lật ra tên + số lượng, và CÙNG một endpoint
(`POST /wp-json/hh3d/v1/action`, `action=hh3d_receive_li_xi`, `wedding_room_id`; bản ghi đo được
41 Tiên Ngọc). Nên bản vá là một phép **hợp selector**, không phải một nhánh thứ hai: thêm một họ
id nữa sau này chỉ tốn một dấu phẩy.

Cửa vào không phải đụng một dòng: nó vẫn là lời hứa của danh sách
(`.wedding-now-li-xi-available`「🧧 Có lì xì chưa mở!」), và bản ghi cho thấy dòng ấy nằm trên mục
Đạo Lữ y hệt mục Hồng Nhan.

Sửa kèm một ghi chú SAI trong nguồn: điều 3 của khối tài liệu Hỷ Sự khai `.lixi-envelope` 「chỉ là CSS bên Đạo Lữ」— probes của bản ghi này đo được nó là một `<div>` 81×81 có thật trong
khay. Nó vẫn không phải cái để bấm, nhưng lý do thì khác hẳn, và lượt đo 11/08 sai vì rơi vào một
phòng không có hồng bao nên khay chưa được dựng.

Fixture nay dựng khay Đạo Lữ chép từ `dom/10-load.html` + `dom/12-click.html`, giữ đúng ba chỗ
khác biệt (bộ id trần · khay `.active` ngay từ lúc trang vẽ xong, không có nhịp 1,2 giây · có
`.lixi-envelope` thật), và định tuyến phòng trong fixture nay chọn theo HỌ PHÒNG thay vì theo
`preBlessed`.

## 1.3.8 — Tab Khôi lỗi mở cho mọi đạo hữu, và tên máy hiện ở tab Hàng đợi

Tông chủ ra lệnh 19/08/2026: môn đồ thường từ nay thấy danh sách khôi lỗi **giống hệt** bậc trị
sự, và tab Hàng đợi hiện luôn tên máy đang cầm mỗi đàn — nhưng **không** được thấy nút Dừng.

**Đây là một ranh giới được DỊCH có chủ ý, không phải một chỗ rò rỉ**, nên nó được ghi lại đúng
lối mà cú đổi phía của tên nhiệm vụ ngày 08/08 đã ghi. Luật cũ (12/08–19/08): id khôi lỗi tông
môn chỉ bậc trị sự thấy, môn đồ thường nhận MỘT dòng gộp「có ai đó đang trực」, với lập luận rằng
id một tiến trình tông môn là chi tiết vận hành (máy nào, trạm nào) mà môn đồ không dùng được vào
việc gì, còn tông môn thì hở ra hình dạng hạ tầng của mình. Lập luận ấy bị bác vì một lẽ khác:
đây là hạ tầng **của chung**, cả tông môn đang xếp hàng chờ nó, nên「đàn của tôi đang nằm trong
tay tiến trình nào」là một phần của chính câu hỏi trang này sinh ra để trả lời.

**Cái KHÔNG dịch, và đó mới là phần phải canh:**

- **Khôi lỗi RIÊNG của người khác** vẫn không bao giờ đi xuống dây — không id trong sổ, không id
  trên dòng đàn, kể cả với bậc trị sự. Máy ở nhà người ta không phải hạ tầng của tông môn.
- **Nút Dừng / Khai hộ** vẫn nằm sau `job.force_stop` / `job.force_start` (Thái thượng trưởng lão
  trở lên), gác ở `forceStopJobAction` chứ không ở giao diện. `verify:permissions` đóng đinh ma
  trận ấy: `de-tu` và `chuong-mon` KHÔNG có. **Thấy không phải là được chạm.**

**Không dòng giao diện nào phải sửa** — và đó là bằng chứng cho một quyết định cũ đã đúng: cả
`QueueBoard` lẫn `describeAssignment` vốn không hỏi quyền, chúng chỉ vẽ thứ service đưa. Nên cú
dịch này gọn trong hai chỗ: bỏ tham số `detailed` của `getWorkerRoster`, và bỏ `canInspectSect`
khỏi `visibleWorkerId`. `hasPermission` rời khỏi `services/queue.ts` hoàn toàn, và `QueueViewer`
teo lại còn `{ id }` — một trường không ai đọc là một lời hứa suông về việc có phép gác.

Dòng GỘP (`id: null`) không bị xoá: nó còn đúng một việc — nói「tông môn đang vắng」khi sổ chưa có
khôi lỗi nào (trạm vừa dựng, hay vừa chuyển trạm), để người xem không phải đoán giữa「vắng」và
「trang hỏng」. Trần `ROSTER_LIMIT = 10` mỗi nhóm giữ nguyên, tức môn đồ thường nhận đúng cùng
một danh sách bị cắt như bậc trị sự — "giống hệt" nghĩa là giống cả chỗ ấy.

Lưới: `verify:queue-pools` thêm 6 khẳng định thuần cho `visibleWorkerId` (bốn tổ hợp, cộng hai ca
「chưa ai cầm」), 37 khẳng định tất cả xanh. `verify:continuous` viết lại năm khẳng định vốn đóng
đinh luật CŨ, và giữ nguyên phép quét thô trên nguyên payload cho vế không dịch — nay quét id máy
nhà của người khác bằng **cả hai** con mắt, chứ trước chỉ quét một. Chạy trên database thật của VM:
xanh.

---

## 1.3.7 — Sổ Kho GitHub bỏ trần 8, và vòng nuôi thôi lặp theo thứ tự sổ

Tông chủ gõ `new-github-khoiloi.bat` và bị chặn bằng *"Sổ đầy (8 kho) — dọn kho chết trên tab Kho
GitHub trước"*, rồi ra lệnh gỡ trần. Soát trước khi gỡ cho thấy trần ấy đứng trên hai lý lẽ rất
khác nhau, và chỉ một trong hai là thật.

**Lý lẽ mềm** — *"danh sách do người gõ tay, quá tám dòng thì thứ cần sửa là cách làm việc"* — là
một lời khuyên về cách vận hành, tức lựa chọn của tông chủ chứ không phải của mã. Gỡ.

**Lý lẽ thật** — `runKeepalive` chạy TUẦN TỰ và tự cắt ở `LOOP_BUDGET_MS` (40 giây) — thì không
gỡ được bằng cách xoá một hằng số, vì nó không nằm ở con số 8 mà nằm ở **THỨ TỰ LẶP**: vòng nuôi
đi theo đúng thứ tự sổ, tức thứ tự người ta thêm vào. Sổ ngắn hơn ngân sách thì vô hại; sổ dài
hơn thì **cú cắt rơi vào đúng cái đuôi ấy ở mọi lượt chạy** — mấy kho cuối không bao giờ tới lượt,
im lặng 60 ngày rồi bị GitHub tắt lịch, đúng cái chết mà cả hệ nuôi kho sinh ra để ngăn. Và
`skipped` trong bảng tổng kết vẫn chỉ nói "còn n kho chưa tới lượt", không nói "vẫn là n kho ấy".
Gỡ trần mà không thay hàng rào là **đổi một câu chối từ ồn ào lấy một cái chết lặng lẽ**.

Nên trần đi cùng một luật mới, `keepaliveOrder` (thuần, `validation/githubStations.ts`): xếp theo
`lastCommitAt` cũ nhất trước — rỗng hoặc không đọc được thì coi như cũ nhất, cùng lẽ với
`isCommitDue` — rồi `lastPingAt` cho sổ mới toanh, rồi tên kho để thứ tự không nhấp nhổm giữa hai
lượt chạy. Hệ quả: cú cắt luôn bỏ lại kho CÒN NHIỀU HẠN nhất, và mọi kho đều tới lượt đứng đầu.
Sổ dài hơn ngân sách từ nay chỉ có nghĩa *"phải vài lượt cron mới phủ hết"*.

**Ngân sách 40 giây giữ nguyên, có đo mới nói.** Nhật ký `jarvis-cron` lúc 03:00:24→25 UTC ngày
18/08: 8 kho khoẻ **cộng** ba việc quét dọn xong trong dưới một giây — ~0,12s một kho, tức 40 giây
đủ cho hàng trăm kho ở đường sung sức. Trần chỉ có tiếng nói vào ngày GitHub treo (mỗi kho tối đa
3 × 10s), và đó đúng là ngày nên dừng sớm để lượt mai tiếp — nay an toàn vì thứ tự đã công bằng.
Đường gọi thật (`curl -m 300` từ `jarvis-cron.timer`) cho tới 300 giây, nhưng nâng lên chẳng mua
được gì mà lại lệch với `maxDuration = 60` đang khai ở `/api/cron`.

**Không cần migrate.** `appSettingsSchema` không có `.max()` trên mảng `githubStations` (đã soát),
nên một dòng thứ chín chưa bao giờ có thể làm hỏng phép gán settings. Và `recordPing` tìm kho
theo **slug** chứ không theo chỉ số, nên đổi thứ tự lặp không thể ghi lệch dòng.

Bốn chỗ gỡ: cửa chặn trong `saveGithubStationAction`, hai cửa trong `github:new` (một trước khi
tạo, một sau khi tạo để bắt cảnh sổ vừa đầy giữa lúc dựng), và hằng `GITHUB_STATION_LIMIT`. Lý lẽ
cũ trong `github:remove` ("mỗi dòng ma là một chỗ ngồi bị chiếm") cũng chết theo, nhưng dòng ma
vẫn đáng dọn vì lý do MỚI: `keepaliveOrder` xếp mốc rỗng lên đầu, nên nó ăn ngân sách trước cả kho
còn thật.

`verify:github-stations` thêm một nhóm ca cho luật thứ tự, gồm **ca đói hai lượt** (ngân sách đủ
hai kho, sổ có năm: kho bị bỏ lại lượt trước phải được nuôi lượt sau) và **một ca đối chứng** giữ
vĩnh viễn: cùng cảnh ấy với cách lặp CŨ phải nuôi lại đúng hai kho đầu và không bao giờ với tới
kho cuối. Thiếu ca đối chứng thì mấy assert kia có thể xanh chỉ vì cảnh dựng quá dễ — cùng kỷ luật
với ca "gỡ bước nhân chứng" của Bí Cảnh. 13 nhóm ca, tất cả xanh.

---

## 1.3.6 — Hỷ Sự Đường khai hồng bao, kể cả ở tiệc đã chúc (schema hồ sơ 69)

Bản ghi `hy-su-duong-20260818-094945`, và một ghi chú của tông chủ nằm ngay trong `steps.json`:
「nếu thấy phòng cưới hồng nhan nào có `trạng thái: đã chúc` và `Trạng thái lì xì: Đã phát lì xì`
thì bấm vào chúc ngay để nhận lì xì nhé」.

**Ba lỗ hổng, và cái đầu tiên là một khoản mất tiền im lặng.**

1. **Phòng chỉ-còn-hồng-bao không bao giờ được ghé.** Hàng ấy mang
   `.wedding-now-li-xi-available`(「🧧 Có lì xì chưa mở!」) nhưng trạng thái chúc là `.blessed`,
   mà bộ lọc mặc định là `.not-blessed` — nên hồng bao nằm đó tới lúc tiệc tan (bản ghi:「Thời
   gian còn lại: 5 giờ」) rồi mất hẳn. Không một dòng nhật ký nào đỏ, vì theo bộ lọc thì lượt
   chạy đã làm đúng việc của nó. Bộ ứng viên nay là HỢP của hai tập: khớp bộ lọc, HOẶC còn hồng
   bao chưa khai. Bộ lọc giữ nguyên nghĩa cũ cho phần chúc; hồng bao thì không hỏi ý ai, vì nó
   không tốn gì và mất là mất hẳn.
2. **Khay hồng bao che kín form chúc.** `#hnLiXiModal` tự mở ~1,2 giây sau khi trang phòng vẽ
   xong, `position:fixed; inset:0; z-index:10002`, và khi `.active` thì `pointer-events:all`.
   Một phòng vừa chưa chúc vừa có hồng bao sẽ nuốt trọn cú bấm「Gửi Chúc Phúc」. Nên cụm hồng
   bao chen vào GIỮA bước chờ phòng và bước đọc trạng thái chúc, và bước đóng khay chạy kể cả
   khi khai trượt.
3. **`.lixi-envelope` là một phép đoán, và nay đo được là sai ở cả hai loại phòng.** Bên Đạo Lữ
   nó chỉ là CSS trong thẻ `<style>` (đo 11/08), bên Hồng Nhan `grep dom/08-load.html` ra 0. Đã
   gỡ khỏi cả hồ sơ lẫn fixture. Cái có thật là `#hnOpenBtn` trong khay; bấm nó là một POST
   `hh3d_receive_li_xi` trả về đúng món thưởng (bản ghi đo được 49 Tiên Ngọc).

**Phép hỏi hiển thị trong khay phải LEO NGƯỢC lên cha.** `conditionProbe` của engine chỉ đọc
chính phần tử, mà `#hnOpenBtn`/`#hnCloseBtn` vẫn có kích thước thật khi khay đang
`opacity:0; pointer-events:none` — hỏi thẳng cái nút thì một phòng KHÔNG có hồng bao cũng trả
lời「có」, rồi đẻ ra một dòng TRƯỢT oan cho mỗi phòng. Nên `WeddingLiXiScanScript` tự leo cây
cha, và hai cờ nó cắm (`jvz-hy-su-lixi` / `jvz-hy-su-lixi-box`) mới là thứ các bước dưới hỏi.
Bước chờ thì hỏi thẳng `Visible #hnLiXiModal` được, vì `opacity` nằm trên chính cái khay.

**Khai trượt KHÔNG giết lượt** — khác hẳn lời chúc. Một lời chúc tiêu 30 Tiên Ngọc nên trượt
phải kêu to tới mức hỏng cả nhiệm vụ khi mọi phòng đều trượt (`jvz-hy-su-all-failed`); hồng bao
không tốn gì và còn nguyên bên máy chủ cho lượt sau, nên nó chỉ kêu trong lời kể.

**Và một chuyện đáng ghi hơn cả bản vá: nguồn C# đang THIẾU một bản vá web đã ship.** Lượt xuất
hồ sơ đầu tiên của hôm nay cắt mất nửa Hồng Nhan của ba selector —
`#hn-select, .hn-already-blessed` ở bước chờ phòng, `#hn-bless-btn` ở nút gửi,
`#hn-confirm-modal .hn-modal-btn.confirm` ở hộp xác nhận — cùng ba script đọc chúng. Không phải
công cụ xuất sai: `git log -S "hn-bless-btn"` bên kho PC ra RỖNG, bên web ra `29e4fd1`. Bản vá
hai-loại-phòng ấy chưa từng về tới nguồn. Ghép thẳng bản xuất là một bước lùi ngay giữa lượt vá
đang nói về chính phòng Hồng Nhan — và bộ chạy thử đã bắt được nó: ba ca đỏ với
「trang phòng không có form chúc lẫn dấu đã chúc」. Lượt này chép ngược nội dung ĐANG CHẠY từ
`HEAD:profile.json` về `DefaultQuestProfile.cs` trước, rồi mới xuất lại.

Bài học cho lưới ghép: **「quest nào lệch」là chưa đủ, phải soi「lệch CHỖ NÀO」** — với chính
quest mình đang sửa thì mọi khác biệt đều dễ bị đọc thành「việc của mình」.

Fixture chép từ bản ghi: hàng modal có dòng「Có lì xì chưa mở!」và nút `.has-gift-btn`; trang
phòng Hồng Nhan có khay thật, gắn `.active` sau 1,2 giây đúng nhịp đo được, và khay dựng sẵn
**kể cả ở phòng không có hồng bao** — cố ý khó hơn đời thật, vì đó là ca duy nhất bắt được lỗi
「hỏi thẳng cái nút」ở trên.

---
## 1.3.5 — Hoang Vực lĩnh phần thưởng treo TRƯỚC khi khiêu chiến (schema hồ sơ 68)

Bản ghi `hoang-vuc-20260818-013720`, kèm hai lời dặn của tông chủ nằm ngay trong `steps.json`:
「lúc vào page của hoang vực nếu ko thấy nút khiêu chiến thay vào đó là nút nhận thưởng thì sẽ
nhận thưởng thay vì khiêu chiến nhé」→「sau đó tiến hành flow khiêu chiến như bình thường」.

**Đây không phải một tính năng thêm — nó là một cái bẫy đang mở.** Khi boss đời trước bị hạ mà
thưởng mốc sát thương chưa lĩnh, trang vẽ khối boss KHÁC HẲN: ảnh xám `…-die.png`, HP `0.00%`,
và chỗ `#battle-button` là `#reward-button`「Nhận thưởng」. Cùng lúc biến mất luôn
`#change-element-button`, `.remaining-attacks`, `#countdown-timer` — `probes.json` của chính bản
ghi đo đủ cả bốn ("no match"). Kịch bản cũ rơi thẳng vào lưới cuối「nút KHIÊU CHIẾN không có
trên trang」— một `StopIf` KHÔNG kèm đồng hồ, tức `alreadyDone` — mà `hoang-vuc` nằm trong
`DAILY_QUOTA_QUEST_IDS`, nên lượt ấy **khoá cả ngày**: phần thưởng nằm đó không ai lĩnh, và 5
lượt đánh của boss mới mất trắng theo. Im lặng hoàn toàn, mọi dòng nhật ký đều xanh.

**Bản vá**: một cụm 7 bước chèn ngay sau cổng render, trước mọi cửa sổ chờ.

- `HvRewardScanScript` hỏi CHÍNH cái nút, không suy từ ảnh boss xám hay HP 0% — ảnh là trang trí
  của trạng thái ấy, nút mới là thứ bấm được; trang đổi ảnh die thì phép đọc theo ảnh chết lặng.
- `HvRewardTellScript` kể món vừa lĩnh, đọc từ `.reward-item`/`.amount` của hộp `Thành công!`
  (bản ghi: 1800 Tu Vi · 390 Tinh Thạch · 120 Tinh Huyết · 300 Tiên Ngọc — khớp từng số với thân
  trả lời AJAX `claim_chest`).
- Lĩnh xong thì **tự `Navigate` lại** thay vì đợi lượt tải lại của site: trang thật CÓ tự tải lại
  khi hộp đóng, nhưng đặt nhịp sau vào tay một thứ mình không điều khiển là chỗ để hỏng.
- Bước chờ hộp và bước đóng hộp đều `optional`/có `when`: cú bấm đã đi rồi thì phần thưởng đã vào
  túi, một cái hộp hụt không được phép giết cả lượt.

Bộ chạy thử có **ca đối chứng giữ vĩnh viễn**: bỏ cụm lĩnh thưởng ra khỏi kịch bản thì trên CÙNG
fixture ấy phải khai `alreadyDone` + `dailyCapReached` và không lĩnh gì — fixture nào để kịch bản
cũ đi qua êm là fixture đang nói dối. Fixture chép từ `dom/01-load.html` (khối thưởng treo) và
cắt sạch bốn thứ mà `probes.json` đo là vắng mặt.

## 1.3.4 — Bí Cảnh Tông Môn có bản THƯỜNG: một đòn mỗi lượt ghé, trên trang riêng (schema 67)

Yêu cầu 18/08/2026, kèm bản ghi `bi-canh-tong-mon-20260818-013136` quay trên một tài khoản
thường thật — thân trả lời của `attack-boss` tự khai `"user_role":"de_tu"`.

**Vì sao phải là một nhiệm vụ riêng chứ không phải một nhánh `if` trong bản VIP.** Bản VIP bấm
`#nv-btm-attack-btn`, một nút quick-click mà hub CHỈ vẽ cho hạng VIP. Sổ probe của bản ghi là
bằng chứng gọn nhất: mọi lượt lấy mẫu đều `no match` cho selector ấy, trên một tài khoản hoàn
toàn đánh được. Hàng của hạng thường chỉ có một link `Đến Đánh ›` mở trang riêng — đúng hình
dạng đã gặp ở Điểm Danh, Phúc Lợi và Vòng Quay.

**Bốn chỗ bản ghi dạy, và cả bốn đều nằm trong script:**

- **Trang đi đường EMBED** (`/bi-canh-tong-mon/?nv_embed=1`). URL trần trả **503** ngay trong
  `network.json` của bản ghi, còn bản `?nv_embed=1` trả 200 — cùng hình dạng đã trả giá ở
  Khoáng Mạch, và cũng là URL mà chính hub mở trong khung nhúng của nó.
- **Vỏ trang KHÔNG có nút nào.** 14KB HTML chỉ chở một khối JSON và `boss-system.js`; mọi nút
  trong script này do JS vẽ ra sau. Nên cổng render là chính nút KHIÊU CHIẾN — ngược hẳn luật
  của các script hub, nơi chờ nút của quest là cái bẫy.
- **Cả ba lời khai của trang nằm trên MỘT nút.** `updateChallengeButton()` viết đúng ba trạng
  thái vào `#challenge-boss-btn`: "KHIÊU CHIẾN" (đánh được), "Còn M:SS" (đang trong cooldown),
  "Hết lượt hôm nay" (hết ngày). Đồng hồ đọc từ chính nút ấy, nên lượt dừng giữa cooldown mang
  theo thời gian thật (412s) thay vì im lặng.
- **Nhịp ghé lại 420s** — đúng `cooldown_interval` mà `/check-attack-cooldown` trả về.

**Nhân chứng sau cú Tấn Công hỏi CHỮ, không hỏi `disabled`.** Một nút KHÔNG được vẽ ra cũng
thoả `disabled` (phép hỏi ấy là ∀), nên một trang đổi hình dạng sẽ đọc ra y hệt một đòn đánh
thành công — đúng cái bẫy đã làm Hoang Vực báo "xong" cho một trận chưa từng đánh suốt một đêm.
Điều kiện là `":|hết lượt"`: đòn ăn thì nút đếm ngược, còn đòn thứ năm của ngày thì nhảy thẳng
sang "Hết lượt hôm nay". Bản ghi đo cú lật ấy ~2,5s sau khi bấm, lúc modal vẫn còn mở.

**Công tắc:** khoá `biCanh` có sẵn từ trước (bản VIP) nên không phải thêm khoá mới; nó chỉ được
đưa vào `FREE_QUEST_KEYS` để ô tick hiện ở thẻ Thường, và `bi-canh-tong-mon-thuong` vào sổ
trần-ngày (5 lượt là trần NGÀY, và trang phân biệt được "hết ngày" với "đang chờ").

Nguồn thật vẫn là `DefaultQuestProfile.cs` bên bản desktop (commit `6cccf47`); khối quest ở đây
được cắt từ bản xuất của chính nó, 25 quest cũ giữ nguyên từng byte.

---

## 1.3.3 — Phòng Chat: mỗi khoảnh tin thu lại, và 24px trống của tin nối tiếp bị dẹp

Yêu cầu 17/08/2026: *"giảm kích thước mỗi container chứa message chat của từng user"*. Lượt
11/08 đã hạ một nấc (khe hàng 24→14px, đệm bong bóng 12/18/11 → 8/16), nên lượt này bắt đầu
bằng phép cộng xem chiều cao thật sự đi đâu — chứ không hạ tiếp cho có:

| | tin ĐẦU của một người | tin NỐI TIẾP |
|---|---|---|
| `margin-top` của `.chat-row` | 14 | 2 |
| hàng danh tính (bài vị 74 − 26 margin âm, + 2 khe) | 50 | — |
| bong bóng (8+8 đệm + 24 dòng + 2 viền) | 42 | 42 |
| **chân dung `flex: none`** | 62 (không phải trần) | **62 — CHÍNH LÀ trần** |
| **tổng** | **106px** | **64px** |

**Chỗ lãng phí lớn nhất không nằm ở đệm, mà ở làn chân dung của tin nối tiếp.** Vòng tròn ấy
đeo lớp `.invisible` (Tailwind: `visibility: hidden`) — ẩn đi nhưng vẫn là một flex item cao
62px, trong khi bong bóng một dòng chỉ cao 42px. Chú thích cũ trong `ChatRoom.tsx` nói rõ ý đồ
chỉ là *"để mọi bong bóng của cùng một người thẳng một hàng lề"* — tức bề NGANG. 24px trống
kia là tác dụng phụ chưa ai đo, và nó gánh trên MỌI tin nối tiếp của MỌI người.

Nay tin nối tiếp vẽ một `<span class="chat-avatar-gap">` rộng đúng `AVATAR_SIZE`, cao **0**.
`height: 0` phải viết tường minh: `align-items` mặc định là `stretch`, một flex item không khai
chiều cao sẽ bị kéo cao bằng cả hàng — đúng cái bẫy vừa gỡ. Bề rộng do TSX đặt, dùng chung hằng
`AVATAR_SIZE` với chính vòng tròn, vì hai làn lệch nhau một pixel là cả cột bong bóng gãy lề.

Các con số còn lại, toàn bộ là chỗ **không có gì để đọc**:

- `.chat-row` khe hàng 14 → 10px
- `.chat-author` khe tên↔bong-bóng 2 → 1px
- `.chat-bubble` đệm `8px 16px` → `6px 14px`, bo góc 14 → 12px, khoảng dòng 1.5 → 1.45
- `.chat-quote` (bong bóng lồng trong bong bóng, nên đệm cộng dồn) `4px 8px`/mb 6 → `3px 8px`/mb 5
- `.chat-meta` `6px 0 0 12px` → `4px 0 0 10px`, theo đệm vừa thít lại

**Ba số KHÔNG đụng tới: chân dung 62px, bài vị `.chat-tagframe` 74px, tên 1.05rem.** Chúng là
một thế cân đã đo bằng bàn thử bốn cỡ ngày 09/08 (ở 66px chữ khắc trên bài vị bắt đầu bết), và
hạ chúng là hạ thứ người ta phải ĐỌC. Cùng lẽ ấy, cỡ chữ tin nhắn giữ nguyên 1rem.

Cộng lại theo đúng bảng trên: **tin đầu 106 → 96px (−9%), tin nối tiếp 64 → 39px (−39%)** —
và đã soát lại bằng ảnh chụp production trước/sau, vì một phép cộng CSS không nói hộ được
「trông có chật không」. Khe hàng hạ được xuống 10px mà không mất phép phân nhịp là nhờ chính điều đó: hai
loại hàng nay chênh nhau gấp hai lần rưỡi, mắt bắt được nhịp mà không cần khoảng trống.

## 1.3.2 — `github:new`: 5xx của GitHub thôi bị đổ cho PAT, và thôi vứt chuỗi vừa gõ tay

Lượt chạy `new-github-khoiloi.bat` chết với:

```
✖ GitHub từ chối lượt hỏi danh tính (HTTP 503). Kiểm lại PAT.
```

**503 không phải lỗi xác thực.** PAT sai thì GitHub trả 401, thiếu quyền thì 403 — đo lại ngay
sau đó: `GET /user` không chìa trả đúng `401 Requires authentication`, và `/`, `/rate_limit`,
trang trạng thái đều 200. Cái 503 là một nhịp hỏng thoáng qua bên GitHub.

Cái giá của câu chữ sai ấy đã trả bằng tiền thật: tông chủ đọc「Kiểm lại PAT」nên tạo một PAT
mới — chìa TOÀN TÀI KHOẢN — cho một sự cố không hề thuộc về chìa.

**Hai chỗ hỏng, cả hai đều trong `whoami` của `newGithubStation.mts`.**

*Một: nó tự chế câu lỗi.* Repo đã có `explainFailure` — bộ từ điển dùng chung cho vòng nuôi kho
và lượt phát hành, và bình chú của chính nó ghi「cùng một mã lỗi phải đọc ra cùng một câu ở cả
hai, bằng không người vận hành phải học hai từ điển cho một API」. `whoami` đứng ngoài từ điển ấy
với đúng hai dòng, và dòng thứ hai gộp MỌI mã không-401 thành「Kiểm lại PAT」. Nay nó gọi
`explainFailure`, nên còn được thêm câu nguyên văn của GitHub («Bad credentials») mà bản cũ vứt.

*Hai: gọi đúng một lần rồi chết.* Đây là công cụ TƯƠNG TÁC — `.bat` hỏi PAT ở dấu nhắc, ký tự
không hiện — nên một cú 503 năm phút bắt gõ lại từ đầu cả chuỗi. Nay thử lại **3 lần, nghỉ 2
giây**, và chỉ cho hai ngả đáng thử: mạng ném, và 5xx. 4xx thì không thử lại — một PAT sai không
tự đúng lên. Trần xấu nhất 64 giây.

`explainFailure` cũng mọc thêm nhánh 5xx nói THẲNG「lỗi phía HỌ, KHÔNG phải PAT của bạn — chờ
một lát rồi chạy lại」, và nhánh ấy chảy sang cả sáu chỗ gọi.

Hàm này có sáu chỗ gọi mà tới hôm nay vẫn chưa có phép thử nào; nhóm ca thứ 12 của
`verify:github-stations` đóng đinh luật: **4xx mới được nhắc tới PAT, 5xx thì không** — kèm ca
ngược chiều bắt 401/403/404/409/422 không được mang câu trấn an của 5xx.

Đo đầu-cuối bằng một chìa giả: `✖ PAT bị từ chối (401) khi hỏi danh tính: token hết hạn hoặc đã
bị thu hồi — Bad credentials`. Vòng thử-lại thì mới chỉ được soát bằng mắt, chưa có ca chạy —
`whoami` không xuất khẩu và tệp chạy `main()` ngay lúc nạp.

## 1.3.1 — Workflow「Vercel usage」: phiên chết nay kêu sau 6 giây thay vì 18 phút

Tông chủ báo workflow đang đỏ. Lượt 145 và 146 (17/08/2026) hỏng; lượt 144 và trước đó xanh.
Hai lượt đỏ **kéo dài 1007s và 1088s**, trong khi một lượt khoẻ chỉ tốn ~100s — gấp mười lần, và
sát trần `timeout-minutes: 20` của job. Không trạm nào đẩy được số liệu: cả năm dòng trong sổ
gương đứng im ở `12:56Z`, đúng lượt 144.

**Cái hỏng nằm ở phép gác, không ở hai commit đứng cạnh nó.** Script cào chỉ có một lưới chống
phiên chết:

```ts
if (res && res.status() >= 400) { … "cookie hết hiệu lực" … }
```

Lưới ấy **không bao giờ chạy được**. Đo trực tiếp 17/08: `GET https://vercel.com/<slug>/~/usage`
không cookie trả **307 → `/auth-redirect/<slug>/~/usage`**, rồi tiếp tới `/login`. Playwright đi
theo chuyển hướng và dừng ở một trang đăng nhập **HTTP 200 hoàn toàn hợp lệ**. Nên thay vì kêu,
lượt chạy đem trang đăng nhập ra cào: thiếu cả tám cột → tải lại → chờ thêm 90 giây → thiếu tiếp
→ chết sau 180 giây mỗi trạm. Đầu tệp workflow hứa「COOKIE HẾT HẠN thì workflow ĐỎ chứ không im
lặng」; lời hứa ấy đúng về mã thoát và sai về mọi thứ còn lại.

Tệ nhất là câu chẩn đoán cuối: nó đoán giữa ba nguyên nhân không liên quan — chưa render xong,
cookie mở được một phần, hay Vercel đổi chữ — nên đọc log xong vẫn không biết phải sửa gì. Đó
chính là lý do lượt hỏng này phải lần ra bằng cách đo thời lượng chạy chứ không đọc được thẳng.

**Thuốc: `reviewUsageLanding` (thuần, trong `usageStations.mts`)** — so ĐƯỜNG DẪN nơi trình duyệt
thật sự dừng lại với `/<team>/~/usage`, rồi chia hai ngả hỏng thay vì gộp:

| ngả | nghĩa | việc phải làm |
|---|---|---|
| `signedOut` | rơi vào `auth-redirect` · `login` · `signin` · `sso` | xuất lại cookie, cập nhật secret |
| `elsewhere` | dừng ở chỗ khác hẳn | Vercel dời trang — sửa đường dẫn, ĐỪNG đụng cookie |

Gộp hai ngả lại là đẩy người ta đi làm mới cookie cả buổi cho một cái hỏng không nằm ở đó, nên
chúng tách. Dòng lỗi kể nguyên văn URL đích, kèm hạn cookie còn lại (`daysUntilExpiry` vốn có
sẵn và đã được kiểm kỹ — chỉ là script cào chưa từng hỏi tới nó).

Còn một lỗ hẹp: phép gác chạy ngay sau `domcontentloaded`, nên một cú đá về cửa đăng nhập bằng
JS xảy ra SAU đó vẫn lọt. Bịt bằng cách cho chính lời chẩn đoán「thiếu cột」khai luôn trang đang
đứng — đường duy nhất còn lại để nhận ra ngả ấy.

**Đo trên Vercel thật, cookie giả, đội `jarvis8796`: dừng sau 6 giây**, mã thoát 1, và dòng lỗi
gọi đúng tên cả nguyên nhân lẫn secret phải làm mới. Năm trạm ≈ 30 giây thay cho 1088 giây.

Mười hai phép thử mới trong `verify:usage-push` (61 phép, tất cả thuận): trang đúng · query/hash
· gạch chéo đuôi · slug viết hoa · ba cửa đăng nhập · trang bị dời · đội khác · `about:blank` ·
chuỗi rỗng.

**Bản vá này KHÔNG làm workflow xanh lại** — nó làm cho lượt đỏ kế tiếp nói ra nguyên nhân trong
sáu giây. Nếu đó là cookie hết hạn thì việc làm mới là của tông chủ (`npm run usage:cookie`).

## 1.3.0 — Phần Thưởng Hoạt Động: hai rương mốc 75%/100% trên hub (schema hồ sơ 66)

Nhiệm vụ mới, hai twin VIP/thường, dựng từ bản ghi `phan-thuong-hoat-dong-20260817-022120`
(6 click, 2 lượt AJAX, video 91 giây) — tông chủ dặn kèm trong bản ghi:「mỗi ngày luôn check 2
rương phần thưởng này nhé, sẽ xuất hiện bất ngờ」.

**Trang khai ba trạng thái bằng CLASS, nên script hỏi đúng ba class ấy** — `.nv-rcard.locked`
(chưa tới mốc) · `.unlocked` (còn `button.nv-claim-btn`) · `.claimed` (nút bị GỠ, thay bằng
`.nv-claimed-txt`「Đã nhận」). Không dò chữ, không đếm vị trí. Nút mờ (`:disabled` — CSS của
trang có hẳn luật cho nó) bị loại khỏi phép chọn: bấm vào là ngồi chờ một hộp không bao giờ mở.

**Hộp thưởng là hộp DÙNG CHUNG, phân biệt bằng class chứ không bằng tiêu đề.** Video cho thấy
hai rương ra hai tiêu đề khác nhau —「Nhận Thưởng Thành Công!」(mốc 75%) và「Hoàn Thành Xuất
Sắc!」(mốc 100%) — nên một phép kiểm đi so tiêu đề sẽ khai rương thứ hai là hỏng. Thứ phân biệt
mừng/dữ là `.nv-err`/`.nv-warn` trên `#nv-modal-overlay`, và rương bị từ chối được đánh dấu để
vòng lặp KHÔNG bấm lại vào cánh cửa vừa đóng sập.

**Ba nhịp ghé lại, ba ý khác nhau, và chỉ MỘT ngả vào sổ ngày.** Cả hai thẻ `.claimed` →
`alreadyDone` (mai ghé lại). Còn rương khoá → 30 phút. Không thấy mục này trên trang → 60 phút.
Hai ngả sau cố ý KHÔNG phải `alreadyDone`: mốc mở ra theo tiến độ các nhiệm vụ khác trong ngày,
và một mục vắng mặt có thể chỉ là trang dựng thiếu — nhớ nhầm thành「hết ngày」là khoá mất đúng
cái rương sắp mở. Cùng bài học đã trả giá ở Vòng Quay bản thường.

**Order 99, không phải 120.** Bộ chạy thử bắt được: đặt 120 là chen sau Mê Cung, phá luật「Mê
Cung chạy cuối」(nó giữ trình duyệt tới 35 phút với một phòng 5 người). Mà vòng tiến độ chỉ đếm
BỐN nhiệm vụ ngày (Điểm Danh · Hoang Vực · Phúc Lợi Đường · Vấn Đáp — mọi thứ trong「Hoạt Động
Khác」không cộng vào %), nên 99 là chỗ sớm nhất mà cả hai rương đã có thể mở.

**Twin thường dùng NGUYÊN script của bản VIP**: mục rương nằm ở thân trang hub, không phải một
nút quick-click, nên không selector nào phụ thuộc hạng. Bản ghi là tài khoản VIP, nên khả năng
「hub bản thường không có mục này」được xử bằng một lượt hẹn giờ có lời giải thích chứ không
phải một quest đỏ.

Fixture của bộ chạy thử chép từ `dom/01-load.html` (thẻ mở), `dom/06-click.html` (thẻ đã nhận)
và `dom/03-click.html` (hộp thưởng); chữ trong `.nv-locked-txt` là chỗ DUY NHẤT không có trong
bản ghi — hôm ấy cả hai rương đều đã mở — và script không đọc chữ ấy.

## 1.2.1 — Khoáng Mạch nghe lời xác nhận đoạt mỏ ở NGẢ MẠNG (schema hồ sơ 65)

Tông chủ báo 17/08/2026 kèm ảnh nhật ký: trong game đã đoạt được mỏ, mà auto khai
「Đoạt mỏ KHÔNG thành (trang không nói câu xác nhận nào) — lượt này KHÔNG mua phù」. Dòng ngay
sau đó tự tố cáo lời khai ấy: bonus tu vi của mỏ nhảy `100%` → `55%` lúc `00:35:21`, rồi
`00:35:34` dòng mình đổi sang「đang khai thác — chưa đạt tối đa」, tức chu kỳ đào vừa reset. Cú
đoạt THÀNH, chỉ có phép kiểm là mù.

**Chỗ hỏng: bằng chứng bị đi tìm sai chỗ.** Bản ghi 14/08 đọc câu「Đã đoạt thành công quyền chủ
mỏ.」trong `network.json` — tức trong THÂN TRẢ LỜI AJAX — rồi `KmHostWonScript` lại đi tìm nó
trong DOM bằng `fold(body.textContent)`. Hai chỗ ấy không phải một, và trang không có nghĩa vụ
nào phải vẽ câu ấy ra. Không đổ được cho「toast sống ngắn」như ghi chú cũ đoán: cái chờ 8 giây ở
trên nó đã chạy bằng MutationObserver trong trang (`conditionWaitSource`), nên một toast dù chỉ
sống 200ms cũng bị bắt. Tám giây trắng nghĩa là chữ ấy chưa bao giờ vào DOM.

**Bản vá: một bước gài tai nghe TRƯỚC cú bấm Xác nhận** (`KmWinWatchScript`). Nó bọc `fetch` và
`XMLHttpRequest`, cộng một `MutationObserver` đọc `textContent` của node MỚI CHÈN, rồi cắm cờ
`jvz-km-won` khi nghe thấy câu xác nhận ở BẤT KỲ ngả nào. Ba chi tiết không cắt được:

- **Mở lớp escape trước khi so.** PHP `json_encode` mặc định bẻ mọi ký tự ngoài ASCII, nên câu
  tiếng Việt về tới nơi có thể không còn một chữ tiếng Việt nào.
- **Bước chờ đổi `When` sang `body.jvz-km-host-go`.** Nó vốn hỏi `.jvz-km-doat` — chính cái nút
  vừa bấm — mà cú AJAX vẽ lại sổ và cuốn nút ấy đi, nên cái chờ sẽ bị bỏ qua ĐÚNG ở ca thành công.
- **Câu「không thành」nay kéo theo 120 ký tự đầu của thứ trang vừa trả lời.** Không có bản ghi cho
  ngày ấy, nên đây là cách rẻ nhất để lượt hỏng kế tiếp tự khai thay vì bắt người đi mò.

**Và phép đọc DOM cũ bị GỠ HẲN, không giữ lại cho chắc.** `body.textContent` gộp cả mã nguồn của
mọi thẻ `<script>` trong trang (đó là chỗ nó khác `innerText`), nên chỉ cần JS của site mang một
literal là cửa tiêu tiền mở suốt ngày. Không phải giả thiết: chính fixture của bộ chạy thử đã
xanh nhầm y như vậy — nó gọi `toast('Đã đoạt thành công…')` ngay trong script của trang, nên ca
「đoạt thành」đậu kể cả khi không toast nào được vẽ. Fixture nay giữ câu ấy trong một `data-*`
(textContent không đọc tới), trả lời AJAX theo ba đường `net` / `dom` / `khac`, và ca「trang trả
lời câu lạ」là ca đã bắt được lỗi này.

## 1.2.0 — Mê Cung thôi nghỉ một giờ giữa hai đợt đánh (schema hồ sơ 64)

Tông chủ báo 16/08/2026: đánh xong một đợt là đàn dừng, đợi một giờ, không ghé lại tìm phòng.
Nhật ký của đàn `9f646e8a` cho đủ hình dạng — sáu lượt「Xong lượt đánh」lúc `14:31:39 · 14:34:02
· 14:40:47 · 14:42:58 · 14:56:22 · 15:07:38` (UTC), rồi `15:07:57` quest kết thúc và vòng chạy
khai「Tự chạy vòng 4 sau khoảng 1 giờ」.

**Hai chỗ hỏng, độc lập nhau.**

*Một: trần vòng ngoài là 6, mà 6 là hình dạng sai.* Một lượt 5 ải dài từ ~2 tới ~11 phút, nên
với một đội nhanh thì trần 6 vòng luôn nổ TRƯỚC trần 35 phút — engine kiểm `maxIterations` rồi
mới kiểm deadline, cái nào chặt hơn thắng trong im lặng. Cái giá là giải tán một phòng 5 người
còn sống khi ngân sách thời gian còn quá nửa, mà dựng lại phòng ấy mới là phần đắt: phút chờ
người lạ. Nay trần là 18 — đúng số lượt mà 35 phút chứa nổi ở nhịp nhanh nhất từng đo — nên nó
lui về đúng vai một lưới chặn vòng lặp điên, còn hạn mức thật là thời gian.

*Hai: hết vòng thì rơi về trần một giờ.* Mê cung KHÔNG có đồng hồ của máy chủ, nên `completed`
không mang theo `cooldownSeconds` nào và engine lấy `FallbackCooldownSeconds = 3600`. Nhưng
「hết vòng」ở đây nghĩa là *còn việc ngay bây giờ* — chỉ là script thôi giữ trình duyệt. Nay bước
CUỐI của script là `readCooldownSeconds` với `script: () => 60`: tự khai một phút.

**Vì sao một giờ vẫn còn nguyên cho ngày đã xong, mà không cần thêm điều kiện nào.** Ngả「đã đủ
huyền tinh hôm nay」dừng ở `StopIf` gần đầu script, và `executeSteps` cắt hẳn phần đuôi khi
`state.stopReason` được cắm (`if (state.stopReason) break;`). Bước đọc đồng hồ nằm ở cuối nên
ngả ấy không bao giờ chạm tới nó: kết cục vẫn là `alreadyDone` + trần một giờ, không đổi một
dòng nào. Đây là giả định chịu lực của cả bản vá, nên nó có phép thử riêng trong `npm run smoke`
— kèm ca script vỡ (evaluate nuốt lỗi, trả `undefined`, cooldown ở nguyên `null` → rơi về đúng
hành vi cũ, không bao giờ là một lượt hỏng).

**60 giây, không phải sàn 30 giây.** Thứ chờ sau một lượt khởi động lại là dựng phòng 5 người,
tính bằng phút — bớt xuống dưới một phút không mua được gì, mà mỗi vòng thức là cả kế hoạch
thức: bộ lập lịch lấy đồng hồ SỚM NHẤT trong mọi nhiệm vụ của vòng.

Hồ sơ quest sửa ở nguồn thật (`DefaultQuestProfile.cs`) rồi vá tay sang `profile.json`, cả hai
bản sinh đôi `me-cung`/`me-cung-thuong`, kèm bump schema 63 → 64 ở cả ba chốt.

## 1.0.0 — Backend rời Vercel về VM OCI; Vercel chỉ còn là cửa trước

Tông chủ quyết 16/08/2026. Kiến trúc mới, một câu: **app Next.js + PostgreSQL 17 + MongoDB
8.0 chạy trọn trên `jarvis-oci-01` (https://92.5.130.32.sslip.io, Caddy + TLS Let's Encrypt);
5 trạm Vercel thành VỎ PROXY** — một tấm rewrite chuyển nguyên request về VM và trả nguyên
câu trả lời, người dùng giữ đúng URL cũ, cookie phiên vẫn same-origin. Khôi lỗi GitHub gọi
THẲNG VM, không qua proxy.

Vì sao vỏ proxy chứ không tách hai codebase: các trang dashboard/admin đọc database ngay
trong lúc render (server components + server actions) — tách UI khỏi data là viết lại ~10
tệp action cùng mọi trang đọc-DB thành REST, nhiều tuần và fork codebase vĩnh viễn. Vỏ proxy
đạt cùng mục tiêu vận hành (backend + data trên máy của mình) với diff nhỏ hơn hàng chục lần,
và còn giữ được cookie same-origin — gọi thẳng VM từ trình duyệt là rơi vào third-party
cookie, Safari chặn.

- **Driver: neon-http → pg.** neon-http nói giao thức fetch riêng của Neon, Postgres thường
  không trả lời được; pg nói giao thức chuẩn nên phủ cả localhost lẫn Neon. Từ nay có
  transaction thật. LISTEN của realtime sang pg.Client (vốn là cha đẻ của bản Neon fork);
  NOTIFY đi qua pool của db().
- **Dữ liệu**: pg_dump từ Neon của trạm phục vụ cuối (auto-hh3d-4) → Postgres 17 local
  (users=33, workers=8, jobs=357); mongodump Atlas → mongod local, db `jarvis`
  (chat_messages=0 — Atlas nguồn cũng 0, sweep đã dọn từ trước; cấu trúc + index về đủ).
  DNS SRV hỏng dưới máy nhà thành vô nghĩa: Mongo nay là localhost của VM.
- **Phát hành**: `deploy:all` nay = `deploy:backend` (git archive HEAD → build trên VM →
  lật symlink release, nghỉ ~2s); `deploy:proxy` lật vỏ trạm qua API v13 files-inline —
  không CLI, không git metadata, hết bệnh BLOCKED git-author. Lệ cũ của các phiên
  («sau patch chạy deploy:all») giữ nguyên nghĩa: phát hành bản vá.
- **Cron**: Vercel Cron (03:00 UTC gọi /api/cron) thay bằng systemd timer cùng giờ trên VM,
  CRON_SECRET đọc từ .env của app — đã chạy thử một lượt thật, exit 0.
- **Ops đụng DB dời hẳn lên VM**: Postgres/Mongo chỉ nghe 127.0.0.1 (cố ý — không mở cổng
  DB ra internet), nên roster:purge / github:deploy / db:migrate / verify:* chạy qua
  `npm run vm -- <lệnh>`. Chạy chúng ở máy nhà từ nay là đọc database CŨ đã đông cứng.
- **.bat**: 11 tệp cũ vào `backup/` — toàn bộ họ mirror/station (kiến trúc gương trạm nghỉ
  việc cùng Neon) và các tệp DB-side nay phải chạy trên VM. Thay bằng `deploy-backend.bat`.
- Ba cái giá đã trả trong chính lượt dựng: `ln -sfn` vào thư mục có thật tạo symlink BÊN
  TRONG nó (app khởi động trong thư mục rỗng); `npx next build` nhảy qua hook prebuild nên
  gói khôi lỗi 404 (public/ chỉ được quét lúc khởi động); API list env chỉ trả blob mã hoá
  — CLI `vercel env pull` là đường giải mã duy nhất còn tin được.

Hệ gương trạm (mirror/*, sổ gương, bảng điều phối, sync) là ĐỒ THỪA KẾ từ hôm nay: mã còn
trong cây, UI admin còn hiện, nhưng không còn gì để điều phối. Gỡ dần ở các bản sau.

## 0.95.0 — Hỷ Sự Đường: một phòng hỏng thôi giết những phòng chưa ai ghé

Tông chủ báo「quest chúc còn sót các phòng cưới」kèm bản ghi `hy-su-duong-20260815-205221`, và
ghi chú tự tay viết trong lúc quay: *"cần check kỹ toàn bộ danh sách tiệc cưới nhé, phòng nào có
Trạng thái: Chưa chúc thì vào chúc ngay bất kể có Trạng thái lì xì: Đã phát lì xì hay chưa"*.

**Lì xì chưa bao giờ là bộ lọc** — đọc lại `show_all_wedding` trong `network.json` thì 8 phòng
đều `has_blessed: false`, và bộ lọc chỉ hỏi `.wedding-now-blessing-status`. Nên chỗ sót nằm ở
nơi khác, và nó nằm ngay trong bộ chạy thử của chính repo này, chép nguyên văn một sự cố
07/08:「Hỷ Sự Đường: repeat vòng 3: Trang chưa dựng xong sau 25s」.

Đó mới là cơ chế: `executeSteps` trả lỗi ở bước bắt buộc đầu tiên, `repeat` bọc lại thành
`repeat vòng N: …` rồi **kết liễu cả nhiệm vụ**. Thân vòng có ba bước bắt buộc nằm trong phòng
(chờ form 25s, chờ hộp xác nhận 8s, chờ nút gửi biến mất 15s), nên **bất kỳ phòng nào lạ cũng
cắt cụt phần đuôi danh sách** — hai phòng đầu chúc xong, phòng thứ ba vấp, phần còn lại không ai
ghé. Người dùng thấy đúng một thứ: "còn sót phòng".

Cái vá là **cách ly lỗi theo từng phòng**, không đụng gì tới `engine.mjs`:

- Mọi bước TRONG phòng thành `optional` (vẫn chờ đủ số giây cũ, chỉ thôi kết liễu script).
- Thêm một bước **phán xử** bắt buộc — nó chỉ đọc DOM rồi ghi sổ nên không bao giờ hỏng vì
  trang: nút gửi mất = `ok`, còn nguyên = `fail` kèm lý do, phòng vốn đã chúc = `skip`.
- Sổ kết cục `__jvz_hy_su_log` đi cùng `__jvz_hy_su_seen`, và bước đếm cuối mỗi vòng kể ra
  「chúc được N, TRƯỢT M」**gọi đích danh từng phòng trượt**.

Lời hứa cũ「gửi trượt phải kêu to, không nhận vơ là xong」được giữ, chỉ đổi chỗ đứng: trước đây
nó to bằng cách giết luôn các phòng chưa ghé. Nay nó to bằng tên phòng trong lời kể, cộng cờ
`jvz-hy-su-all-failed` — ghé phòng nào cũng trượt thì vẫn là một lượt **hỏng thật**, vì đó là
"trang đã đổi", không phải "hôm nay không có gì để chúc".

Ba thứ đi kèm, mỗi thứ tự nó là một đường sót phòng:

- **Trần vòng lặp 15 → 40.** Chạm trần thì `repeat` kết thúc ÊM (không phải lỗi), quest báo xong,
  phòng thứ 16 trở đi biến mất không dấu vết. Trần cũ đặt theo con số 6 tiệc của tháng trước;
  bản ghi 15/08 đếm 8. Trần thật của lượt chạy vẫn là `maxSeconds`.
- **Duyệt đúng thứ tự danh sách.** Bản cũ đẩy mọi phòng Hồng Nhan (`/hong-nhan`) xuống cuối vì
  chỉ phòng Đạo Lữ có bản ghi hình. Tông chủ chốt 15/08: vào cả, không phân biệt thứ tự — nay
  làm được, vì một trang lạ chỉ mất chính phòng ấy.
- **Lời kể tự chứng minh chuyện lì xì.** Mỗi lần mở modal kể thêm số phòng `.li-xi-sent`, và
  dòng「Vào phòng」đánh dấu phòng nào đã phát lì xì — để lần sau không ai phải quay một bản ghi
  mới chỉ để hỏi lại câu ấy.

Fixture của bộ chạy thử được chép lại từ `dom/02-click.html` của bản ghi: thêm
`<p class="wedding-now-li-xi-status">` (bản dựng tay trước đây thiếu hẳn, nên không phép thử nào
chạm được tới câu hỏi của tông chủ) và badge loại phòng. Ba ca mới: phòng lạ nằm GIỮA danh sách
→ phòng đứng sau nó vẫn được chúc; phòng「Đã phát lì xì」vẫn được vào; ghé đâu cũng trượt → nhiệm
vụ hỏng thật.

`schemaVersion` 60 → 61 ở cả ba chỗ (C#, `profile.json`, chốt trong `smokeQuestEngine.mjs`) —
desktop chỉ thay hồ sơ đã lưu khi schema tăng.

**Bản desktop sửa cùng lượt**: `DefaultQuestProfile.cs` là nguồn, `profile.json` ghép từ bản xuất
của chính nó. Đo được lúc ghép: khối `hy-su-duong-thuong` trong `profile.json` trùng bản xuất từ
HEAD ở MỌI trường chạy được, chỉ lệch chữ `note` — tức web đã trôi khỏi nguồn ở phần chú thích
từ trước; lượt này ghép cả note nên hai bên khớp lại.

---

## 0.94.0 — Vòng Quay Phúc Vận lấy được vòng quay thứ tư

Tông chủ báo: mỗi ngày chỉ quay 3 vòng trong khi trần là 4. Script quest KHÔNG sai — cả hai bản
(VIP trên hub, thường trên `/vong-quay-phuc-van`) đều đã bấm tới 4 lượt trong một lượt ghé, và
`profile.json` không phải sửa một dòng nào. Chỗ sai là **sổ đủ lượt hôm nay** của runner web.

Site khoá lượt thứ 4 cho tới khi xong hết nhiệm vụ ngày. Trước lúc ấy vòng quay báo「hết lượt
quay hôm nay」bằng một `stopIf` — và `engine.mjs` gắn `dailyCapReached` cho MỌI `stopIf`, nên
`runCycle` ghi `vong-quay-phuc-van` vào sổ và cả ngày không mở lại trang ấy nữa. Đúng cái lượt
ghé có thể lấy vòng thứ 4 — lượt sau khi mọi nhiệm vụ khác đã xong — là lượt bị sổ cấm.

Đo trên trạm đang phục vụ ngày 15/08/2026, trọn chuỗi trên năm đàn: `20:41 hết lượt quay hôm
nay` → `20:44 Đã đủ lượt hôm nay … Vòng Quay Phúc Vận` → `20:51–20:54 Bỏ qua … Vòng Quay Phúc
Vận`. Mất im lặng: mọi dòng nhật ký đều xanh, vì theo chỗ đứng của runner thì nó đã làm đúng.

Thuốc là một cổng THỨ BA trong `dailyQuota.mjs`, hẹp đúng bằng chỗ hỏng: `PEER_GATED_QUEST_IDS`
— những nhiệm vụ mà「hết lượt」chỉ trả lời cho HIỆN TẠI chứ không cho cả ngày. Lời khai của
chúng chỉ vào sổ khi `peersDoneForQuota` xác nhận mọi nhiệm vụ ngày KHÁC trong kế hoạch đã vào
sổ; lúc ấy điều kiện mở lượt cuối đã thoả, nên「vẫn hết lượt」mới thật là hết. Cờ mặc định là
`false` — phía an toàn: quên truyền thì cùng lắm mở thừa một trang, ngả nhầm chiều kia là mất
hẳn một vòng quay mỗi ngày.

Giá phải trả, đã cân: một hai lượt ghé thừa vào cuối ngày, và `nothingLeftToday` (nhánh không
mở trình duyệt) tới muộn hơn chừng ấy. Nếu một nhiệm vụ ngày hỏng cả ngày thì vòng quay ở trạng
thái chờ cả ngày — đúng như vậy, vì lượt cuối kia có thể mở ra ngay khi nhiệm vụ ấy chạy được.

**Bản desktop không cần sửa gì**: `AccountRunner` không có sổ, nó ghi log rồi quay lại ở vòng
sau — đúng như XML doc của `LotteryWheel` đã dự tính («a later visit's business»). Cái bẫy sinh
ra từ chỗ bản web thêm sổ mà không hỏi lại giả định ấy.

## 0.93.0 — gỡ khối dặn dò dưới ô soạn bản tin

Tông chủ yêu cầu gỡ bốn gạch đầu dòng nằm dưới ô soạn bản tin (tab Bản Tin, trang Tông Môn).

Ba điều chúng từng nói vẫn ĐÚNG y nguyên — hành vi không đổi một dòng nào — nên chúng dời vào
bình chú đầu `ChangelogPanel.tsx`, chỗ người sửa mã đọc: ô rỗng = trả về danh sách gốc; gỡ một
mục là gỡ hẳn, gõ lại số bản là lấy lại; mục của bản phát hành sau vẫn tự hiện. Xoá thẳng mà
không chép lại chỗ nào là để người sau phải suy ra ba luật ấy từ hai hàm `mergeReleaseNotes` và
`hiddenVersionsFor`.

Dòng cảnh báo「Chưa có mục nào cho v0.93.0」thì GIỮ: nó không phải lời dặn chung chung mà là một
phép đo trên đúng bài đang gõ, và nó chỉ hiện khi có chuyện.

## 0.92.0 — nhãn khôi lỗi trở lại đúng nghĩa: chỉ nói khi CÓ máy đang cầm

Bản 0.91.0 hiểu sai ý tông chủ. Câu「hiển thị loại khôi lỗi đang đảm nhận」được đọc thành「nói cho
mọi dòng, kể cả dòng chưa ai nhận」, nên dòng đang nghỉ mang một nhãn DỰ ĐOÁN suy từ「Giao đàn
cho」: `chờ tông môn`, `chờ máy nào rảnh`. Tông chủ bác ngay trong ngày — chỗ ấy cần **tên khôi
lỗi**, mà một dòng chưa ai nhận thì chưa có tên nào để mà nói.

Nay luật gọn lại còn một câu: **có máy đang cầm thì nói tên, không thì im.**

| dòng | nhãn |
|---|---|
| đang chạy, tông môn | `khôi lỗi tông môn` (+ tên máy khi người xem được biết) |
| đang chạy, máy nhà | `khôi lỗi máy nhà` (+ tên máy) |
| đang nghỉ · đang xếp hàng · đã tắt | *(không nhãn)* |

Tên hạng đứng TRƯỚC tên máy chứ không bị nó thay: một chuỗi id trần trụi không nói được đó là máy
của tông môn hay máy nhà ai đó, mà đấy mới là điều cái nhãn này sinh ra để trả lời.

Cột trạng thái vốn đã kể phần chờ đợi —「Đang nghỉ — tới lượt lúc …」,「Chờ máy nhà · thứ 2」— nên
nhãn dự đoán ở đuôi dòng vừa thừa vừa mang hình dạng một lời hứa. Đây cũng đúng bài học 0.83.0:
dòng đang nghỉ KHÔNG được đeo tên máy vì cái tên ấy chỉ là phỏng đoán. Nay nó không đeo gì cả.

Gỡ luôn `ownerPref` khỏi `QueueEntry` và `normalizeOwnerPref` khỏi lớp thuần — cả hai sinh ra chỉ
để nuôi nhãn dự đoán, giữ lại là nuôi mã chết.

`verify:queue-pools` còn **31 khẳng định** (0.91.0 phình lên 40 vì mấy ca dự đoán). Hai ca đột
biến đã thử, cả hai đỏ đúng chỗ: cho dòng chưa ai cầm cũng ra nhãn; và để id trần trụi thay tên hạng.

## 0.91.0 — mỗi dòng Hàng Đợi nói ra AI ĐANG ĐẢM NHẬN nó

Tông chủ nêu: bảng Hàng Đợi cần hiện loại khôi lỗi đảm nhận từng dòng. Đo trước khi sửa — chụp
bảng trên trạm đang phục vụ — thì thấy đúng chỗ hụt: `0 đang chạy · 0 chờ tới lượt · 10 đang
nghỉ`, và **mười dòng ấy không mang nhãn nào cả**. Nhãn cũ chỉ hiện khi đã có máy CẦM đàn, mà
「đang nghỉ」lại là trạng thái thường gặp nhất của bảng.

**Hai sự thật khác hẳn nhau, và đó là toàn bộ cái khó.** Dòng đang chạy có một cái máy thật đang
cầm nó — đó là SỰ KIỆN. Dòng đang nghỉ thì chưa ai cầm; thứ duy nhất biết được là HẠNG máy nào đủ
tư cách nhận, suy từ lựa chọn「Giao đàn cho」của chủ đàn — đó là DỰ ĐỊNH. Trộn hai thứ ấy vào một
câu chữ chính là cái sai bản 0.83.0 đã phải đi vá (dòng đang nghỉ đeo tên máy sẽ chạy nó, người
đọc tưởng đàn đã được đặt chỗ trước).

Nên chúng mang hai hình dạng khác nhau, và cờ `planned` là thứ giao diện dùng để vẽ khác nhau:

| dòng | nhãn | dáng |
|---|---|---|
| đang chạy, tông môn | `tông môn · <tên máy>` (hoặc `tông môn` khi người xem không được biết tên) | đậm |
| đang chạy, máy nhà | `<tên máy>` hoặc `máy nhà` | đậm |
| chưa ai cầm | `chờ tông môn` · `chờ máy nhà` · `chờ máy nào rảnh` | nhạt hơn, luôn mở đầu bằng「chờ」|
| đã tắt | *(không nhãn)* | — |

Dòng ĐÃ TẮT không mang nhãn nào: nó chỉ nán lại 30 phút để có chỗ bấm Bắt Đầu, nên một câu
「chờ …」ở đó là hứa một lượt chạy sẽ không bao giờ tới.

Luật nằm ở `validation/queueAssign.ts` — **thuần và không import gì**, vì `QueueBoard` là
`"use client"`: đặt nó trong `services/queue.ts` là kéo cả client database vào bundle trình duyệt
(bài học đã chép ở `validation/retention.ts` và `worker/version.ts`). `QueueEntry` vì thế mang
thêm `ownerPref`, đi CÙNG `workerKind` chứ không thay nó — một bên là ai đang cầm, một bên là ai
được phép cầm.

Giá trị `workerPref` lạ đọc như `any` (fail-open), cùng lối `queuePoolOf` và `mayServe`: sửa tay
database ra một chuỗi không ai biết thì đàn vẫn được kể là ở hàng chung, thay vì mang một nhãn hẹp
hơn sự thật.

`verify:queue-pools` lên **40 khẳng định** (+14). Hai ca đột biến đã thử, cả hai đỏ đúng chỗ: bỏ
nhánh「dòng đã tắt」; và bỏ fail-open cho giá trị lạ.

Kèm một câu chữ tông chủ yêu cầu gỡ khỏi thẻ Khôi Lỗi:「và với hầu hết mọi người thì đó đúng là
cách nhàn nhất」.

## 0.90.0 — khôi lỗi trọ thôi khai「1.0.0」, và lưới chặn lockfile lệch bản

Tông chủ phát hiện: mọi khôi lỗi trọ trên bảng Khôi Lỗi đều đứng im ở `1.0.0`. Không phải chúng
cũ — mà `renderPackageJson` ghi CỨNG chuỗi ấy vào `package.json` của kho sinh ra, còn
`readOwnVersion` của worker thì đọc đúng tệp đó rồi khai lên sổ điểm danh.

Hệ quả không chỉ là một con số xấu: **cột「lệch bản」của dashboard mù hẳn với nhóm máy này.** Bảy
kho dựng ở bảy thời điểm, mang bảy đời mã khác nhau, đều hiện một con số — nên câu hỏi「máy nào
đang chạy mã nào」không có chỗ nào trả lời được. Chính vì thế lượt truy vụ Luyện Đan hôm 14/08 đã
phải đi vòng qua GitHub API đọc `profile.json` của từng kho.

Nay `package.json` của gói mang **số bản của kho gốc lúc phát hành**, nên mỗi lượt `github:deploy`
tự cập nhật con số ấy. Không có thói quen nào phải nhớ: nó là một dòng trong bộ dựng gói.

**Cái bẫy đi kèm, và lưới chặn nó.** `npm ci` ĐỐI CHIẾU `package.json` với `package-lock.json` rồi
từ chối chạy khi hai bên lệch — và nó từ chối trên runner, tức mọi khôi lỗi chết cùng một lúc ở
một chỗ không ai đang nhìn. Từ khi số bản thôi là hằng số, cửa lệch ấy mở ra thật: lượt phát hành
sinh lockfile TRƯỚC rồi mới dựng gói, nên chỉ cần hai chỗ đọc số bản khác nhau một nhịp là hỏng.

Vá bằng hai việc, không phải một: (1) cả hai chỗ nay gọi CÙNG một hàm `renderPackageJsonFor`, nên
không còn hai bộ tham số để mà trôi; (2) `buildKhoiloiPayload` đối chiếu số bản trong lockfile với
số bản vừa đóng dấu, lệch thì NÉM kèm cả hai con số và nói thẳng hậu quả. Lockfile không khai số
bản (bản cũ, tệp lạ) thì im lặng cho qua — đây là lưới bắt lệch, không phải phép soát định dạng.

`verify:github-deploy` lên **56 phép kiểm** (+8). Hai ca đột biến đã thử, cả hai đỏ đúng chỗ: quay
lại hằng số `1.0.0`; và gỡ lưới lockfile lệch bản.

## 0.89.0 — Khoáng Mạch (schema 60): chín rồi mới hành động, phù 1 lá/ngày, và lời chia tay con số「2 lần」

Bản ghi thứ hai (`khoang-mach-20260815-153847`, 15/08) ngắn mà nặng ký, ba điều nó dạy:

**Trần ngày là thứ duy nhất đáng tin.** Hôm 14/08 trần là 300 Tu Vi + 100 Tinh Thạch — vừa vặn
hai lần nhận, và con số「tối đa 2 lần/ngày」lọt vào doc từ đó. Hôm 15/08 trần là **600/200** —
ba lần nhận. Ghi chú người ghi hình:「giới hạn này thay đổi mỗi ngày」. Engine vốn đã dừng theo
trần (không theo đếm lần), nên phần sửa là gỡ con số 2 khỏi mọi doc/hint, và trỏ phép đọc trần
vào selector đích danh mới lộ ra (`.stats-container` với `.stat-tuvi`/`.stat-tinhthach`) thay
cho quét chữ toàn body — giữ đường quét-chữ làm lối lui vì site đã dời tên miền hai lần trong
hai ngày (`.one` → `.so`).

**Chín rồi mới hành động** (yêu cầu 15/08). Trước đây cụm đoạt chạy mỗi lượt ghé đủ ngưỡng, bất
kể chu kỳ đào tới đâu. Nay mọi lượt mở khoáng mạch đều quét dòng mình TRƯỚC; chưa「Đạt tối đa」
thì không mua, không đoạt, không nhận — chỉ đọc đồng hồ rồi nhường browser. Cờ「chín」(`ripe`)
tách khỏi cờ「đáng nhận」(`max`, do ngưỡng chốt lời quyết) có chủ ý: mua phù và đoạt mỏ chính là
thuốc NÂNG bonus, chúng phải được phép chạy đúng lúc ngưỡng chốt lời đang treo — đoạt xong bonus
100%→120% là cửa chốt tự mở trong cùng lượt, và bộ smoke có một bài đóng đinh đúng cảnh ấy.

**Phù thành lựa chọn riêng, một lá mỗi ngày.** `buyPhu` tách khỏi `hostMode` (phù phục vụ cú
chốt lời, không riêng gì đoạt); suất ngày ghi vào sổ trình duyệt NGAY LÚC QUYẾT chứ không đợi
toast xác nhận — một lượt mua trượt vì hết tiền cũng tiêu suất, đổi lại không bao giờ mua đúp.
Hai giới hạn nói thẳng trong doc: đổi hồ sơ trình duyệt là sổ về trắng (trần cứng còn lại là 3
lượt tấn công/ngày của site), và「ngày」theo đồng hồ máy, có thể lệch múi giờ reset của game.

Fixture lượt này lại bắt được một lỗi thật trước khi nó kịp sống: sổ mỏ mở lại phải về TRANG 1
(bằng chứng: click#239→#242 của bản ghi 14/08 đọc「Trang 1/3」), fixture bản đầu giữ nguyên trang
cũ và cả năm bài đoạt đỏ với `owner=false` — đúng cái chết mà flow thật sẽ chết nếu viết sai
chiều ngược lại. Smoke 355 bài xanh; probes.json của bản ghi 15/08 còn cho một món quà: chính
engine đã chạy trên site thật ở tên miền mới, selector schema-59 sống nguyên.

## 0.88.0 — xoá một mục bản tin là XOÁ THẬT, mà mục của bản sau vẫn tự hiện

Bản 0.87.0 nói thẳng một giới hạn:「xoá một mục vốn có trong tệp mã thì nó mọc lại」— và giải
thích rằng đó là cái giá của việc mục ở những lượt phát hành sau vẫn tự hiện. Tông chủ bác:
xoá phải dính.

**Hai điều ấy kéo ngược nhau, nên chỗ giải không nằm ở luật gộp.** Cho「sổ thắng trọn gói」thì
xoá dính, đổi lại mọi mục của các lượt phát hành SAU bị chôn sống — đúng cái bẫy 0.87.0 dựng ra
để tránh. Chỗ giải là một danh sách thứ hai: **`hidden`, những số bản đã bị gỡ**.

Nó được tính lúc LƯU, từ chính những mục ĐANG CÓ trong danh sách viết sẵn (`hiddenVersionsFor`):
mục nào của tệp mã mà bài vừa gõ không nhắc tới thì coi như đã gỡ. **Số bản ra đời SAU lượt lưu
ấy không nằm trong phép tính**, nên nó vẫn tự hiện. Hai điều cùng đúng, không phải chọn một.

Ba chi tiết quyết định hình dạng, và cả ba đều có ca riêng trong lưới kiểm:

- **Bia mộ KHÔNG chặn phần ghi đè.** Gõ lại số bản đã gỡ vào ô là cách người ta lấy lại một mục;
  nếu lúc gộp cũng lọc theo bia mộ thì cách ấy im lặng không ăn — đúng loại hỏng khiến người
  dùng tưởng ô nhập bị kẹt. Bia mộ cũng tự rụng ở lượt lưu kế, vì phép tính chỉ nhìn thứ đang
  VẮNG MẶT; không có danh sách tích luỹ nào phải đi dọn tay.
- **Ô RỖNG là ngoại lệ có chủ ý**: nó xoá cả phần ghi đè lẫn bia mộ, tức「trả bản tin về đúng
  danh sách đi kèm mã」. Đọc ô rỗng theo luật chung sẽ ra「gỡ sạch mọi mục」— một cú bấm làm trắng
  bản tin, mà không ai gõ Ctrl+A rồi Delete với ý định ấy.
- **Trần của `hidden` rộng gấp đôi `MAX_NOTES`**: nó tích theo lịch sử phát hành chứ không theo
  số mục đang hiện. Vẫn có trần, vì đây là biên tin cậy.

`verify:changelog` lên **175 phép kiểm** (+21). Hai ca đột biến đã thử, cả hai đỏ đúng chỗ: bỏ
phép lọc bia mộ lúc gộp → mục đã gỡ mọc lại; chôn tất kể cả mục còn giữ → sai ngay ca đầu.

## 0.87.0 — Gia chủ sửa được bản tin, mà mục của những lượt phát hành SAU vẫn tự hiện

Bản 0.86.0 chốt「bản tin là một tệp mã, cố ý không sửa được từ giao diện」và nói rõ đó là giá đã
cân nhắc. Tông chủ bác ngay hôm sau: sửa một dòng chữ không đáng phải chờ một lượt phát hành.
Nay có tab **Bản Tin** trong trang Tông Môn.

**Cái bẫy của việc cho sửa, và luật chọn để tránh nó.** Cách hiển nhiên nhất là「có sổ thì dùng
sổ」— và nó hỏng theo kiểu im lặng: một lượt sửa tay hôm nay CHÔN SỐNG mọi mục viết ở những lượt
phát hành sau, bản tin đứng im vĩnh viễn mà không ai hiểu vì sao. Nên luật là **cùng số bản thì
sổ thắng, số bản chỉ có trong tệp mã thì lấy nguyên** (`mergeReleaseNotes`, thuần). Cái giá phải
nói thẳng, và giao diện nói tại chỗ: **xoá một mục vốn có trong tệp mã thì nó mọc lại**. Sửa lời
thì giữ. Hai điều ấy là một — không có cách nào vừa để mục mới tự hiện vừa cho xoá vĩnh viễn mà
không đẻ ra một khái niệm thứ ba.

**MỘT Ô CHỮ, không phải biểu mẫu lặp.** Bốn việc người ta cần — sửa lời, thêm mục, bỏ mục, đổi
thứ tự — trong biểu mẫu lặp là bốn cụm nút và một mớ state; trong một ô chữ thì là gõ. Cú pháp
giữ đúng thứ người ta vốn viết trong ghi chú (`0.87.0 · 2026-08-14`, rồi mỗi ý một dòng `-`), lỗi
mang **số dòng**, và ô rỗng là câu trả lời hợp lệ nghĩa là「thôi đè, trả về danh sách gốc」— nhờ
vậy nút「về bản gốc」không cần tồn tại. Khối **xem trước** ngay dưới ô đọc bằng CHÍNH hàm server
dùng, nên thứ hiện ra là thứ sẽ được lưu, không phải một phép dựng lại gần đúng.

**Không quyền mới, không migration.** `saveChangelogAction` mở đầu bằng `requireAdmin()` y như
sáu form cài đặt anh em của nó, và dữ liệu nằm trong `app_settings` — thứ đã đi theo mọi lượt
chuyển trạm. Tab vì thế KHÔNG gác thêm `hasPermission` nào: dựng một tab chỉ hiện với một quyền
mà action lại không đòi quyền ấy là một lời hứa suông.

**Một chỗ suýt sai, bắt được lúc soi lại diff: NGÀY CÓ DẤU GẠCH BÊN TRONG.** Mẫu tách đầu mục
viết gọn thành `[·\-|]` thì với `0.9.0·2026-08-10` (không khoảng trắng) phép khớp tham lam lùi
tới dấu gạch CUỐI — cắt ngay giữa cái ngày, ra số bản `0.9.0·2026-08` và ngày `10`. Nay `·` và
`|` nhận mọi dạng, còn `-` thì ĐÒI khoảng trắng hai bên. Hai ca hồi quy đóng đinh chuyện đó, và
ca đột biến (gộp lại thành một mẫu) làm lưới kiểm đỏ đúng dòng.

`verify:changelog` lên **154 phép kiểm** (+55): mỗi ngả từ chối của `reviewNotes` một ca, phép
đọc chữ có ca khứ hồi (chữ → danh sách → chữ, không đổi một ký tự), ba dấu phân cách, lỗi kèm số
dòng, và phép gộp hai nguồn. Hai ca đột biến đã thử: cho sổ thắng trọn gói → đỏ; gộp ba dấu vào
một mẫu → đỏ.

Ràng buộc ở Zod (`app_settings.changelog`) CỐ Ý lỏng hơn `reviewNotes`: đó là biên tin cậy, chỉ
chặn thứ làm phình document hay sai kiểu. Luật biên tập gác ở cửa ghi. Siết cả hai nơi bằng cùng
một con số nghĩa là một document hợp lệ hôm qua bị ném sạch hôm nay chỉ vì luật văn phong đổi.

## 0.86.0 — dấu bản thành cửa mở BẢN TIN, và một lưới kiểm ép「bump bản là phải có tin」

Dấu bản ở góc màn hình trước nay là một dòng chữ chết: đúng số, mà số bản thì chẳng nói cho ai
điều gì. Đạo hữu mở trang lên thấy「v0.85.0」và không có đường nào biết hôm nay cái gì vừa đổi —
trong khi mỗi ngày có bốn tới sáu lượt phát hành.

Nay nó bấm được, mở ra danh sách những gì vừa đổi, và có một chấm vàng khi bản mới chưa được xem.

**Bản tin là một tệp MÃ, không phải một bảng trong database** (`src/lib/changelog.ts`). Nó tả đúng
cái commit chở nó, nên đi cùng một lượt phát hành thì không bao giờ lệch: trang đang chạy bản nào
thì bản tin đúng bản ấy. Cất trong database thì nó thành một thứ sống riêng — sửa được lúc nào
cũng được, và có ngày tả một tính năng chưa lên, hoặc lên rồi mà chưa ai chép vào. Đổi lại, nó
KHÔNG sửa được từ giao diện: muốn đổi một dòng tin là phải phát hành lại. Đó là cái giá đã cân
nhắc, không phải chỗ bỏ sót.

**Hai tệp changelog, hai người đọc, và không được chép qua lại.** `CHANGELOG.md` viết cho người
sửa mã: dài, sâu, kể tên hàm và lần hỏng việc. Tệp mới viết cho đạo hữu: 1–3 dòng, kể cái người
ta THẤY. Luật viết đầy đủ — ngắn, tiếng người, không gọi tên thành phần bên dưới, không nghe như
máy viết — là ý tông chủ, chép trong bản ghi nhớ `changelog-cho-nguoi-dung`.

**`npm run verify:changelog` (99 phép kiểm, thuần) và cái nó bắt được ngay lượt chạy đầu tiên:**
mục mới nhất phải trùng `package.json`. Chạy lần đầu nó ĐỎ thật — một phiên khác vừa bump lên
0.85.0 mà chưa có tin. Đó đúng là lý do luật này tồn tại: quên viết tin không để lại dấu vết nào
khác ngoài một dấu bản khai số mới bên cạnh một bản tin đứng im.

Lưới ấy còn giữ: thứ tự giảm dần so bằng SỐ chứ không bằng chuỗi (`0.9.0` > `0.10.0` theo chuỗi,
mà sai), ngày không nằm ở tương lai, và hai danh sách chặn — chữ của máy (`database`, `worker`,
`schema`…) lẫn khuôn sáo máy móc (`chúng tôi rất vui mừng`…). Hai danh sách ấy cố ý NGẮN: chúng
bắt loại rò rỉ thô — chép thẳng một dòng `CHANGELOG.md` sang — chứ không làm trọng tài văn phong.
Ca đột biến đã thử, cả hai đỏ đúng chỗ: nhét chữ `database` vào một dòng, và đảo thứ tự hai mục.

**Chấm báo tin đọc `localStorage`, và ba trạng thái của nó mới là phần đáng đọc.** Chuỗi bản =
đã xem; `null` = chưa từng mở (báo có tin, đúng sự thật); `undefined` = KHÔNG ĐỌC NỔI kho (Safari
riêng tư, cookie bị chặn) → **im lặng**. Một chấm không bao giờ tắt được vì không ghi nổi trạng
thái là thứ người ta học cách phớt lờ, và một khi đã phớt lờ thì nó hết tác dụng cho mọi lần sau.
Mốc「đã xem」ghi NGAY lúc mở chứ không đợi lúc đóng: đọc xong rồi bỏ tab là chuyện thường.

Phần bấm được nằm ở một tệp `"use client"` RIÊNG (`ChangelogTag`), còn `AppVersion` vẫn là server
component: gắn `"use client"` lên chính nó là ném nguyên `package.json` — gồm danh sách phụ thuộc
và mọi npm script — sang trình duyệt.

## 0.85.0 — Khoáng Mạch: ngưỡng % bonus riêng cho việc CHỐT LỜI (schema 59)

Trước bản này chỉ có một ngưỡng bonus, và nó gác việc **tiêu tiền để đoạt mỏ**. Không có cách
nào nói「mỏ đang cho ít quá, đừng nhận vội」— nên mọi chu kỳ đào đều bị chốt ngay khi chín, bất
kể mỏ đang cho 20% hay 120%.

Nay có ô thứ hai:「Ngưỡng % tu vi để đào」. Dưới ngưỡng thì **không mất gì** — phần đã đào treo
nguyên ở「Đạt tối đa」, lượt ghé thoát `onCooldown` hẹn 10 phút, chờ mỏ khá hơn (đổi chủ, ai đó
cắm phù). Mặc định `0` = luôn nhận, nên ngọc giản đã lưu không đổi hành vi.

**Hai ngưỡng fail ngược chiều nhau, và đó là chủ ý** — đây là phần đáng giữ lại của bản này:

| ngưỡng | gác việc | đọc hụt % bonus thì |
|---|---|---|
| `minBonus` (mới) | chốt lời — có nhận thưởng không | **vẫn nhận**, kêu to trong nhật ký |
| `hostMinBonus` (cũ) | tiêu tiền — có mua phù + đoạt không | **không đoạt** |

Cửa tiêu tiền hỏng mà im lặng không tiêu là đúng. Cửa thu hoạch hỏng mà im lặng không thu thì
mỗi ngày mất trọn phần thưởng chỉ vì một cái `id` đổi tên — nên nó nhường đường, và nói rõ rằng
nó vừa nhường. Ngưỡng này là phép tối ưu, không phải hàng rào an toàn.

Cửa mới nằm **trong** chính script đã quyết định「nhận hay chờ」chứ không thành script thứ hai:
hai đoạn cùng mô tả một khoảnh khắc là hai lá cờ đua nhau. Và một tương tác đáng biết — cụm
đoạt chạy **trước** phép nhận, mà đoạt làm bonus tăng (100%→120% theo bản ghi), nên một lượt
đoạt có thể tự mở luôn cửa mà chính lượt ấy vừa đóng. Smoke 347/347, thêm 9 bài đóng đinh cả
năm nhánh (dưới ngưỡng treo · biên `≥` chứ không `>` · ngưỡng 0 · mất ô bonus · đoạt mở cửa).

## 0.84.0 — Khoáng Mạch rời kiếp stub (schema 58): 44 bước thật từ một bản ghi 46 phút, đủ hai hạng tài khoản

Khoáng Mạch nằm trong sổ từ lâu dưới dạng nhãn phỏng đoán bị chặn cứng ba tầng — vì chưa ai
ghi hình trang ấy. Bản ghi `khoang-mach-20260814-133812` (46 phút video, 64 click kèm selector,
6 action AJAX, 17 ghi chú của người ghi) trả đủ chứng cứ, và có ba chuyện đáng giữ lại giá:

**Trang mỏ sống trong iframe, nên bản ghi KHÔNG có body HTML của nó** — `dom/*.html` chỉ chụp
trang hub, còn thân trang trong `network.json` bị cắt ở 32KB đầu (toàn `<head>`). Fixture vì
thế dựng từ hai nguồn còn lại: selector thật của từng cú click (recorder xuyên được iframe) và
83 control từ các lượt quét trạng thái. Bài học: đừng chờ có `dom/` mới viết được fixture —
nhưng cũng đừng bịa; hai kho chứng cứ kia đủ và THẬT.

**Fixture bắt được một lỗi thứ tự ngay lượt smoke đầu**: cụm đoạt mỏ đứng sau phép tìm dòng
mình, mà phép tìm có thể lật sổ sang trang 2 — cụm đoạt tỉnh dậy trước một trang không có nút
Đoạt Mỏ và lặng lẽ trượt (mua không, đoạt không, vẫn nhận thưởng — nghĩa là hỏng KHÔNG một
tiếng động trên đàn thật). Dòng-mình-nằm-trang-2 là chi tiết cố ý của fixture, và nó trả công
ngay: sửa bằng dời cụm host lên trang 1 vừa mở sổ — cũng đúng thứ tự người ghi hình đã làm.

**Chu kỳ 30 phút không giữ browser**: quest thoát `onCooldown` với đồng hồ THẬT (30′ trừ thời
gian đã đào, ghi vào một node ẩn cho `ReadCooldownSeconds` đọc bằng chính bộ parse của engine),
khôi lỗi đi làm việc khác rồi ghé lại — đúng ghi chú của người ghi hình. Trần ngày (hai ô
Tu Vi/Tinh Thạch server render, cạn sau ~2 lần nhận) đi đường `alreadyDone` + sổ trần-ngày.

Đoạt mỏ (mua Linh Quang Phù + Đoạt Mỏ) là opt-in tiêu tiền thật, mặc định tắt, chặn thêm bởi
ngưỡng % người dùng đặt và trần 3 lượt tấn công/ngày của chính site. Hai điều bản ghi không trả
lời được — văn bản popup mua (bị cắt) và hành vi mua-lại-khi-phù-còn-hạn — nằm sau `Optional`
và được nói thẳng trong bình chú, không giả vờ đã biết.

Cấu hình theo khuôn Luyện Đan: hai twin `khoang-mach`/`khoang-mach-thuong`, mỗi tab một bộ
tuỳ chọn riêng (loại khoáng · tên mỏ gõ tay được, rỗng = đào tiếp mỏ đang ở · đoạt mỏ ·
ngưỡng %). Smoke 338/338, trong đó 6 script mới vào chốt so-từng-byte C#↔web.

## 0.83.4 — nhánh GIỮ ĐAN có tiếng nói (schema 57), vì một tính năng câm là một tính năng không kiểm chứng được

Tông chủ báo「phân giải đan n sao trở xuống không hoạt động」. Câu trả lời hoá ra là **engine vẫn
đúng** — và chuyện đáng ghi là phải mất bao nhiêu công mới nói được điều đó.

**Đường đi tới câu trả lời**, vì nó chính là khiếm khuyết:

| Giờ (14/08) | Việc | Snapshot lượt chạy |
|---|---|---|
| 02:48 | thu đan **4 sao** → **phân giải** | `keepStarsFrom = 0` |
| 03:20 | cấu hình được LƯU: VIP = 4 | — |
| 03:26 | thu đan 2 sao → phân giải ✔ đúng | `keepStarsFrom = 4` |

Viên 4 sao mất lúc 02:48 chạy dưới cấu hình `0` =「phân giải tất cả」; engine làm đúng thứ nó được
giao. Nhưng để chứng minh được câu ấy phải: kéo env production của trạm đang phục vụ, nối vào
database, `join` `job_events` với `automation_jobs.config_snapshot`, rồi đối chiếu với
`user_configs`. Không một dòng nhật ký nào tự nói ra.

**Vì sao không nói được:** ba kết cục của tính năng này thì hai cái đã có tiếng —「Thu được đan N
sao」và「Phân giải viên đan」— còn nhánh **GIỮ** thì hoàn toàn câm. Nhìn nhật ký không phân biệt nổi
「cửa giữ đã bật」với「cửa giữ chưa bao giờ chạy」, mà đó đúng là câu hỏi mọi báo cáo lỗi đặt ra.

**Vá:** một bước kể chuyện đứng NGAY TRƯỚC lượt đóng hộp, dùng CHÍNH cửa `textMatches` của lượt ấy:

> `!Giữ lại viên đan 4 sao — mức phân giải đã chọn không đụng tới nó`

Hai điều khiến nó không phải một dòng log tuỳ tiện:

- **Cùng một cửa với hành động.** Lệch cửa là kể một đằng làm một nẻo — nhật ký nói「đã giữ」trong
  khi bước dưới vẫn đi phân giải. `verify:luyen-dan-stars` so `when` của hai bước bằng nhau.
- **Script tự đo bề rộng hộp.** `conditionProbe` lùi về `els[0]` khi không phần tử nào đang hiện,
  nên một hộp cũ còn nằm trong DOM có thể trả lời thay cho viên đan không ai mở — và một dòng
  tường thuật NÓI DỐI còn tệ hơn im lặng. Ca đột biến đã thử: vô hiệu phép đo ấy → script đỏ đúng
  ở ca「hộp đang ẩn」.

`verify:luyen-dan-stars` nay **21 phép thử** (+7), vẫn chạy trên markup chép nguyên văn từ bản ghi
và vẫn lấy script TỪ `profile.json` chứ không chép tay. Một phép đếm cũ phải sửa theo: nó đếm SỐ
CỬA và mong đúng 2, trong khi từ nay mỗi twin có hai bước dùng chung một cửa — nay đếm theo NHIỆM
VỤ, giữ nguyên nghĩa「không twin nào được mất cửa」.

**Schema 56 → 57 ở cả ba chỗ** (`DefaultQuestProfile.cs`, `profile.json`, chốt trong smoke). Bước
mới không đổi hành vi một byte nào, nhưng vẫn phải bump: desktop chỉ thay hồ sơ đã lưu khi schema
tăng, và một máy đứng ở 56 sẽ tiếp tục giữ đan trong im lặng — tức vẫn mang đúng khiếm khuyết vừa vá.

Nguồn sửa ở `jarvis-hh3d-pc/…/DefaultQuestProfile.cs` (một khối, sinh ra cả hai twin), rồi vá TAY
sang `profile.json`: diff 25 dòng thêm + 1 dòng schema, escape đúng kiểu bộ xuất .NET
(`>`, `'`, mọi ký tự ngoài ASCII), CRLF nguyên vẹn — không xuất đè cả tệp.

**Hai điều đáng biết, không nằm trong mã:**

- **Tab「Tài khoản thường」là một bộ cấu hình RIÊNG.** Đặt mức giữ ở tab VIP không đụng tới nó. Đo
  14/08: tài khoản `ironstark` của tông chủ là hạng VIP nên dùng bộ VIP; nhưng ai chạy tài khoản
  hạng `free` mà chỉ chỉnh tab VIP thì vẫn đang phân giải sạch.
- **Khôi lỗi trọ trên GitHub mang bản sao ĐÔNG LẠNH** của engine, nên bước kể chuyện này không tới
  chúng cho tới khi kho được dựng lại. VM tông môn thì cài đè là có.

## 0.83.3 — lượt chuyển trạm chết vì trạm gương thiếu migration, và cái chết ấy không chỉ được ra thủ phạm

Lượt chuyển sang `auto-hh3d-1` dừng ở bước cuối với đúng một câu:「**workers: LỆCH NỘI DUNG — dừng,
bảng điều phối chưa lật**」. Câu ấy đúng, và nó vô dụng: nội dung lệch ở đâu, vì cái gì, chữa thế
nào — không có chữ nào.

**Đo ra thủ phạm trong ba mươi giây, bằng một lượt hỏi `information_schema` trên cả năm trạm:**

```
auto-hh3d-2 (nguồn)   migration=28   workers(7): … last_assigned_at, max_jobs
auto-hh3d / -1/-3/-4  migration=27   workers(5): thiếu đúng hai cột ấy
```

Migration `0027` (bộ cân tải luân phiên, sáng cùng ngày) chỉ được áp lên trạm ĐANG PHỤC VỤ. Đây
đúng là cái bẫy `deploy:all` đã cảnh báo từ 11/08 —「một lượt phát hành có migration là N lần
migrate」— chỉ là chưa ai có công cụ để làm N lần ấy.

**Vì sao nó im tới tận bước cuối.** `copyTablePage` chép qua `json_populate_recordset`, mà hàm ấy
**bỏ qua mọi khoá JSON không có cột tương ứng ở đích**. Nên lượt chép báo xanh, đủ số dòng, không
một lời than — rồi `verifyTable` mới thấy `to_jsonb(t)` hai bên khác hình dạng. Cái sai xảy ra ở
bước 3 và chỉ kêu ở bước 5, sau khi đã đóng cửa phát việc, chờ đàn cạn, xoá sạch đích và chép xong
11 bảng.

### Ba việc, và việc thứ hai mới là việc đáng làm

**1. Hàng rào SCHEMA đứng trước lượt truncate** — `reviewColumnDrift` (thuần) so tên + KIỂU của
từng cột trong 11 bảng được chép, rồi gọi tên đúng thứ còn thiếu:

> `Schema đích lệch schema nguồn — workers: thiếu ở đích last_assigned_at, max_jobs; Chạy migration
> lên database của trạm đích rồi thử lại.`

So như TẬP HỢP chứ không so thứ tự — `to_jsonb` sinh jsonb, mà jsonb tự chuẩn hoá thứ tự khoá, nên
chặn theo thứ tự là chặn oan một lượt chuyển hoàn toàn lành. Lệch KIỂU cũng bị bắt: `to_jsonb` in
`2` cho `integer` và `"2"` cho `text`, tức cùng một kiểu hỏng mà không cột nào thiếu để nhìn ra.

**Hàng rào đứng ở HAI chỗ, và đó không phải thừa.** Ở `beginSwitchAction` (cửa vào) để đừng bế quan
cả tông môn rồi chờ đàn cạn cho một lượt đằng nào cũng chết; và trong `truncateAll` (điểm không
quay lại) vì giữa hai mốc ấy là cả pha chờ, đủ dài để ai đó áp một migration lên một bên.

**2. `npm run db:migrate:all`** — áp migration lên MỌI trạm trong sổ, mỗi trạm một lượt gọi chính
`migrate.mjs` với `DATABASE_URL` riêng. Không chép lại phần migrate vào đây: hai đường migrate là
hai đường sẽ trôi khỏi nhau, mà thứ trôi ở đây là DDL trên dữ liệu thật. Một trạm hỏng không giữ
những trạm còn lại ở lại phía sau, nhưng mã thoát cuối cùng vẫn ĐỎ — vì「bốn trên năm」chính là
trạng thái đã đẻ ra bản vá này. Có `--dry-run`.

**3. Chạy thật, và đo lại:** 5/5 trạm nay ở `migration=28`, `workers` đủ 7 cột. Lượt chuyển trạm
đã hết chỗ vấp.

### Kiểm chứng

`npm run verify:mirror-tables` — 21 khẳng định (+12), vẫn thuần, không database. Ca chính dựng lại
ĐÚNG hai bộ cột đo được hôm nay chứ không phải một cảnh giả định, và đóng đinh rằng lời từ chối
phải gọi tên **cả hai cột**, **tên bảng**, và **việc phải làm**. Ca đột biến đã thử: bỏ nhánh
「thiếu ở đích」→ script đỏ đúng ở ca cảnh-thật. Ba biên còn lại: đích migrate TRƯỚC nguồn cũng bị
chặn (và nói đúng chiều), đảo thứ tự cột thì KHÔNG phải lệch, bảng ngoài sổ chép (`notices`) lệch
bao nhiêu cũng không phải việc của hàng rào này.

## 0.83.2 — lượt cào bỏ hai cột truyền tải, và LUẬT CHỌN cột đổi nghĩa

Tông chủ chốt bỏ `Fast Origin Transfer` và `Fast Data Transfer` khỏi bảng cào. Mười cột còn **tám**.

Thứ đáng ghi ở đây không phải hai dòng bị xoá, mà là **luật chọn đã đổi nghĩa**. Bản 0.82.8 chọn
theo một tiêu chí khách quan — „mọi cột CÓ HẠN MỨC trên gói Hobby, tức mọi chỗ có thể chạm trần" —
và danh sách mười cột là hệ quả của tiêu chí ấy. Hai cột vừa bỏ thì **đều có hạn mức**. Nên từ bản
này danh sách không còn suy ra được từ một luật nào nữa: nó là thứ tông chủ muốn NHÌN. Bình chú ở
`WANTED_TITLES` nói thẳng điều đó, kèm một câu dặn đừng „sửa lại cho đủ" — vì người đọc bản cũ mở
trang Usage ra, thấy hai cột có trần đứng ngoài danh sách, sẽ tưởng mình vừa bắt được một thiếu sót.
Một phép kiểm đóng đinh nốt: không ai được lặng lẽ thêm chúng lại.

Kèm theo là một món hời không cố ý, và nó **khép lại câu hỏi bỏ ngỏ của 0.83.1**. Đúng hai cột này
là cặp đã làm trạm `auto-hh3d-3` đỏ ở lượt 18:04 — và đỏ y hệt ở lượt 17:30 trước đó — tức hai cột
mọc chậm nhất trang. Mục 0.83.1 kết lại bằng „vì sao chúng vắng mặt thì **chưa biết**, lượt cào kế
sẽ in ra tên gần giống". Nay không cần biết nữa: nhịp „đợi thôi mọc" không còn chờ chúng, nên bớt
đúng hai chỗ hay bắt hụt.

Chúng vẫn nằm nguyên trong trang mẫu của phép kiểm, và đó là chủ ý: hai dòng ấy là **hai dòng duy
nhất** trong trang mẫu có nấc kế của gói trả tiền (`1 TB` đứng ngay sau `100 GB`), nên chúng còn
gánh phép kiểm „nấc kế không bị nhận nhầm thành hạn mức". Bị loại ở bước CHỌN, không phải bước cắt
chữ — và phép kiểm mới nói đúng câu đó: đọc được mà không đẩy đi.

Một phép kiểm phải đổi chủ thể vì chuyện này: ca NBSP trước lấy `Fast Data Transfer` làm cột được
chọn, nay chuyển sang `Fluid Provisioned Memory` — cùng phép thử, khác cột. 45 phép kiểm (+3).

Sổ đã cào trước bản này vẫn giữ đủ mười dòng cho tới lượt cào kế; popup render theo bảng nhận được
nên không hề gì, chỉ là hai trạm cạnh nhau có thể lệch số dòng trong vài giờ.

## 0.83.1 — phép gợi ý tên câm ở đúng lần đầu được gọi thật

Lượt cào đầu tiên chạy với bản 0.82.8 (18:04, bấm tay) cho cả hai tin. Tin lành: ba trạm đẩy về
**đúng 10 meter**, gồm cả ba cột `Image Optimization` — tức danh sách tên chép từ ảnh chụp khớp với
trang thật, thứ chỉ một lượt chạy thật mới trả lời được. Tin còn lại: trạm `auto-hh3d-3` đỏ vì
thiếu `Fast Origin Transfer` và `Fast Data Transfer` — **đỏ y hệt ở lượt 17:30, tức TRƯỚC bản vá,
nên đây là chuyện có sẵn** — và dòng chẩn đoán mới toanh của 0.82.8 in ra: *„Không thấy tên nào gần
giống trong 51 meter đọc được".*

Nó nói sai, và nó sai ở đúng ca nó sinh ra để phục vụ. `nearMisses` bản đầu so **từ ĐẦU** của tên,
nên một cái tên rút gọn kiểu `Data Transfer` không được coi là gần giống `Fast Data Transfer`. Một
phép gợi ý chỉ chạy đúng khi cái tên gần như không đổi thì chẳng gợi ý được gì: cú đổi tên càng
mạnh, nó càng câm.

Nay so theo **TỪ CHUNG**, xếp hạng theo số từ chia được, chặn ở 8 dòng. Và nó **chọn nhớ hơn chọn
đúng** một cách có chủ ý: chia đúng một từ cũng được nêu (`Blob Stored Data` lọt vào vì chữ `data`),
nhưng bị xếp sau. Một cái tên thừa ở dòng cuối tốn của người đọc một giây; một cái tên thiếu thì họ
phải đi mở Chromium — đúng việc hàm này sinh ra để khỏi phải làm. Phép kiểm đóng đinh cả ba mặt:
tên rút gọn phải bị nêu, tên chia nhiều từ nhất phải đứng đầu, và cái chia một từ phải nằm SAU chứ
không bị giấu. 42 phép kiểm (+4).

Còn vì sao hai cột ấy vắng mặt trên trang của `auto-hh3d-3` thì **chưa biết** — lượt cào kế sẽ in
ra tên gần giống, và đó là lúc trả lời được. Ba trạm còn lại vẫn đủ mười cột.

## 0.83.0 — việc chia cho khôi lỗi theo LUÂN PHIÊN, và đàn đang nghỉ thôi đeo tên máy

Luật cũ: ai hỏi trước lấy trước. Nó đúng suốt quãng tông môn có một-hai khôi lỗi, và sai hẳn từ
lúc có bảy — đo 13/08/2026: `tong-mon-khoiloi` đang cầm 6 trên 13 đàn, trong khi bốn khôi lỗi trọ
vừa dựng thì rảnh. Không cái nào làm gì sai cả: cái vừa xong việc là cái hỏi sớm nhất, nên nó vơ
liền đàn kế tiếp trong nhịp 5 giây trước khi máy khác kịp gõ cửa. **Việc bị xếp theo NHỊP HỎI chứ
không theo SỨC CHỨA.**

Nay có một tầng phân công thật, `src/lib/services/dispatch.ts`:

- **Luân phiên theo `workers.last_assigned_at`** — ai lâu chưa được giao nhất thì tới lượt. Khôi
  lỗi vừa lên ca mang `null`, và `null` đứng ĐẦU hàng chứ không phải cuối: thêm một máy vào tông
  môn là nó có việc ngay từ vòng kế, không phải đợi hết một lượt của những máy đang chạy.
- **Máy chủ lần đầu biết trần ghế của từng máy.** `workers.max_jobs` do chính tiến trình khai ở
  mỗi lượt gõ cửa (`WORKER_MAX_JOBS`), cộng một phép đếm ghế đang bận — nên bộ cân tải không giữ
  lượt cho một máy đã đầy. Ghế bận chỉ đếm đàn còn NHỊP TIM TƯƠI: một tiến trình vừa khởi động
  lại bỏ rơi các dòng của kiếp trước, và đếm cả chúng thì nó bị coi là đầy ghế suốt ba phút đúng
  vào lúc rảnh nhất.
- **Van chống đói 20 giây.** Luân phiên đặt cược rằng khôi lỗi tới lượt sẽ hỏi việc trong vài giây
  tới. Cược ấy sai ở ca「tiến trình còn thở — nhịp tim của các đàn nó đang chạy vẫn điểm danh đều
  — nhưng vòng hỏi việc kẹt」, thứ sổ điểm danh không phân biệt nổi. Quá 20 giây (bốn nhịp hỏi bị
  lỡ) thì ai đủ tư cách cũng nhận được. Van bỏ qua phép tính LƯỢT, không bỏ qua TƯ CÁCH: một đàn
  「chỉ máy nhà」quá hạn ba ngày vẫn không rơi vào tay khôi lỗi tông môn.
- **`workerPref` rời khỏi SQL.**「Giao đàn cho」từng là mệnh đề `workerPrefFilter` nhét vào câu
  claim; nay nó nằm cạnh luật luân phiên trong cùng một hàm thuần — một bản để đọc, một bản để
  kiểm. Scope (khôi lỗi riêng chỉ thấy đàn của chủ mình) thì Ở LẠI trong SQL, vì nó là hàng rào
  PHÂN QUYỀN: đàn của người khác mang theo cookie game của người khác, thứ không được phép chỉ
  dựa vào một phép lọc ở tầng ứng dụng.

**Đàn đang nghỉ cooldown thôi đeo tên khôi lỗi.** `completeWorkerCycle` nhả `worker_id` về `null`
khi đàn quay lại hàng chờ, và migration `0027` dọn nốt những cái tên cũ. Trước bản này cả 12 dòng
đang nghỉ trên bảng Hàng Đợi đều đeo tên một khôi lỗi — một sự phân công KHÔNG CÓ THẬT, mà người
đọc hiểu thành「đàn tôi đã được đặt chỗ trước」. Việc gán nay xảy ra đúng lúc đàn thức dậy và bắt
đầu chạy, không sớm hơn một giây nào.

**`WORKER_MAX_JOBS = 2` cho MỌI khôi lỗi** — VM, Actions, khôi lỗi trọ. Số ghế từng là núm duy
nhất để dịch tải giữa hai máy (12/08: hạ VM từ 5 xuống 3 để nhường việc cho Actions); nay bộ cân
tải làm việc ấy tử tế hơn hẳn, nên con số ghế trở lại đúng nghĩa của nó: trần RAM của một cái máy.
Trần này còn được gác Ở MÁY CHỦ ngay khi bản web lên, kể cả với khôi lỗi chưa cập nhật — khôi lỗi
đời cũ không biết khai thì nhận trần chuẩn 2.

Nhân đây soát luôn `WORKER_QUEST_TABS`: **không dòng mã nào đọc biến ấy.** Nó là di sản của thời
còn chạy song song trong một đàn (nhánh ấy gỡ 12/08 để Mê Cung luôn chạy cuối), nên đặt nó bằng 3
hay 400 đều không đổi gì. Đã gỡ khỏi tài liệu VM để người sau khỏi vặn một cái núm không nối vào
đâu.

**Lưới kiểm.** `npm run verify:dispatch` — 35 phép kiểm trên hàm thuần, không cần database. Ba
lưới cũ chạm database (`verify:continuous`, `verify:daily-quota`, `verify:worker-pref`) phải sửa
theo, và chỗ sửa ấy lộ ra một khe đã âm thầm tồn tại từ trước: chúng dựng đàn ĐÃ TỚI GIỜ trên
database production, nơi sáu khôi lỗi thật hỏi việc mỗi 5 giây — nên một đàn kiểm mà chủ nó chưa
chọn「Giao đàn cho」là đàn hợp lệ trong mắt chúng. Ngày 14/08 đo được đúng cảnh ấy: một khôi lỗi
thật cầm mất đàn `virgin` giữa hai mục kiểm, và phép thử báo đỏ như thể luật phân công hỏng. Nay
đàn kiểm dựng ra ở trạng thái CHƯA tới giờ, và chủ chúng chọn「chỉ máy nhà」— cách ly bằng chính
luật của hệ thống, không bằng một cái cờ riêng cho phép thử.

## 0.82.8 — lượt cào Usage chỉ còn giữ mười cột có hạn mức, và phép cắt chữ của nó lần đầu được kiểm

Đạo hữu chỉ vào bảng Usage thật và chốt danh sách: mười cột CÓ HẠN MỨC, không hơn. Lượt cào trước
đây đẩy trọn ~54 meter của trang — phần lớn là số 0 của Queue, Sandbox, AI Gateway.

**Danh sách đổi ba chỗ so với `REQUIRED_TITLES` cũ:** bỏ `ISR Reads`, `ISR Writes`,
`Function Duration`; thêm `Image Optimization - Transformations`, `- Cache Writes`, `- Cache Reads`.
Ba cột bỏ đi không mất mát gì — hai cột ISR đứng ở 0 với kiến trúc hiện tại, còn Function Duration
thì Fluid làm nó đứng yên ở 0 (chính cột này đẻ ra vụ báo động「389% hạn」ngày 11/08).

**Cái lợi không nằm ở kích thước, nó nằm ở NHỊP CHỜ.** Vòng「đợi thôi mọc」trước đây đếm TỔNG số
meter, nên phần đuôi render lúc có lúc không cứ mọc thêm một dòng là nhịp đứng-yên bị đặt lại từ
đầu — chờ thêm một vòng vì một con số 0 mà không ai đọc. Nay nó chỉ đếm mười cột ấy, tức hết chỗ
cho cái hên xui từng đo được 56/61/49/40 meter qua bốn lượt liên tiếp.

**Phép cắt chữ rời sang `scripts/usageMeters.mts`, và đó mới là phần đáng kể của bản này.**
`vercelUsageFull.mts` gọi `chromium.launch()` ngay ở THÂN MODULE, nên nhập nó vào để thử một hàm là
mở một trình duyệt thật rồi treo ở đó — `parseUsageText` vì thế **chưa từng được kiểm một lần nào**,
dù nó là chỗ duy nhất quyết định con số nào được ghi vào sổ. Cùng hình dạng bài học đã buộc vòng
canh sổ điểm danh rời khỏi `removeGithubKhoiloi.mts` ở bản 0.82.5. Nay có `npm run
verify:usage-meters`: **38 phép kiểm thuần**, không mạng, không cookie, không Chromium, chạy trên
một trang mẫu dựng theo đúng ảnh chụp bảng thật.

Ba thứ phép kiểm ấy đóng đinh, cả ba đều là ca có thật chứ không phải phòng xa:

- **Nấc kế của gói trả tiền không được nhận nhầm thành hạn mức** (`1 TB` đứng ngay sau `100 GB`).
- **Tên meter xuất hiện HAI chỗ trên trang** — thanh điều hướng bên trái và thẻ số. Nên khi trùng
  tên thì lấy dòng CÓ HẠN MỨC, không lấy dòng đầu: một dòng ma của thanh điều hướng ghi vào sổ
 「Fluid Active CPU = 3」trông y hệt một con số thật. Đã thử cả hai chiều (dòng ma đứng trước, và
  đứng sau).
- **Gạch nối.** Ba cột mới mang một dấu `-` giữa tên, mà glyph ấy thì Vercel đổi lúc nào cũng được:
  so khớp nay chuẩn hoá en dash / em dash / dấu trừ toán học / khoảng trắng đôi / nbsp / hoa thường
  về một dạng. Thiếu một cột vì lệch đúng một ký tự nghĩa là mất số liệu vì một chuyện thuần trình
  bày — mà lượt cào chạy nửa giờ một lần, tức đỏ 48 lần một ngày. Ca ĐỘT BIẾN đi kèm giữ cho phép
  chuẩn hoá không nới thành đoán mò: `Cache Read` (thiếu chữ `s`) vẫn phải trượt.

Sổ ghi **TÊN CHUẨN** chứ không ghi chữ vừa đọc được, để hai trạm cào cùng một ngày không nói hai
thứ tiếng khác nhau.

**Và lượt đỏ nay tự khai chuỗi thật.** Thiếu cột thì ngoài danh sách thiếu, script in luôn những
tên GẦN GIỐNG đã thấy trên trang — ngày Vercel đổi chữ trên một thẻ, đó là dòng biến một lượt đỏ mù
thành một lượt sửa dài đúng một dòng. Không có tên nào gần giống thì nó nói ra điều khác hẳn: trang
chưa render xong, hoặc cookie chỉ mở được một phần trang.

Kèm một chỗ sửa nhỏ mà cũ: lượt tải-lại-thử-lần-nữa trước đây **cắm đầu lấy lượt sau**, nên một lượt
tải lại rơi đúng phút Vercel chậm sẽ báo thiếu nhiều hơn lượt đầu và đẩy người đọc đi tìm một cái
hỏng không tồn tại. Nay giữ lượt tốt hơn, và bảng thô đi kèm luôn thuộc về đúng lượt đang bị phán xử.

Giao diện thôi gọi nó là「bảng đầy đủ」— gọi vậy sau bản này là nói dối, người đọc sẽ đi tìm mấy cột
Queue/Sandbox và tưởng chúng vừa mất. Trần 200 dòng ở `/api/usage-report` thì GIỮ NGUYÊN: đó là hàng
rào của một trust boundary, không phải chỗ khai số cột mong đợi — siết xuống 10 là buộc cửa ấy phải
sửa mỗi lần bên kia thêm một cột, và ngày quên sửa thì lượt cào 400 im lặng.

**Chưa có bằng chứng:** vòng lặp trong `vercelUsageFull.mts` vẫn cần Chromium + cookie thật nên
chưa chạy được ở đây; thứ đã đo là 38 phép kiểm thuần, `typecheck:scripts` (không thêm tệp đỏ nào),
và hai ngả từ chối sớm của chính script vẫn thoát **mã 1**. Bảng đang nằm trong sổ của các trạm vẫn
là bảng ~54 dòng cho tới lượt cào kế — nhịp nửa giờ nên chậm nhất 30 phút là nó tự thay.

## 0.82.7 — kho gốc thôi cày: workflow khôi lỗi rời `.github/workflows/`, thành bản mẫu

`.github/workflows/linh-su.yml` chuyển sang **`deploy/github/linh-su.yml`**. GitHub chỉ chạy thứ
nằm trong `.github/workflows/`, nên một cú dời thư mục là đủ để kho gốc thôi lên ca — mà bản mẫu
thì vẫn còn nguyên cho `newGithubKhoiloi.mjs` rải sang những kho nó dựng.

**Vì sao dời, chứ không phải vì sao không thích.** Kho gốc là kho **công khai giữ mã nguồn**, nên
ba rủi ro đã ghi ở §6 của `deploy/github-actions.md` — `WORKER_TOKEN` (chìa TOÀN CỤC, mở cookie
của MỌI thành viên) nằm trong Secrets; nhật ký Actions vĩnh viễn ai cũng đọc của một tiến trình
chuyên cầm cookie game đã giải mã; và một kho「cày game 24/7」ngoài phạm vi chính sách GitHub —
suốt hai ngày qua đứng trên đúng cái kho giữ toàn bộ mã nguồn tông môn. Ở một kho SINH RA, cái giá
của cả ba là mất một kho dùng rồi bỏ, dựng lại bằng một cú bấm đúp. Ở đây, cái giá là mất kho gốc.

**Thứ ĐÃ có trước lượt này, và vì sao nó không đủ:** workflow đang ở trạng thái `disabled_manually`
trên GitHub — có người đã tắt tay. Nhưng một lượt tắt trong giao diện **không để lại dấu vết nào
trong git**: bản clone nào cũng vẫn mang tệp ấy, một cú fork hay một cú bấm「Enable workflow」là nó
lên ca lại, và không diff nào cho ai thấy điều đó đã xảy ra. Dời tệp thì ngược lại — ý định nằm
ngay trong lịch sử, đọc được, xét được.

**Hàng rào này là một tệp KHÔNG có mặt, nên nó phải được canh.** Loại hàng rào ấy không tự giữ
mình: một cú `git mv` ngược lại, hay một bản chép để「chạy thử một lượt rồi xoá」, dựng lại nó mà
chẳng ai thấy. `verify:github-removal` nay canh rằng **không workflow nào của kho gốc gọi
`scripts/worker.mjs`** — canh theo NỘI DUNG chứ không theo tên tệp, vì đổi tên `linh-su.yml` thành
`khoi-loi.yml` thì kho gốc vẫn cày như thường trong khi một phép kiểm bám vào cái tên vẫn xanh
nguyên. Hai ca đột biến đã thử, cả hai làm script đỏ đúng chỗ: chép lại đúng `linh-su.yml`
(*„kho gốc không có .github/workflows/linh-su.yml"*), và chép lại dưới tên khác
(*„workflow「khoi-loi-doi-ten.yml」của kho gốc không gọi worker.mjs"*). 86 phép kiểm, vẫn thuần.

**Kho SINH RA không đổi một byte.** Chúng vẫn nhận `.github/workflows/linh-su.yml` của riêng
chúng, vẫn thay đúng hai dòng `WORKER_ID` + `WEB_URL`, và `github:remove` vẫn moi id từ đúng
đường dẫn ấy qua API. Chỗ duy nhất đổi là **nguồn đọc** bản mẫu — kèm một phép soát `existsSync`
nói thẳng điều phải nói khi bản mẫu biến mất: *đừng chữa bằng cách chép một bản vào
`.github/workflows/` của kho gốc*. Không có câu ấy thì lượt sửa gấp tự nhiên nhất chính là lượt
dựng lại đúng thứ vừa gỡ.

**Một cái bẫy tự đặt ra rồi tự vấp trong chính lượt này, đáng ghi vì nó sẽ còn tái diễn:** bản
nháp đầu viết hẳn một khối chú thích「tệp này là bản mẫu, nằm ngoài `.github/workflows/` vì kho
gốc công khai…」lên đầu tệp mẫu. Mà tệp mẫu thì được chép NGUYÊN XI sang một kho công khai — nên
khối ấy vừa **sai chỗ đến** (ở kho sinh ra, nó đang nằm ĐÚNG trong `.github/workflows/`), vừa khai
ra tên kho gốc, tên script phát hành và tên lệnh kiểm chứng, đúng loại rò rỉ mà README sinh ra đã
phải né từ 13/08. Chữa bằng cách viết lại thành một LUẬT đúng ở cả hai nơi —「kho nào giữ mã nguồn
thì không chạy tệp này」— và đẩy phần chỉ người sửa kho gốc cần đọc sang §4 của tài liệu. Chỗ nối
giữa bản mẫu và kho công khai nay có một dòng chú thích nói thẳng điều đó, ngay tại điểm chép.

**Hai dấu chân còn lại, cố ý không tự dọn** (cả hai đều là việc trên tài khoản GitHub của đạo
hữu, và cả hai đều nằm ngoài thứ một commit làm được): secret `WORKER_TOKEN` vẫn nằm trong
Settings của kho gốc — nên xoá, vì nay không workflow nào ở đó cần tới nó; và dòng `github-khoiloi`
trong sổ điểm danh sẽ thành một dòng ma trong tab Khôi Lỗi, vì sổ ấy là sổ ĐĂNG KÝ và không ai
quét dọn dòng của khôi lỗi tông môn (cùng hình dạng với sự cố 13/08, xem 0.82.3).

## 0.82.6 —「không thấy」không phải「không còn」, và một thư mục công cụ chưa từng được trình biên dịch đọc

Hôm nay xoá ba trạm gương. Với `auto-hh3d-4` — token nằm trong `.env.local` — lượt chạy xoá sạch cả
project lẫn kho. Với `auto-hh3d-1` và `auto-hh3d-3` thì máy này KHÔNG có token nào của chúng, nên
danh mục project rỗng, `target` vắng mặt, và mọi phần chạm Vercel (liệt kê kho, `DELETE /v9/projects`)
đều nằm trong `if (target)` nên bị bỏ qua trọn vẹn. Lượt gỡ dòng sổ thì KHÔNG nằm trong `if` nào.
Kết cục, cả hai lượt chạy đều in:

```
✔ Trạm「auto-hh3d-1」đã xoá sạch: sổ, project, và 0 kho.
```

Đo lại lúc 17:20 cùng ngày: hai domain vẫn trả **307**. Hai project còn sống, hai database còn
nguyên dữ liệu người dùng, và không dòng nào ở đâu còn biết chúng tồn tại — vì dòng sổ, thứ duy
nhất nhận ra chúng, vừa bị chính công cụ dọn dẹp gỡ mất.

**LUẬT 5 — KHÔNG NHÌN THẤY PROJECT THÌ KHÔNG GỠ DÒNG SỔ.** Đây đúng là hình dạng LUẬT 4 của chính
tệp ấy, nâng lên một tầng: ở đó project là sợi dây duy nhất nhận ra kho, nên cấm xoá project khi kho
chưa dọn. Ở đây DÒNG SỔ là sợi dây duy nhất nhận ra project — nó giữ địa chỉ (suy ra tên project) và
từ 13/08 giữ cả token. Thiếu chìa thì「không thấy」KHÔNG có nghĩa là「không còn」, và một công cụ xoá
không được phép lẫn hai câu ấy. Luật nằm ở `reviewMirrorRemoval`, thuần, `verify:deploy-targets` bao
đủ sáu ô của bảng (có sổ × thấy project × `--book-only`).

`--book-only` là lối ra cho ca thật duy nhất mà luật trên chặn oan: project đã xoá tay trên
dashboard, chỉ còn dòng sổ mồ côi. Nó là một LỜI KHAI, nên nó bị bác ngay khi có bằng chứng ngược
lại — khai `--book-only` mà project đang sờ sờ ra đó thì lượt chạy dừng, chứ không nghe theo rồi tự
tay dựng nên đúng cái project mồ côi mà cả hàng rào sinh ra để chặn.

**Chìa gom từ HAI nguồn: `.env.local` trước, rồi token cất trong SỔ.** Bản 13/08 đã cho `mirror:new`
cất token vào sổ, và lý do ghi trong bình chú hôm ấy đọc lại thành một lời tiên tri: *"bốn trong năm
trạm không có token ở đâu cả"*. Chỉ là bên ĐỌC chưa bao giờ được viết. Nay `tokensFromBook` lấp chỗ
ấy, cho cả `mirror:remove` lẫn `deploy:all` — nghĩa là một trạm mà máy đang chạy không có dòng
`VERCEL_TOKEN_<TÊN>` thôi rơi khỏi mọi lượt phát hành. Đo trên dữ liệu thật: `mirror:remove --site
auto-hh3d --dry-run` nay báo `project: auto-hh3d trên team jarvis8796 (qua sổ「auto-hh3d」)` kèm đủ
hai kho, thay vì「không tồn tại」.

Phong bì hỏng chỉ làm MỘT trạm mất chìa, không giết cả lượt chạy: một dòng sổ mục nát không được
phép chặn lượt phát hành cho những trạm còn lành. Và trường `envName` của `TokenSource` đổi tên
thành `label`, vì cái tên cũ nói dối ngay ngày sổ bắt đầu giữ token — một nhãn `sổ「auto-hh3d-1」`
nằm trong một trường tên `envName` là cách người sau đi tìm nó trong `.env.local` mà không bao giờ
thấy. Cùng lượt ấy, phép chọn project trong `mirror:remove` thôi đếm SỐ LƯỢT NHÌN THẤY mà đếm số
`projectId` KHÁC NHAU — y bài học của `resolveTarget`, và từ nay nó nặng gấp đôi vì một trạm bình
thường có token ở cả hai nguồn.

**Câu tổng kết kể đúng những gì đã làm**, không đọc thuộc. Chính dòng「đã xoá sạch: sổ, project, và
0 kho」là thứ làm người vận hành tin hai trạm kia đã xong. Một dòng tổng kết sai còn tệ hơn không có
dòng nào: nó là thứ người ta đọc THAY cho việc đi kiểm.

**`npm run typecheck:scripts` — và thứ nó tìm thấy ngay lượt đầu.** `tsconfig.json` LOẠI thư mục
`scripts`, nên `tsc --noEmit` chưa bao giờ đọc một dòng nào trong đó, còn `tsx` thì chỉ LỘT kiểu chứ
không kiểm. Cả một thư mục công cụ vận hành — gồm những công cụ XOÁ — chưa từng được trình biên dịch
nhìn qua. Lượt chạy đầu tiên bắt được một lỗi chí mạng: chuỗi `*/` trong một biểu thức cron chép vào
khối chú thích của `removeGithubKhoiloi.mts` đã **đóng sớm khối chú thích và cắt đôi tệp** — tức
`npm run github:remove` không phân tích cú pháp nổi kể từ commit `336517b` (bản 0.82.3). Không phép
kiểm nào bắt được, vì phép kiểm của nó là thuần và nhập tệp KHÁC, còn bản thân công cụ thì cần một
PAT mới chạy được nên chưa ai gọi.

Lượt soi ấy còn phơi ra 6 lỗi kiểu CÓ SẴN ở bốn tệp khác, hai trong đó có vẻ là khiếm khuyết thật
(`verifyMaintenanceMode` khai vai `admin` đã bị xoá và thiếu vai `pham-nhan`; `sweepBrowsers` đếm
vào một trường không có trong `SweepResult`). Chúng nằm ngoài bản vá này và được tách ra một việc
riêng — nên `typecheck:scripts` hôm nay còn ĐỎ ở bốn tệp ấy, và con số ấy là phát hiện chứ không
phải khuyết điểm của phép soi.

## 0.82.5 — vòng canh sổ điểm danh được CHẠY THẬT, không chỉ được lý luận

Bản 0.82.3 dựng vòng canh và đóng đinh LUẬT của nó bằng đồng hồ giả. Nhưng nó đóng đinh đúng cái
phần vốn đã đúng: `judgeRosterPurge` là một hàm thuần, và hàm thuần hiếm khi là chỗ hỏng. Chỗ chưa
ai chạy thử là ĐOẠN DÂY nối luật ấy với database — câu SQL, phép ghi sổ `lastBeat`, phép cộng một
quãng do Postgres đo với một quãng đo bằng `Date.now()`. Một cái luật đúng nối bằng một sợi dây
sai thì vẫn đẻ ra đúng cái dòng ma của ngày 13/08.

Nay có `npm run verify:roster-purge`: bốn ca, chạy trên database THẬT, với một **runner giả gõ cửa
bằng chính câu `insert … on conflict do update` của `recordWorkerSeen`**. Không mock cái gì cả —
chính sự tranh chấp giữa hai lượt ghi mới là thứ phải kiểm. Ca quan trọng nhất dựng lại nguyên cảnh
13/08, và đo được: **6 lượt xoá, 5 lượt hồi sinh, rồi dòng biến mất thật.** Trước bản 0.82.3, cùng
kịch bản ấy để lại một dòng ma vĩnh viễn.

Ba ca còn lại khoá ba biên: xác nguội xong ngay ở lượt soi đầu (1,3 giây — không ngồi đợi hết cửa
sổ); sổ chưa có dòng nào thì VẪN canh trọn cửa sổ (một runner vừa khởi động có thể điểm danh muộn);
và một máy gõ cửa không bao giờ ngừng thì dừng đúng hạn ngân sách chứ không treo.

**Để có phép kiểm ấy, vòng canh phải rời `removeGithubKhoiloi.mts` sang `rosterPurge.mts`.** Tệp
kia gọi `main()` ngay khi được nhập, nên mọi thứ sống trong nó là thứ KHÔNG phép kiểm nào với tới
được: nhập vào để thử một hàm là khởi động luôn một công cụ xoá kho. Đây không phải chia tệp cho
gọn — đây là cái giá để một đoạn mã trở nên kiểm được, và nó đáng trả ở đúng đoạn mã mà lần trước
ta chỉ có thể lý luận về nó.

**Đồng hồ rút gọn, và nói thẳng nó KHÔNG kiểm cái gì.** 30 giây yên cộng 3 phút ngân sách, nhân bốn
ca, là hơn năm phút — một phép kiểm không ai chạy lần thứ hai. `PurgeTiming` truyền vào được để bốn
ca gói trong mươi giây; còn bốn con số thật thì vẫn do `verify:github-removal` giữ, gồm cả quan hệ
giữa chúng. Cái cửa ấy mở cho đúng một người dùng, và bình chú ở `PRODUCTION_TIMING` nói rõ thế —
một tham số「để chỉnh cho vừa ý」là cách một hằng số đã cân nhắc bị mài mòn dần.

Dòng tạm mang tiền tố `__purge_` và bị dọn trong `finally`, kể cả khi một ca ngã giữa chừng — cùng
lối với `__quota_` của `verify:daily-quota`.

## 0.82.4 — một dòng keyring đã chết phủ quyết được một PAT còn tốt, và chặn cả lượt dựng kho

`npm run github:new` chết ở bước dựng kho (mã 1) với câu「`gh` chưa cài hoặc chưa đăng nhập」kèm lời
khuyên đi `gh auth login`. Cả ba mệnh đề đều sai: `gh` đã cài (2.97.0), PAT hoàn toàn tốt, và
`gh auth login` đúng là cái lối mà thiết kế này **cố ý không dùng** — PAT đi qua biến `GH_TOKEN` của
riêng lượt chạy. Tài liệu (`deploy/github-actions.md`, `new-github-khoiloi.bat`) đã nói đúng điều ấy
từ đầu; chỉ có mã là bất đồng với chính tài liệu của nó.

Bằng chứng PAT còn tốt nằm ngay trong lượt hỏng ấy, ở dòng người ta lướt qua không đọc: kế hoạch in
ra kho `tranlehanam2017/linh-su-20260813-153131-8da0`. Tên tài khoản ấy **không ai gõ vào** —
`newGithubStation.mts` suy nó TỪ CHÍNH PAT bằng `GET /user`. In được dòng đó nghĩa là GitHub vừa trả
200 cho đúng token ấy, vài giây trước khi cổng đóng sập.

Thủ phạm: **`gh auth status` chấm điểm MỌI tài khoản `gh` từng cất, không riêng cái sắp dùng**, rồi
trả mã 1 nếu bất cứ dòng nào hỏng. Máy ấy còn một dòng keyring cũ của `tranlehanam2017` mang token
đã bị thu hồi. Đo tại chỗ ngày 13/08/2026: đặt `GH_TOKEN` rồi hỏi `gh auth status` thì nó liệt kê CẢ
HAI — dòng `GH_TOKEN` (`Active account: true`) lẫn dòng keyring (`Active account: false`) — và chỉ
riêng dòng thứ hai hỏng đã đủ kéo mã thoát lên 1. Một cái chìa không ai định dùng phủ quyết được một
cái chìa tốt.

**Nay cổng hỏi `gh api user`.** Nó hỏi đúng một câu, và là câu duy nhất đáng hỏi: cái chìa `gh` sắp
cầm — `GH_TOKEN`, `GITHUB_TOKEN`, hay dòng keyring đang hoạt động, theo đúng thứ tự ưu tiên của `gh`
— có mở được cửa không. Keyring cũ mục nát tới đâu cũng không còn tiếng nói. Cùng một cổng phủ được
cả hai cửa vào: qua `newGithubStation.mts` (có PAT) lẫn gọi tay tệp ấy (dùng keyring).

Chọn đúng endpoint `user` là có chủ ý: đó **cùng** endpoint mà `newGithubStation.mts` đã gọi để suy
ra tên tài khoản, nên hai phép kiểm không thể bất đồng — lối đi qua trạm mà qua được `whoami()` thì
chắc chắn qua được cổng này, và cổng không đẻ thêm một kiểu hỏng mới nào. Không kèm cờ nào cả, vì
mỗi cờ là một thứ có thể vắng mặt trong bản `gh` dưới máy — đúng loại hỏng mà
`assertGhSupportsPlannedCalls` sinh ra để bắt.

Câu từ chối cũng đổi: nhả NGUYÊN VĂN lời của `gh` (`Bad credentials (HTTP 401)`, hết hạn, thiếu
quyền…) rồi mới kể lối sửa theo từng cửa vào, và nói thẳng rằng một dòng keyring chết không còn chặn
được ai — kèm câu `gh auth logout` để dọn nó, ghi rõ là KHÔNG bắt buộc. Câu cũ trỏ người ta đi
`gh auth login`, tức đẩy họ đi sửa đúng thứ không hỏng.

## 0.82.3 — xoá xong một khôi lỗi GitHub thì sổ điểm danh phải SẠCH, không phải「đã gọi DELETE」

`npm run github:remove` ra đời ở bản 0.82.1 để dọn cả ba dấu chân của một kho khôi lỗi. Nó dọn đủ
ba — rồi dấu chân thứ ba mọc lại sau lưng nó.

**Xoá kho GitHub KHÔNG giết runner tức khắc.** Đo ngày 13/08/2026 trên
`github-khoiloi-20260813-105506`: kho đã trả 404, mà tiến trình trên runner còn gõ cửa
`/api/worker` thêm 52 giây nữa. `recordWorkerSeen` là một câu `insert … on conflict do update` —
nó không hỏi「tôi còn được phép tồn tại không」, nó chỉ ghi tên. Nên chưa đầy một nhịp gõ cửa
(5 giây) sau câu `delete from workers`, dòng ấy tự mọc lại, trong khi lượt chạy đã in「đã xoá
sạch」và thoát 0.

Bằng chứng nằm ở `first_seen` của dòng ấy: **14:39:35**, trong khi chính cái tên khai
**10:55:06**. Thứ người ta nhìn thấy trong tab Khôi Lỗi không phải dòng cũ sót lại — nó là một
dòng MỚI, sinh sau lượt xoá. Và nó nằm đó vĩnh viễn: sổ điểm danh là sổ ĐĂNG KÝ, không ai quét
dọn dòng của khôi lỗi tông môn (`forgetWorker` chỉ gỡ được khôi lỗi RIÊNG, nó lọc theo `userId`).

**Nay bước cuối là một VÒNG CANH, không phải một câu DELETE**: xoá, rồi soi lại cho tới khi không
dòng nào mọc lên suốt trọn 30 giây. Con số ấy không chọn cho đẹp — điều kiện đúng đắn là「dài hơn
nhịp gõ cửa」, mà một runner còn sống thì cứ mỗi 5 giây là chèn lại dòng của nó, nên 30 giây im
lặng loại trừ được mọi nhịp dưới 30 giây. Quãng im do CHÍNH database đo (`now() - last_seen`),
không đem mốc của nó trừ vào đồng hồ máy đang gõ lệnh: hai đồng hồ lệch bao nhiêu thì kết luận
sai bấy nhiêu. Đổi lại, một dòng đã chết từ hôm qua vẫn xong ngay ở lượt soi đầu — không ai phải
ngồi đợi 30 giây cho một cái xác nguội ngắt.

**Và huỷ mọi lượt chạy Actions TRƯỚC khi xoá kho**, để runner chết theo một lệnh dừng chứ không
chết vì đất dưới chân biến mất. Bước này best-effort, cố ý: thứ BẢO ĐẢM sổ sạch là vòng canh, nên
hụt quyền hay hụt mạng ở đây chỉ cảnh báo rồi đi tiếp — dừng cả lượt dọn vì không tắt nổi đèn là
sai vai. Phép lọc「lượt chạy nào còn sống」hỏi `status !== "completed"` chứ không dò một danh sách
trắng: GitHub đặt thêm trạng thái theo thời gian, và một danh sách thiếu tên sẽ bỏ sót đúng cái
lượt phải huỷ. Nó KHÔNG mâu thuẫn với `cancel-in-progress: false` trong tệp workflow — luật bên đó
cấm một lượt chạy mới cắt ngang đàn đang cày, còn lượt huỷ này đứng sau `reviewRemoval` và sau câu
xác nhận gõ tay.

**Hết 3 phút mà dòng vẫn mọc lại thì DỪNG, và gọi tên thủ phạm thật.** Runner vừa mất kho chỉ sống
thêm cỡ một phút; thứ còn gõ cửa sau ba phút là một máy KHÁC đang cài trùng `WORKER_ID`, mà với nó
thì xoá bao nhiêu lần cũng vô nghĩa. Câu cảnh báo cố ý KHÔNG mời chạy lại lệnh này: kho đã xoá và
dòng sổ đã gỡ, nên lượt sau sẽ bị `reviewRemoval` từ chối vì「không có bằng chứng nào」— hứa một
lối thoát cụt còn tệ hơn im lặng.

Luật của vòng nằm trong một hàm THUẦN (`judgeRosterPurge`), nên `verify:github-removal` lái được
nó bằng đồng hồ giả — 82 phép kiểm, mà ca gốc là「vắng NGAY SAU lượt xoá không phải bằng chứng đã
chết」. Dòng ma do lượt 13/08 để lại đã được gỡ tay.

## 0.82.2 — PAT trong sổ đọc lại được, vì GitHub thì không cho đọc lại

Tab Kho GitHub cất PAT trong phong bì `secretBox` và **chưa từng có đường mở nó ra**: ô PAT ở form
Sửa để trống nghĩa là「giữ cái cũ」, còn cái cũ là chuỗi gì thì không ai xem lại được. Luật ấy đúng
cho tới lần thứ hai cần chính con số đó — dán tay vào Actions secret của kho, chạy `github:remove`,
hay dựng thêm một kho nữa cho cùng tài khoản. Mà **GitHub không cho xem lại token đã phát**, nên khi
sổ cũng không cho xem thì đường duy nhất còn lại là phát PAT mới rồi đi cập nhật lại MỌI chỗ đang
cầm cái cũ. Đó mới là cái giá thật, và nó đắt hơn hẳn thứ đổi lại.

**Cửa mở là `revealGithubStationPatAction`, và nó hẹp có chủ ý:** gác đúng `github_station.manage`
như mọi action khác của tab, mở đúng **một** slug mỗi lượt, chỉ chạy khi có người BẤM.

**Thứ KHÔNG đổi mới là chỗ giữ được hàng rào:** `viewOf` vẫn không chép phong bì sang `StationView`.
Nghĩa là luật thật xưa nay không phải「PAT không bao giờ đi xuống」mà là「vẽ trang admin không kéo
theo PAT nào」— và luật ấy còn nguyên. Một tab admin để mở cả buổi vẫn không giữ bí mật nào trong
bộ nhớ trình duyệt; muốn có thì phải có một cú bấm, và cú bấm ấy để lại một lượt gọi ở server.

**Bản rõ hiện ra NGOÀI ô nhập, không đổ vào ô ấy.** Hai lẽ, lẽ thứ hai nặng hơn: ô để trống mới
đúng nghĩa「giữ PAT cũ」, và một ô đã có chữ nghĩa là cú bấm「Cập nhật kho」kế tiếp sẽ đẩy ngược
chính cái bí mật vừa xem lên máy chủ để mã hoá lại — một lượt đi thừa của một PAT, chỉ vì admin đã
ngó nó. Đã đo trên form thật: sau khi hiện, `FormData` của form vẫn mang `pat` rỗng.

**Nút chép nói ra khi nó không chép được.** `navigator.clipboard` không tồn tại ngoài secure
context, và lượt ghi còn bị từ chối nếu trình duyệt không thấy một cử chỉ người dùng. Bản đầu đi
theo khuôn `CopyBlock` cũ — `.then()` trần, không có nhánh hỏng — tức một cái nút bấm xong đứng im.
Ca ấy đã bật ra ngay trong lượt kiểm (`NotAllowedError`), nên nhánh hỏng nói thẳng:「bôi đen dòng
trên rồi Ctrl+C」.

Hai lời chẩn đoán khi mở phong bì hỏng — sai định dạng và sai `ENCRYPTION_KEY` — chép đúng câu chữ
của `pingStation`, vì việc phải làm ở cả hai ca đều là「dán lại PAT」chứ không phải một câu về mã hoá.

## 0.82.1 — sổ gương trạm lật trang, và con số 4 là để nó lật được ngay hôm nay

Sổ trạm dài thêm theo mỗi trạm ghi vào, mà ngay BÊN DƯỚI nó là form「Ghi trạm mới」— tức thứ người
vận hành xuống tab này để dùng thì nằm sau một danh sách không có trần. Đó là toàn bộ ràng buộc
thật; sổ lật trang để cái form ấy không bị chôn.

**Mỗi trang 4 trạm, không phải 5.** Sổ hôm nay có ĐÚNG 5 trạm, nên đặt 5 là dựng một thanh lật
trang không bao giờ hiện ra trên chính dữ liệu thật — một tính năng chỉ đúng trong lý thuyết, và
không ai phát hiện nó hỏng cho tới lúc trạm thứ sáu ra đời. 4 làm nó lật được ngay lượt mở tab kế.

**Lật trang là chuyện của trình duyệt, KHÔNG đẩy lên URL** như ô tìm kiếm bên bảng Môn Đồ. Cả mảng
trạm vốn đã nằm sẵn trong tay client (`MirrorSwitchPanel` cần trọn mảng để dựng ô chọn), nên một
`router.replace` mỗi lượt lật chỉ đổi lấy một vòng dựng lại trang server mà không đọc thêm được gì.

**Trang bị KẸP ngay lúc vẽ, không bằng `useEffect`.** Xoá trạm cuối cùng của trang cuối thì mảng
`mirrors` co lại ngay ở lượt render kế, mà effect chỉ chạy SAU khi đã vẽ — đường ấy cho người vận
hành thấy một cái sổ trống rỗng rồi mới kéo về. Kẹp tại chỗ thì không có khung hình nào sai. Giá
trị đã kẹp còn được ghi ngược lại state: thiếu bước đó thì xoá-rồi-ghi-trạm-mới làm sổ tự nhảy về
đúng cái trang người ta vừa bị đá ra khỏi.

**Đánh số thẳng, không có「trước/sau」.** Ở cỡ này (vài trạm) một cú bấm là tới bất kỳ trang nào, và
không nút nào bị tắt lúc đang mang focus — bấm「sau」để tới trang cuối rồi thấy chính nút vừa bấm
hoá xám là cách chắc chắn nhất để người đi bằng phím mất dấu mình đang đứng đâu.

**Trang không đứng vẫn phải mang viền vàng nhạt.** Bản vẽ đầu để viền trong suốt; trên ảnh chụp
thật nó đọc ra là một con số chết nằm cạnh「Kiểm mạch / Sửa / Xoá」. Mọi thứ bấm được trên tab này
đều có viền — đó là quy ước của tab, và một nút phá quy ước ấy thì không ai nhận ra là nút. Chỉ
lộ ra khi NHÌN, không lộ ra khi đọc mã.

## 0.82.0 — nhật ký được dọn bằng một cái đồng hồ, không còn bằng may mắn

Câu hỏi đặt ra sau bản 0.81.3: *tại sao lại chỉ quét một ngày một lần?* Trả lời thẳng — **Vercel
gói Hobby cho đúng MỘT cron mỗi ngày.** Đó là trần của nền tảng, không phải một lựa chọn thiết kế,
và nó là toàn bộ nguồn gốc của chuyện hạn lưu đếm bằng giờ mà không giờ nào được thi hành.

Bản 0.81.3 gỡ được phần lớn bằng cách cho lượt quét đi nhờ `/api/worker`. Nhưng nó vẫn là một lời
hứa **có điều kiện**: phải có khôi lỗi đang trực. Điều kiện ấy gần như luôn đúng (VM trực 24/7,
`github-khoiloi` chạy nối ca 4 giờ một lượt) — mà「gần như luôn đúng」thì vẫn không phải「đúng」, và
một cái núm hạn lưu không nên đứng trên một chữ「gần như」.

**`/api/cron/sweep` — cửa quét dày nhịp, gõ bởi một đồng hồ ngoài.** Đồng hồ ấy là GitHub Actions
(`.github/workflows/quet-nhat-ky.yml`), nhịp **10 phút**, không cần ai trực và không cần ai mở web.
Chỗ này không phải hạ tầng mới: dự án đã dùng Actions làm lịch cho hai việc khác, repo CÔNG KHAI
nên phút chạy không giới hạn, và `CRON_SECRET` đã nằm sẵn trong Secrets — nên workflow này không
cần cài đặt gì thêm. Một lượt là đúng một lệnh `curl`, không checkout, không `npm ci`: vài giây,
~7 phút runner mỗi ngày.

**Cửa mới phải đứng riêng khỏi `/api/cron`, và đây là lý do cứng:** `/api/cron` còn nuôi kho GitHub
(`runKeepalive`), việc ấy ĐẨY COMMIT lên bốn kho thật và được thiết kế cho nhịp ngày. Gọi
`/api/cron` mỗi 10 phút là rải ~144 commit mỗi ngày lên kho của người ta. Route mới ghi thẳng điều
cấm ấy vào chú thích, vì nó là loại sai lầm chỉ lộ ra sau khi đã rải xong.

**Hai cửa cron đi hai đường NGƯỢC NHAU khi trạm nghỉ, và đó là cố ý.** `/api/cron` trả 204 — cron
riêng của từng trạm không được đua nhau dọn trên hai database khác nhau. `/api/cron/sweep` trả 307
— nó do một đồng hồ gọi vào đúng một địa chỉ, im lặng ở đây nghĩa là suốt lượt chuyển trạm không ai
quét nhật ký. Trước bản này sự khác biệt ấy đúng một cách TÌNH CỜ (`decideRequest` so bằng, không
so tiền tố). Nay `verify:control` khoá cả hai chiều: một lượt「dọn cho gọn」đổi phép so thành
`startsWith("/api/cron")` sẽ đỏ ngay, thay vì lặng lẽ tắt lượt quét vào đúng ngày chuyển trạm.

**Không dùng `curl -L`.** Trạm nghỉ 307 sang trạm sống, mà `curl -L` VỨT header `Authorization`
khi đổi host, còn `--location-trusted` thì gắn lại chìa cho bất kỳ đích nào `Location` trỏ tới —
cả hai đều sai. Workflow tự đi từng chặng và tự kiểm, theo đúng bốn luật của `looksLikeStationHop`
(chỉ 307/308; không tụt https→http; giữ nguyên đường; tối đa một chặng). Đoạn shell ấy được thử
THẬT: trích thẳng từ YAML rồi chạy với hai trạm giả, sáu ca — gồm ca quan trọng nhất là *chuyển
hướng đổi đường thì chìa KHÔNG rời tay*.

Phép gác `Authorization: Bearer CRON_SECRET` gom về `lib/auth/cronSecret.ts`. Tới bản này nó đã bị
chép tay ở ba nơi giống hệt nhau, mà đây là loại mã không ai soi bằng mắt được: một phép so sai vẫn
cho đúng kết quả với chìa đúng.

`verify:job-event-sweep` thêm hai phép kiểm ràng YAML với TypeScript: dòng `cron:` phải khớp
`JOB_EVENT_SWEEP_CLOCK_MINUTES` (con số trang admin HỨA với trưởng môn), và đường workflow gõ phải
có route thật đứng sau. Đổi nhịp một bên mà quên bên kia thì phép kiểm đỏ, chứ không phải giao diện
lặng lẽ nói dối — đúng loại lỗi mà cả hai bản vá này sinh ra để chấm dứt.

Giao diện nay hứa nhịp VÔ ĐIỀU KIỆN (10 phút) thay cho nhịp-trong-điều-kiện-thuận-lợi của 0.81.3.
Hứa cái tốt nhất là cách nhanh nhất để lại nói dối.

## 0.81.3 — cái núm hạn lưu đếm bằng giờ, còn lượt quét chạy mỗi ngày

「Hạn Lưu Nhật Ký Đàn」đặt **1 giờ**, rồi trang admin ngồi báo **5.010 dòng đã quá hạn** trên tổng
5.208 — và không tự xoá dòng nào. Không lỗi, không dòng log đỏ, không gì hỏng. Cái núm chỉ đơn
giản là chưa bao giờ được thi hành.

Gốc rễ nằm ở khoảng cách giữa hai con số mà không ai đặt cạnh nhau: từ bản 0.72.0 hạn lưu đếm
bằng **GIỜ**, tối thiểu 1 — trong khi lượt quét TỰ ĐỘNG duy nhất là `/api/cron`, mà gói Hobby cho
đúng **một lần mỗi ngày**. Nghĩa là 23 trong 24 nấc đầu của cái thang ấy là lời hứa suông. Bằng
chứng rõ nhất cho việc chỗ này đã được biết mà chưa được sửa: giao diện phải viết hẳn hai đoạn
xin lỗi (*„nhịp quét tự động vẫn chỉ chạy MỘT LẦN MỖI NGÀY"*) và dựng một nút「Quét ngay」để người
ta tự tay làm phần máy đáng phải làm. Một cái núm cần chú thích giải thích vì sao nó không chạy
thì đó không phải chú thích, đó là báo lỗi.

**Lượt quét thứ hai đi nhờ `/api/worker`**, không phải một đường đọc của trang nào. Chỗ này là cả
lý lẽ của bản vá: `job_events` chỉ phình khi có khôi lỗi chạy, mà khôi lỗi hỏi việc mỗi 5 giây
suốt ngày đêm dù không một ai mở web. Nên cửa ấy dày nhịp đúng lúc bảng đang lớn, im lặng đúng lúc
bảng đứng yên, và vì là endpoint của MÁY nên một lượt xoá hàng loạt chạy nhờ ở đó không làm chậm
trang của ai — đúng nỗi lo đã ghi trong `purgeExpiredJobEvents` từ đầu (*„không đáng đặt trên
đường đi nóng của một trang"*). Đường đi của khôi lỗi không phải một trang. Chạy trong `after()`
nên hồi đáp bay đi trước, và trần lô hạ xuống 2 (cron vẫn giữ 10, vì chỉ cron mới khai
`maxDuration = 60`).

**Nhịp quét bám theo chính hạn lưu**: một phần sáu, kẹp trong [5 phút, 6 giờ]. Chọn TỈ LỆ chứ
không một con số cố định vì thứ cần ràng buộc là phần vượt hạn tương đối — dòng sống lâu nhất là
hạn lưu cộng một nhịp, tức không quá ~17% quá mốc, ở mọi nấc từ 1 giờ tới 365 ngày. Trước bản này
con số ấy là **2.400%** cho hạn lưu 1 giờ. Sàn 5 phút không nấc hợp lệ nào chạm tới (hạn lưu nhỏ
nhất cho nhịp 10 phút) — nó là hàng rào cho một con số hỏng, vì một `NaN` lọt vào phép so mốc sẽ
biến cửa nhịp thành vòng quét mỗi 5 giây.

Phép suy nhịp nằm ở `validation/retention.ts`, cùng chỗ với các biên và **không import gì** — bắt
buộc, vì ba nơi cần chung một nhịp và hai trong số đó KỂ nó ra bằng chữ: form (client) hứa với
trưởng môn, câu báo sau khi Lưu (server) nhắc lại, và `sweepExpiredJobEventsIfDue` (server) là nơi
giữ lời. Gõ lại phép chia ở ba chỗ là ba cơ hội để giao diện hứa một nhịp mà máy không chạy. Nay
form đọc thẳng ra con số thật —「bị quét mỗi **10 phút**」— thay cho đoạn xin lỗi cũ.

Cửa nhịp **đóng TRƯỚC khi chạy chứ không sau khi xong**: lượt quét có thể ném (database chớp), và
một cửa chỉ đặt lại mốc ở nhánh thành công là cửa mở toang ngay sau lần hỏng đầu tiên — mỗi nhịp
hỏi việc 5 giây lại một lượt xoá, đúng vào lúc database đang ốm.

Kiểm bởi `verify:job-event-sweep` — thuần số học, không chạm database. Nó không thử vài điểm nhặt
tay mà quét **cả thang 1–8760 giờ** để đóng đinh đúng tính chất bản cũ vi phạm: *nhịp quét phải
mịn hơn cái mốc nó thi hành*. Cộng thêm hàng rào con số hỏng (NaN, vô cực, 0, âm — đều phải kẹp về
phía THƯA nhất) và phép kể bằng chữ (tròn trước rồi mới tách, để không ra「0 giờ 60 phút」).

Cron giữ nguyên, nay đúng vai lưới an toàn: những ngày không khôi lỗi nào lên ca thì `job_events`
vẫn có người dọn. Nút「Quét ngay」cũng ở lại, cho hai ca nó vốn phục vụ — muốn thấy kết quả NGAY,
và không có ai đang trực để chở nhịp quét.

## 0.81.2 — bảng Hàng Đợi đếm một cuộc đua mà đàn ấy không tham gia

Hai dòng của một đạo hữu nằm im 70 phút với chữ「Chờ tới lượt · thứ 1」và「thứ 2」. Con số ấy sai,
và nó sai theo kiểu tệ nhất: nó trấn an. Chủ đàn đã chọn「Giao đàn cho: máy nhà」, tức
`workerPrefFilter` CẤM hai khôi lỗi tông môn chạm vào — nên hai đàn ấy không đứng trong hàng nào
cả, chúng chỉ đang đợi một cái máy đã tắt từ đầu. Bảng thì vẫn đếm chúng như đang nhích dần tới
lượt, và còn đẩy những đàn THẬT SỰ trong hàng chung xuống thứ 3, thứ 4.

Gốc rễ: `getQueueSnapshot` chạy MỘT bộ đếm cho mọi dòng đang chờ, dù chú thích của chính trường
ấy đã khai nó là「thứ tự trong hàng chờ của khôi lỗi tông môn」. Trớ trêu hơn: đoạn chữ ngay trên
bảng đã nói đúng luật từ lâu — *„Ai đã cài khôi lỗi riêng thì không phải chờ hàng chung"* — chỉ
có con số là chưa nghe theo.

Nay số thứ tự đi kèm HÀNG của nó (`queuePool`): `sect` cho đàn tông môn được phép nhận, `own`
đếm riêng trong hàng của từng chủ. Và thêm `poolHasWorker` — có khôi lỗi ĐỦ TƯ CÁCH đang trực
không — nên chỗ ấy nói ra sự thật thay vì đếm suông:「Chờ máy nhà — chưa máy nào trực」.

Ca `any` là chỗ dễ sai nhất và được canh riêng: nó đứng ở hàng chung nhưng máy nhà của chủ cũng
nhặt được, nên câu「có ai trực không」phải hỏi CẢ HAI phía — bằng không một đàn `any` bị báo là
vô vọng vào đúng lúc máy nhà của chủ nó đang chạy ngon lành.

Phép xếp chỗ tách thành hàm thuần `assignQueueSlots`, kiểm bởi `verify:queue-pools` (16 khẳng
định, không cần database) — vì đây là loại lỗi không bao giờ lộ ra bằng mắt: con số vẫn tăng đều,
vẫn đẹp, chỉ là nó đếm nhầm cuộc đua. Nghiệm thu trên dữ liệu thật: hai dòng ấy nay đọc「Chờ máy
nhà — chưa máy nào trực」, và hàng tông môn được đánh số lại từ 1 cho đúng người đang đứng trong nó.

## 0.81.1 — VM nhường 2 ghế cho khôi lỗi GitHub, và lần đầu restart không chém đàn ai

`WORKER_MAX_JOBS` của VM: **5 → 3**. Hai ghế còn lại thuộc về `github-khoiloi` (đang đặt 2 trong
workflow), nên tổng mức song song của tông môn nay là **3 + 2 = 5**. Không sửa một dòng mã phân
công nào, vì không có dòng nào để sửa: ghế CHÍNH LÀ núm chia việc — VM đầy ghế thì câu claim kế
tiếp rơi vào tay máy còn chỗ. Số nằm ở drop-in systemd trên VM (`override.conf`), không nằm trong
repo lẫn `setup.sh`; ba chỗ tài liệu ghi con số cũ đã sửa theo, kể cả một dòng bình chú trong
`setup.sh` vốn còn ghi nhầm `10G` cho một máy đang chạy `18G`.

**Và phần đáng kể hơn con số: từ nay restart KHÔNG cắt ngang đàn đang cày.** `worker.mjs` vốn đã
nghe `SIGTERM` rồi vào pha rút lui (thôi nhận việc, chờ đàn đi nốt vòng, thoát sạch) — nhưng
systemd mặc định chỉ chờ **90 giây** rồi `SIGKILL`, mà một ván Mê Cung dài ~35 phút. Nên pha rút
lui ấy chưa bao giờ dùng được trên VM: mọi lượt `systemctl restart` (và mọi lượt `setup.sh`, vì
bước đầu của nó là `systemctl stop`) đều chém đứt đàn đang chạy, rồi `reapStaleJobs` kết liễu
chúng thành `failed` sau 3 phút — người dùng mất trọn một vòng và phải bấm Khai Đàn lại.

Phải sửa BA thứ, không phải hai — và mảnh thứ ba chỉ lộ ra vì lượt sửa đầu **vẫn giết đàn**:

```
KillMode=mixed                   SIGTERM chỉ tới tiến trình CHÍNH
WORKER_DRAIN_TIMEOUT_MS=2100000  worker tự bỏ cuộc ở phút 35
  <  TimeoutStopSec=2400         systemd SIGKILL ở phút 40
```

**Lượt nới hạn chờ đầu tiên trông y như đã thành công, và nó chỉ đúng một nửa.** Nhật ký in đúng
câu thiết kế hứa — `Thu đàn: nhận SIGTERM. Thôi nhận việc mới, chờ 3 đàn đang chạy đi nốt vòng.`
— rồi đứng ở `deactivating` hai phút và thoát sạch. Nhưng đúng GIÂY gửi tín hiệu, database nhận
**12 dòng** `page.goto/page.reload: Target page, context or browser has been closed` trải khắp
hai đàn VM đang giữ. Lý do: `KillMode` mặc định là `control-group`, tức `SIGTERM` tới MỌI tiến
trình trong cgroup — worker ngồi chờ đàn đi nốt vòng trong khi Chromium của chính những đàn ấy
đã bị giết ngay dưới chân nó.

Thiệt hại thật thì NHẸ HƠN vẻ ngoài, và chỗ này đáng nói vì suýt nữa đã ghi sai vào đây: **không
đàn nào chết**. Worker vẫn sống nên nó kết thúc hai vòng ấy tử tế và xếp lại hàng
(`Đi hết một vòng — 4 nhiệm vụ thuận lợi` lúc 01:09), tức mất phần nhiệm vụ còn lại của vòng
đang chạy chứ không mất cả đàn — `reapStaleJobs` chỉ kết liễu khi nhịp tim TẮT HẲN. Đo lại đúng
cửa sổ 01:05–01:16: **0 đàn chuyển sang `failed`**. (Bốn đàn chết lúc 00:19 và 00:47 là chuyện
khác, trước lượt restart 19–47 phút, không phải do nó.)

Bẫy đọc-nhầm-nhân-quả gặp ngay trong lượt truy này, ghi lại vì nó sẽ gặp lại: `job_events` không
lưu ai LÀM ra dòng ấy, nên join sang `automation_jobs.worker_id` là đọc được chủ HIỆN TẠI của
đàn, không phải chủ lúc sự việc xảy ra. Cùng một chùm lỗi vì thế trông như thể do hai máy khác
nhau gây ra cùng một giây — một sự trùng hợp không thể có, và chính nó tố cáo phép suy sai.

Hai mốc thời gian giữ thứ tự app-trước-nền-tảng, cùng lối với bộ 290+50 < 350 < 360 bên Actions:
hết 35 phút mà còn đàn dở thì worker tự thoát kèm dòng nói rõ「còn N đàn chưa xong」, thay vì bị
`SIGKILL` câm lặng ở phút 40.

Cái giá phải biết trước: `setup.sh` từ nay có thể đứng im tới 35 phút thay vì xong trong một
phút, vì bước đầu của nó là `systemctl stop`.

**Bản vá `KillMode` đã đo, và kết quả không tròn — ghi ra thay vì làm tròn.** Lượt restart thứ
hai rơi trúng lúc VM giữ một đàn đang chạy: **1** dòng „browser has been closed" thay vì 12, đàn
vẫn kết thúc vòng và không đàn nào chết. Nhưng 1 chưa phải 0, và dòng ấy rơi đúng giây vòng chạy
kết thúc — có thể là cuộc đua lúc dọn trình duyệt cuối vòng, cũng có thể là một đường còn sót;
phân biệt được cần thêm vài lượt restart trúng lúc có đàn, chưa làm. Mốc so sánh cho ai soi tiếp:
3 giờ vận hành bình thường trước đó không có một dòng „has been closed" nào.

Thứ đã đo chắc chắn: `WORKER_MAX_JOBS=3` nằm trong `/proc/<pid>/environ` của tiến trình đang
chạy, và chính worker in `tối đa 3 đàn cùng lúc` lúc lên ca.

## 0.81.0 — Tế Lễ bấm vào một hộp thoại đã không còn tồn tại (schema 56)

Tế Lễ Tông Môn (tài khoản thường) hỏng ở bước cuối: script mở hộp xác nhận rồi bấm
`.swal2-confirm`. **Trang đã gỡ SweetAlert2.** Bản ghi 13/08
(`te-le-tong-mon-20260813-001731`) chụp `/danh-sach-thanh-vien-tong-mon` với **0 lần** xuất
hiện chữ `swal2` trong toàn bộ HTML — kể cả phần CSS. Nên bước ấy chỉ có thể chờ hết 10 giây
rồi hỏng, mọi lượt, kể từ ngày trang đổi. Đây là quest TỐN 10 Tinh Thạch, nên cái hỏng ấy ít
nhất đã hỏng đúng chiều: nó không nhận vơ là xong.

Hộp bây giờ là component của chính site: `#hh3d-confirm-layer`, nút thuận
`.hh3d-confirm__btn--confirm`, nút từ chối `.hh3d-confirm__btn--cancel`.

- **Cửa chờ hỏi CHỮ trong hộp, không hỏi「có hộp nào hiện không」.** Lớp ấy là hộp DÙNG CHUNG —
  một cái layer trang tái sử dụng cho mọi câu hỏi có/không, dựng ra lúc bấm và gỡ khỏi DOM lúc
  đóng. Cùng trang ấy có `#leaveGroupBtn`「Thoát Khỏi Tông」. Chờ「có hộp」rồi bấm nút thuận là
  một ngày nào đó tự nguyện rời tông môn, và không có bước nào sau đó bắt được.
- **Nút thuận được khoanh trong lớp** (`#hh3d-confirm-layer .hh3d-confirm__btn--confirm`) chứ
  không dùng class trần: trong DOM, **「Hủy」đứng TRƯỚC「Tế Lễ」**, nên một selector rút gọn về
  `.hh3d-confirm__btn` bấm đúng vào Hủy.
- **KHÔNG gác bằng `data-done`.** Nút mang thuộc tính ấy và CSS của trang làm xám nút ở
  `[data-done="1"]`, nên nó trông hệt một cờ trạng thái. Không phải: bản chụp sau một lượt tế
  lễ THÀNH CÔNG (`dom/04-click.html`) vẫn là `data-done="0"` trên một cái nút đã `disabled` và
  đã đổi chữ thành「Đã Tế Lễ」. Trang viết chữ và cờ disabled, rồi quên thuộc tính. Chỉ CHỮ là
  nói thật ở cả hai trạng thái — cửa dừng và cửa nghiệm thu đều đọc chữ, như cũ.

**SCHEMA 55 → 56**, phần bắt buộc chứ không phải lịch sự: web đọc lại `profile.json` mỗi lượt
nên được vá ngay, còn bản desktop CHỈ thay hồ sơ đã lưu khi schema tăng — không bump thì máy
nào đang ở 55 giữ nguyên selector ma. Nguồn thật là `DefaultQuestProfile.cs` bên desktop
(1.57.0); khối quest trong `profile.json` được đối chiếu byte-với-byte với bản xuất từ đó.

**FIXTURE CŨ LÀ ĐỒNG PHẠM.** `smokeQuestEngine.mjs` tự dựng một hộp `.swal2-confirm` không còn
tồn tại ngoài đời, nên bộ chạy thử xanh mướt suốt thời gian production câm — đúng họ lỗi mà
Luyện Đan 12/08 vừa dạy. Fixture nay chép markup từ bản ghi: hộp đúng tên, dựng-rồi-gỡ khỏi
DOM thay vì ẩn đi, và nút sau lượt thành công vẫn mang `data-done="0"` như trang thật.

**KIỂM CHỨNG.** `npm run verify:te-le-confirm` (mới): 23 phép thử trên Chromium thật, dựng
markup chép nguyên văn từ `dom/01-load.html`, `dom/02-click.html`, `dom/04-click.html`, chạy
CHÍNH `conditionProbe` mà engine gửi xuống trang, selector và chữ đọc TỪ `profile.json` chứ
không chép tay. Có cả ca hộp「Thoát Khỏi Tông」dựng trên cùng component: cửa chờ phải ĐÓNG.
Lật ngược hồ sơ về `.swal2-confirm` thì nó đỏ 8/23 (đã thử, rồi khôi phục nguyên byte).
`npm run smoke`: 311 thuận, 0 nghịch. `npm run verify:profile` thuận. `npx tsc --noEmit` sạch,
và script mới được soi tường minh vì `tsconfig` chỉ include `**/*.ts`.

**Chưa đụng tới, nói thẳng:** `hoang-vuc` và `hoang-vuc-thuong` vẫn bấm `.swal2-confirm`.
Trang của chúng là `/hoang-vuc`, một trang khác, và **không ai có bản ghi mới của nó**. Có thể
nó cũng đã đổi, có thể chưa. Quét cả loạt theo suy đoán từ một trang khác là đúng cái kiểu
sửa mù mà bản ghi sinh ra để thay thế — cần một bản ghi `/hoang-vuc` rồi mới động.

---

## 0.80.0 — một PAT, một cú bấm đúp: kho mới dựng xong là đã nằm trong sổ

`new-github-khoiloi.bat` + `npm run github:new`. Người dùng dán đúng MỘT thứ — PAT của tài khoản
GitHub sẽ giữ kho — rồi script tự lo phần còn lại: suy tên tài khoản từ chính token, đặt tên kho
ngẫu nhiên, đặt `WORKER_ID` theo khuôn `github-khoiloi-<mốc>`, dựng kho, dán secret, bấm chạy, và
**ghi thẳng kho ấy vào sổ Kho GitHub của trạm đang hoạt động** rồi ngó một lượt để chứng minh PAT
push được. Trước bản này, hai việc cuối là hai thao tác tay trên trang admin, và ai quên thì kho
mới cứ thế đếm ngược tới mốc 60 ngày mà không ai nuôi.

**Gọi lại `newGithubKhoiloi.mjs` chứ không chép nó.** Phần dễ sai nhất — danh sách tệp phải chép
— vừa mới trả giá một lần ở 0.79.2 và nay đã có `assertImportsResolve` canh; một bản sao thứ hai
là hẹn ngày hai bản trôi khỏi nhau. Tệp mới chỉ thêm ba thứ mà bản `.mjs` không làm được vì nó là
Node thuần, không chạm database: hỏi danh tính PAT, đặt tên, và ghi sổ.

**Ba phép kiểm đứng TRƯỚC mọi phép tạo**, vì tạo kho xong mới phát hiện hỏng là bỏ lại một kho
công khai mồ côi phải vào GitHub xoá tay: PAT còn sống và đủ scope (`repo` + `workflow`, đọc từ
header `x-oauth-scopes`; token fine-grained không khai scope nên nói thẳng là không kiểm hộ
được), sổ chưa đầy, và `WORKER_ID` chưa ai mang — hỏi thẳng bảng `workers` chứ không chỉ tin vào
cái mốc giây.

**Hai lỗi tự bắt được khi đọc lại diff, cả hai đều là loại hỏng-mà-không-ai-thấy:**

- **`process.exit()` làm hỏng chính mã thoát.** Đo được: dưới `tsx` trên Windows, `process.exit(0)`
  sau một lượt `fetch` khiến libuv ném `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)` và
  tiến trình trả về **127 thay vì 0** — tức một lượt chạy hoàn hảo vẫn khiến tệp .bat in „Ket thuc
  voi loi". Nay mọi ngả kết thúc đi qua `process.exitCode` rồi để tiến trình tự tắt; đo lại: nhánh
  thành công 0, nhánh hỏng 1, không còn dòng assertion nào. (Cùng bệnh còn ở `mirrorControl.mts`,
  chưa đụng tới.)
- **Bản chụp cấu hình cũ ghi đè việc người khác vừa làm.** `saveAppSettings` ghi TRỌN document,
  mà giữa lượt đọc và lượt ghi là cả phần dựng kho — vài chục giây có `gh` chạy ở giữa. Ghi bằng
  bản đọc lúc đầu là lặng lẽ lộn ngược mọi thứ trưởng môn vừa sửa trong quãng ấy. Nay đọc lại sổ
  ngay trước khi ghi, và kiểm lại cả trần lẫn trùng tên trên bản mới.

**Chưa có bằng chứng, nói thẳng:** máy phát triển không có `gh` nên bốn lời gọi `gh` (tạo kho, dán
secret, bấm chạy) và cả lượt ghi sổ + ngó kho vẫn chưa lượt nào chạy thật. Thứ ĐÃ đo: typecheck
tường minh (tsconfig của repo loại cả thư mục `scripts`), lượt chạy khô đi trọn đường thật —
bảng điều phối, tra ra trạm đang phục vụ qua sổ của trạm vừa nghỉ, đọc sổ, ba phép kiểm, dựng thử
19 tệp — và tệp `.bat` chạy qua `cmd.exe` với cả nhánh lỗi lẫn mã thoát.

## 0.79.2 — lệnh dựng khôi lỗi GitHub phát ra một kho chết ngay giây đầu

`newGithubKhoiloi.mjs` chép **`worker.mjs` + `quest-engine`**, và chỉ ngần ấy — đúng như bình chú
của chính nó khai: „Worker chỉ cần scripts/worker.mjs, toàn bộ src/lib/quest-engine/, và
playwright-core". Câu ấy **đã hết đúng** từ commit「khôi lỗi đi theo trạm」, thứ thêm vào
`worker.mjs` một import thứ ba: `../src/lib/worker/controlFollow.mjs`.

Kho phát ra sẽ chết bằng `ERR_MODULE_NOT_FOUND` ở giây đầu tiên — **trên một máy khác, trong nhật
ký Actions của một tài khoản khác**, sau khi mọi bước ở máy phát hành đều báo xanh. Chưa ai vấp
chỉ vì script này chưa từng chạy thật (máy phát triển không có `gh`).

Vá hai lớp, và lớp thứ hai mới là lớp đáng kể:

**`--dry-run` giờ dựng thật rồi mới dừng.** Bản trước thoát ngay sau khi in kế hoạch, nên nó soi
được đúng mấy con số mà người ta vốn đã tự gõ ra — còn phần duy nhất thật sự có thể sai, danh
sách tệp phải chép, thì không lượt chạy khô nào chạm tới. Giờ nó chép, thay `WORKER_ID` trong
workflow, soi đường import, in cây 19 tệp, rồi dọn sạch. Tức **mọi việc không cần `gh` đều đã có
bằng chứng**; chỉ bốn lời gọi `gh` ở cuối là còn chưa.

**`assertImportsResolve` không đi kèm một cái tên tệp nào.** Nó duyệt cây vừa dựng, rút mọi đường
`import` tương đối (cả `from "…"` lẫn `import("…")`) và ném nếu có cái nào trỏ vào hư không. Vá
bằng cách thêm đúng một dòng chép thì lần sau — khi ai đó thêm import thứ tư — sẽ hỏng y hệt; câu
hỏi phải là câu hỏi tổng quát. Đã thử đột biến: gỡ lượt chép ấy đi thì lượt chạy khô đỏ ngay, kèm
tên tệp thiếu và chỗ phải sửa.

Không đụng mã ứng dụng, nên không cần deploy.

## 0.79.1 — cỗ máy chuyển trạm đã hỏng suốt một tuần mà không ai biết

`assertTablesCovered` ném với BẤT KỲ bảng nào ở đích mà nó không biết tên, và nó được gọi ở dòng
đầu tiên của `truncateAll`, tức bước đầu tiên của một lượt đồng bộ. `notices` và `notice_reads`
ra đời 11/08/2026 và **cố ý** không nằm trong `SYNC_TABLE_ORDER` — nhưng không ai nối hai điều ấy
lại. Đo trên một database đã áp đủ 26 migration ngày 12/08: **13 bảng thật, 11 tên trong sổ.**

Nghĩa là lượt chuyển trạm kế tiếp sẽ chết ngay ở dòng đầu với `đích có thêm: notice_reads,
notices`. Không ai vấp vì lần diễn tập gần nhất là **10/08 — trước khi hai bảng ấy tồn tại**. Nó
chỉ lộ ra hôm nay vì có người đi đếm bảng trên database thật cho một việc khác.

Bài học nằm ở **hình dạng**, không ở hai cái tên: một quyết định「cố ý bỏ qua」sống trong bình chú
thì **cái hàng rào không đọc được nó**. Nay nó là dữ liệu — `UNSYNCED_TABLES` — và hàng rào hỏi
đúng chỗ. Bảng lạ thật vẫn bị chặn y như cũ; nới hàng rào không được biến nó thành cổng mở toang,
và có một ca kiểm chứng đứng canh đúng điều đó.

**Vì sao luật này sai được lâu thế: phép kiểm duy nhất canh nó đòi một database thật.**
`verify:mirror-sync` bắt đầu bằng `if (!process.env.DATABASE_URL) throw`, nên phần lớn thời gian
nó không chạy. Phần QUYẾT ĐỊNH nay tách ra thành hàm thuần `reviewTableCoverage`, và
`npm run verify:mirror-tables` đóng đinh nó mà không cần dựng gì — cùng lẽ với `permissions.ts`.
Ca đầu tiên của script ấy là **đúng cảnh đã hỏng**, viết bằng đúng 13 cái tên đếm được trên
database thật, không phải một cảnh giả định.

Và nói cho hết một hành vi trước nay chỉ ngầm: `truncateAll` chạy `cascade`, nên hai bảng ấy vẫn
bị **xoá sạch** ở đích mỗi lượt chuyển (cả hai đều trỏ về `users`) — chúng chỉ không được chép
lại. Đúng ý muốn của `schema.ts`, nhưng là một hành vi chứ không phải một sự bỏ qua, nên nó phải
có một dòng. Ngày nào có bảng mới trỏ về `users` mà đích CẦN giữ, `cascade` sẽ lặng lẽ nuốt nó.

## 0.79.0 — nuôi kho khôi lỗi GitHub, và câu trả lời cho câu hỏi gác cổng

Tab **Kho GitHub** trong trang Tông Môn, cộng một vòng nuôi chạy mỗi ngày trong `/api/cron`: ngó
trạng thái lịch của từng kho khôi lỗi, và ghi một dòng mốc vào `.github/heartbeat.txt` mỗi ~20
ngày. GitHub tắt lịch `schedule` của kho công khai sau **60 ngày không có commit**, và khi tắt thì
khôi lỗi im lặng ngừng lên ca — không dòng đỏ nào, không ai được báo.

**Câu hỏi mà 0.78.1 dặn phải hỏi TRƯỚC KHI XÂY đã có câu trả lời, và câu trả lời là KHÔNG XÂY
ĐƯỢC lối rẻ.** Nếu commit bằng `GITHUB_TOKEN` của chính workflow được tính là hoạt động kho thì
mỗi kho tự nuôi mình bằng ba dòng YAML và cả tính năng này biến mất. Đi tìm ngày 12/08/2026:

- Tài liệu GitHub nói **đúng một câu** về luật ấy — *"scheduled workflows are automatically
  disabled when no repository activity has occurred in 60 days"* — không định nghĩa「repository
  activity」, không nhắc `GITHUB_TOKEN` chữ nào.
- `gautamkrishnar/keepalive-workflow`, bản cài đặt phổ biến nhất của đúng lối ấy, nay là một
  trang **"disabled by GitHub Staff due to a terms of service violation"**. Chính tác giả từng
  thừa nhận commit tự động có thể vi phạm điều khoản.
- Công cụ còn sống (`gh-workflow-immortality`) thì không commit gì cả — nó gọi API bật lại
  workflow, và ghi rõ `GITHUB_TOKEN` **không đủ quyền**, phải dùng PAT.

Nên hệ thống PAT vẫn được xây, nhưng xây để **để lại ít dấu chân nhất có thể**: **ngó mỗi ngày,
ghi mỗi ~20 ngày**. Hai nhịp ấy tách nhau là toàn bộ giá trị của con số — biết kho hỏng ngay
trong ngày, mà chỉ ~18 commit rác một năm thay vì 365, và vẫn còn 40 ngày dự phòng trước mốc 60.

**Nhánh tự chữa mới là phần đáng tiền.** Lịch đã bị tắt vì im lặng thì một commit mới KHÔNG tự bật
nó lại — GitHub đòi một lượt bật tường minh. Thiếu điều này thì hệ thống nuôi được kho khoẻ nhưng
bó tay trước đúng cái kho đã ngã, tức vô dụng ở ca duy nhất nó thật sự cần thiết.

**Và một điều cố ý KHÔNG làm:** kho bị tắt **tay** thì để nguyên, kể cả khi Gia chủ bấm「Nuôi
ngay」. Đó là quyết định của một con người; bật lại giùm là cãi lại, mà cãi lặng lẽ. Hai ca kiểm
chứng canh luật này **đếm số lượt PUT** chứ không chỉ đọc kết quả — "không ghi gì cả" là một hành
vi, và một hàm trả về đúng chữ trong lúc lén ghi một commit thì vẫn là hỏng.

Sổ nằm trong `app_settings` chứ không phải một bảng riêng như bản phác ghi, và lý do nặng nhất
không phải「đỡ một migration」: `assertTablesCovered` NÉM khi database đích có bảng ngoài
`SYNC_TABLE_ORDER`. Một bảng mới mà quên khai ở đó không hỏng lúc migrate, không hỏng lúc chạy —
nó hỏng **giữa một lượt chuyển trạm**, đúng lúc đang có sự cố. Đổi lại, sổ tự đi theo mọi lượt
chuyển trạm.

Quyền là mã RIÊNG `github_station.manage`, chỉ Gia chủ — không dùng lại `admin.panel`, cũng không
dùng lại `site.switch`. PAT push được mã vào kho đang chạy khôi lỗi; hai sổ cùng bậc nguy hiểm
nhưng cầm hai loại chìa khác nhau, và ngày muốn giao cái này mà không giao cái kia thì phải có sẵn
hai cái tên.

**Vá kèm: `npm run verify:permissions` đã ĐỎ từ 11/08/2026 mà không ai biết.** Bảng oracle trong
script thiếu `notice.broadcast` rồi `site.switch`, nên nó chết bằng một `TypeError` giữa vòng lặp.
Đáng lẽ `Record<Permission, …>` đã chặn ở khâu biên dịch — nhưng `tsconfig.json` **loại cả thư mục
`scripts`**, nên không lượt `tsc` nào ngó tới tệp ấy. Nay có một vòng kiểm tường minh nói ra mã
nào đang thiếu, thay vì một stack trace.

## 0.78.1 — chép lại thiết kế「nuôi kho khôi lỗi」trước khi nó trôi mất

GitHub tắt lịch `schedule` của một kho sau **60 ngày không có hoạt động commit**. Kho khôi lỗi thì
gần như không ai đụng vào — nó chỉ chạy — nên mốc ấy sẽ tới, và khi tới thì khôi lỗi im lặng ngừng
lên ca mà không báo ai.

Tính năng chưa làm. Nhưng bốn điều đã bàn ra được thì chép vào
[deploy/github-actions.md](deploy/github-actions.md) mục 7 ngay, vì hai trong số đó **đổi hẳn hình
dạng thiết kế** và người bắt tay sau sẽ mất công tìm lại:

- **Hỏi TRƯỚC KHI XÂY: commit bằng `GITHUB_TOKEN` có tính là repository activity không?** Nếu có
  thì mỗi kho tự nuôi mình bằng một bước YAML, và cả hệ thống bảng + PAT + tab admin + job biến
  mất. GitHub nói rõ commit ấy không kích hoạt workflow mới, nhưng KHÔNG nói nó có tính là hoạt
  động kho hay không — hai chuyện khác nhau, đừng suy cái này ra cái kia.
- **Không cần `git push`.** `PUT /repos/{owner}/{repo}/contents/{path}` tạo ra một commit thật,
  nên job chạy gọn trong một Vercel function — không binary `git`, không clone. Đây là chỗ dễ đi
  vòng nhất nếu không biết.
- **Không cần lịch mới**: `vercel.json` đã có cron ngày, và Hobby cho đúng một lần mỗi ngày.
- **PAT nguy hiểm hơn cookie game** vì nó push được mã: lưu bằng `secretBox`, và quyền quản phải
  là mã RIÊNG chỉ Gia chủ — được xem môn đồ không đồng nghĩa được cầm chìa push mã vào bốn tài khoản.

Ghi ra vì một thiết kế sống trong khung chat là một thiết kế sắp mất; sống trong repo thì người
sau đọc được.

## 0.78.0 — một lệnh dựng thêm một khôi lỗi GitHub ở tài khoản bất kỳ

`node scripts/newGithubKhoiloi.mjs --owner <tài-khoản>` — từ kho trắng tới lượt chạy đầu tiên.
Mỗi tài khoản GitHub là một quỹ phút Actions riêng, nên thêm một tài khoản là thêm một khôi lỗi
tông môn nữa mà không tốn đồng nào; việc dựng thì lặp đi lặp lại, và「lặp đi lặp lại」là chỗ để
quên — quên `--public` thì mất quỹ phút miễn phí, quên đổi `WORKER_ID` thì hai tiến trình ghi đè
nhau trong bảng `workers`.

**Kho sinh ra KHÔNG phải bản sao của web repo** — chỉ `scripts/worker.mjs`, `src/lib/quest-engine/`,
một `package.json` ghim đúng `playwright-core` đang dùng, và workflow. Giữ NGUYÊN bố cục thư mục
là cố ý: `worker.mjs` import `../src/lib/quest-engine/…`, nên chép nguyên hình dạng thì không
phải viết lại một đường dẫn nào — đúng cái bẫy mà `buildWorkerBundle.mjs` phải chống bằng phép
rewrite.

**Workflow lấy NGUYÊN bản của web repo rồi chỉ thay hai dòng** (id khôi lỗi, địa chỉ web), và
phép thay tự kiểm lại kết quả rồi NÉM nếu không khớp. Chép tay một bản thứ hai là hẹn ngày hai
bản trôi khỏi nhau — mà bộ số 290/50/350/360 thì không được phép lệch.

Dựa vào `gh` thay vì tự gọi API: đặt secret đòi mã hoá sealed-box (X25519 + XSalsa20), thứ Node
không có sẵn, nên làm tay là kéo `libsodium` vào một app web chỉ để phục vụ một script phát hành.
Token đi qua STDIN chứ không qua đối số — đối số nằm trong command line mà ai mở Task Manager
cũng đọc được.

**Hai lỗi do chính lượt chạy khô bắt được**, và cả hai đều thuộc loại hỏng-lặng-lẽ:

- `WEB_URL` đọc từ `.env` ra đúng chuỗi `"[SENSITIVE]"` — biến ấy nằm trong nhóm bị Vercel che.
  Nướng nó vào workflow là phát ra một khôi lỗi gọi về địa chỉ không tồn tại, hỏng ở một kho
  KHÁC, sau khi mọi bước ở đây đều báo xanh. Nay kiểm「có phải URL http(s) thật không」rồi mới
  dùng, kèm `--web-url` cho ca cần địa chỉ khác.
- Phép kiểm `gh` chặn cả `--dry-run`. Lượt chạy khô sinh ra để soi kế hoạch trên một máy chưa
  cài `gh`, trong lúc còn đang cân nhắc — chặn nó là lấy mất đúng công dụng của nó. Nay nó đứng
  sau, lượt chạy thật vẫn hỏng sớm trước khi tạo bất cứ thứ gì.

**Chưa chạy thật lần nào:** máy phát triển không có `gh`, nên mọi bước từ `gh repo create` trở đi
mới chỉ đúng trên giấy. Lượt dựng đầu tiên nên chạy `--dry-run` trước, rồi soi kỹ ba mốc: kho ra
đúng CÔNG KHAI, secret hiện trong Settings, và `WORKER_ID` trong workflow của kho mới KHÁC mọi
khôi lỗi đang chạy.

## 0.77.0 — Hàng Đợi có tab Khôi Lỗi, và id khôi lỗi tông môn chỉ bậc trị sự thấy

Từ hôm có khôi lỗi tông môn **thứ hai** (0.76.0), trang Hàng Đợi thiếu hẳn một câu trả lời: mọi
dòng đều ghi「khôi lỗi tông môn」như nhau, nên không ai biết đàn đang nằm trong tay cái nào —
`tong-mon-khoiloi` trên VM hay `github-khoiloi` trên GitHub Actions. Mà đó đúng là câu đầu tiên
phải hỏi khi một đàn đứng im.

**Nay mỗi dòng khai đích danh — nhưng chỉ với bậc trị sự** (`admin.panel`). Môn đồ thường vẫn
đọc「khôi lỗi tông môn」, **kể cả trên đàn của chính họ**, và chỗ ấy là một siết lại chứ không
phải giữ nguyên: trước bản này dòng của mình luôn kèm id, nên tên tiến trình tông môn vẫn ra tới
màn hình mọi người qua chính đàn của họ. Đó là chi tiết vận hành — máy nào, trạm nào — mà môn đồ
không dùng được vào việc gì, còn tông môn thì hở ra hình dạng hạ tầng của mình. Id khôi lỗi
**RIÊNG** vẫn chỉ chủ nó thấy, bậc trị sự cũng không: máy ở nhà người ta không phải hạ tầng của
tông môn. Hai vế ấy nay nằm gọn trong một hàm thuần (`visibleWorkerId`) thay vì rải trong một
biểu thức giữa vòng `map`.

**Tab KHÔI LỖI** trả lời câu còn lại: còn ai đang trực để nhặt việc. Một hàng dài mười đàn mang
nghĩa hoàn toàn khác nhau tuỳ khôi lỗi đang trực hay đã tắt, mà trước bản này trang chỉ nói được
vế đầu — ai đọc「11 đang nghỉ」lúc cả tông môn đứng im thì không có cách nào biết đó là cooldown
hay là không còn ai làm việc. Môn đồ thường thấy MỘT dòng gộp cho khôi lỗi tông môn cộng khôi lỗi
riêng của chính mình; bậc trị sự thấy TỪNG tiến trình một, kèm số bản. Huy hiệu trên tab hiện kể
cả khi bằng **0**, ngược với hai tab kia: ở đây số 0 chính là tin đáng báo.

**Sổ khôi lỗi đi CHUNG ảnh chụp hàng đợi**, không có endpoint riêng — hai câu hỏi ấy chỉ có nghĩa
khi trả lời cùng một khoảnh khắc, và một danh sách khôi lỗi cũ hơn hàng đợi sẽ vẽ ra cảnh「không
ai trực」ngay cạnh một đàn đang chạy. Mốc điểm danh chỉ đi xuống dây khi khôi lỗi ĐANG VẮNG: khôi
lỗi trực thì gõ cửa mỗi 5 giây, mà ảnh chụp lại đi qua SSE với một phép so nguyên văn để quyết
định có đẩy khung mới hay không — nhét một con số nhấp nháy vào đó là phép so ấy thôi lọc được gì.

**`verify:continuous` đã ĐỎ SẴN từ 08/08/2026** và không ai thấy: nó còn ghim luật cũ「tên nhiệm
vụ của người khác phải bị cắt」trong khi `queue.ts` đã cố ý đổi phía đúng hôm ấy theo yêu cầu của
tông chủ. Chốt được sửa cho nói đúng luật hôm nay — chứ không gỡ đi — rồi thêm 14 chốt cho phép
cắt id: cùng một dữ liệu, hai con mắt, môn đồ không thấy id tông môn (kể cả trên đàn của mình),
bậc trị sự không thấy id khôi lỗi riêng của người khác, và sổ khôi lỗi không bao giờ mang máy nhà
của người thứ ba.

**Mục 0.72.0 dời xuống đúng chỗ** trong tệp này: nó nằm trên 0.76.x suốt từ hôm hai phiên cùng
sửa CHANGELOG một lúc, mà luật của tệp là mới nhất ở trên.

## 0.76.2 — tài liệu cho khôi lỗi thứ hai, viết cho người đọc sau

[deploy/github-actions.md](deploy/github-actions.md) — tệp mới, đứng cạnh `deploy/oracle/README.md`
như hai tài liệu ngang hàng cho hai khôi lỗi ngang hàng. Kèm một dòng trong sơ đồ kiến trúc ở
[README.md](README.md), vì trước lượt này nó vẫn kể rằng chỉ có MỘT khôi lỗi tông môn.

Ba điều tệp ấy tồn tại để nói, và cả ba đều là thứ người đọc sau dễ làm ngược:

- **Đừng dựng tầng phân công.** Nó đã có sẵn ở chỗ không ai nghĩ tới: câu UPDATE nguyên tử của
  `claimNextJob` cộng index `jobs_one_active_per_account`. Viết thêm một bảng chia việc là dựng
  một luật thứ hai sống lệch luật thật.
- **Đừng thêm lựa chọn theo tên máy.** `workerPrefFilter` lọc theo `scope.kind`, không theo
  `worker_id` — nên thêm khôi lỗi thứ ba không phải sửa dòng luật nào. Hàng rào viết theo TÊN
  thì mỗi lần thêm máy là một dịp để quên.
- **Đừng vặn lẻ một con số.** 290 + 50 < 350 < 360, và lịch phải DÀY hơn tuổi thọ. Hạ hạn chờ
  thu xuống dưới ~40 phút là tự tay cắt ngang ván Mê Cung 35 phút — đúng cái việc mà cơ chế rút
  lui sinh ra để tránh.

Mục 5 ghi thẳng hai đoạn mã **chưa từng chạy trên Linux**: đường SIGTERM (không kiểm được dưới
Windows vì Node ở đó không hỗ trợ tín hiệu ấy) và nhánh "còn đàn dở khi hết hạn thu". Mục 6 ghi
ba rủi ro đã được cân nhắc và chấp nhận, để người sau biết đó là quyết định chứ không phải sơ suất.

## 0.76.1 — người dùng vẫn chỉ chọn HẠNG khôi lỗi, không chọn máy

Đổi tên khôi lỗi GitHub thành `github-khoiloi` cho khớp lệ đặt tên của VM (`tong-mon-khoiloi`).

Và ghi lại một điều đáng ghi vì nó ĐÃ đúng sẵn chứ không phải vừa được làm: người dùng **không
bao giờ chọn một cái máy**. Ô「Giao đàn cho」chỉ có ba lựa chọn theo HẠNG — tông môn / máy nhà /
ai rảnh cũng được — và `workerPrefFilter` lọc theo `scope.kind` (`operator` hay `user`), không
theo `worker_id`. Bất kỳ tiến trình nào xác thực bằng `WORKER_TOKEN` toàn cục đều là `operator`,
nên `tong-mon-khoiloi` và `github-khoiloi` đứng ngang nhau dưới mắt câu claim.

Nhờ vậy việc「phân phối」không cần một tầng nào cả: chọn tông môn thì cả hai cùng đủ tư cách, và
Postgres quyết ai cầm bằng chính câu UPDATE nguyên tử — máy nào rảnh trước thì nhặt trước. Thêm
một khôi lỗi tông môn thứ ba ngày mai cũng không phải sửa dòng nào.

Đây là lý do một hàng rào viết theo HẠNG thắng một hàng rào viết theo TÊN: cái sau sẽ bắt ta sửa
luật mỗi lần thêm máy, và mỗi lần sửa là một dịp để quên.

## 0.76.0 — khôi lỗi tông môn thứ hai, chạy trên GitHub Actions

Một khôi lỗi tông môn nữa, trên runner của GitHub, chạy song song với khôi lỗi trên VM.

**Không có cơ chế điều phối nào giữa hai bên, và đó là chủ ý.** Postgres đã phân xử sẵn:
`claimNextJob` là MỘT câu UPDATE nguyên tử nên hai khôi lỗi giành nhau thì nhận hai dòng khác
nhau hoặc một dòng và một null; cộng index `jobs_one_active_per_account` thì hai đàn cùng một
tài khoản là bất khả thi về cấu trúc. Dựng thêm một tầng chia việc ở đây chỉ là đẻ ra một luật
thứ hai sống lệch luật thật.

**Thứ THẬT SỰ đẻ ra lỗi nằm chỗ khác:** `worker.mjs` chạy `for(;;)` vô tận, không có đường
thoát êm — mà runner bị giết cứng ở mốc 6 giờ. Bị giết giữa một ván Mê Cung 35 phút thì nhịp
tim tắt và `reapStaleJobs` kết liễu đàn ấy thành `failed` sau 3 phút: mất trọn một vòng của một
đạo hữu, đều đặn mỗi 6 tiếng. Nên toàn bộ tính năng quy về một pha rút lui.

`WORKER_MAX_LIFETIME_MS` — quá hạn thì THÔI NHẬN VIỆC MỚI, không chết ngay. `WORKER_DRAIN_TIMEOUT_MS`
— chờ tối đa bấy nhiêu cho đàn đang dở đi nốt vòng. Cả hai **mặc định 0 = vô hạn**, nên khôi lỗi
trên VM và trên máy nhà giữ nguyên hành vi cũ từng byte; chỉ nơi có đồng hồ treo trên đầu mới đặt.

Ba con số của workflow, mỗi con số một lý do:

| | |
|---|---|
| thôi nhận việc ở phút **290**, chờ thu tối đa **50** | 340 < 350 (timeout job) < 360 (trần nền tảng) — hai lớp đệm, mỗi lớp 10 phút |
| lịch **4 giờ/lần** trong khi một lượt sống ~4,8 giờ | lượt kế đã nằm chờ sẵn lúc lượt cũ thu đàn, nên khoảng hở gần bằng 0; `concurrency` giữ đúng một chạy + một chờ |
| **2 ghế** trên runner 4 nhân | đo 10/08 trên VM 4 vCPU: 8 ghế → load 14 và đàn hỏng vì timeout; runner còn ít RAM hơn và chia sẻ I/O |

`WORKER_ID=github-khoiloi`, khác VM (`tong-mon-khoiloi`) — trùng tên thì hai tiến trình ghi đè
nhau trong bảng `workers` và mục Khôi Lỗi nói dối về việc ai đang trực.

Hết hạn chờ mà còn đàn dở thì thoát với mã **khác 0**: chuyện ấy nghĩa là có người sắp mất một
vòng, và nó đáng hiện đỏ chứ không đáng lặng lẽ trôi qua.

**Đã biết và chấp nhận:** secret nằm trong Secrets của một repo CÔNG KHAI, và nhật ký Actions
của repo công khai thì ai cũng đọc được, vĩnh viễn — trong khi việc của khôi lỗi là nhận cookie
game đã giải mã. Tông chủ đã cân nhắc và chốt.

## 0.75.0 — bỏ chạy song song: một vòng đi đúng thứ tự hồ sơ, Mê Cung luôn cuối cùng

**Mê Cung luôn là nhiệm vụ CUỐI CÙNG, Luyện Đan Đường áp chót.** Đó là yêu cầu, và bỏ chế độ song
song chính là thứ thực hiện nó: chạy từng nhiệm vụ một thì thứ tự đúng bằng `order` trong hồ sơ —
`… 95 Hỷ Sự Đường → 100 Khoáng Mạch → 105 Luyện Đan Đường → 110 Mê Cung`. Không thêm cơ chế nào,
không thêm "pha đuôi" phải giữ đồng bộ: thứ tự ấy là hệ quả trực tiếp của dữ liệu vốn đã đúng.

**Vì sao phải BỎ chứ không phải xếp lại thứ tự khởi chạy.** Khi mọi nhiệm vụ được phóng cùng lúc,
thứ tự hành sự thật là thứ tự **giành được cổng điều phối**, không phải thứ tự trong hồ sơ. Mê Cung
có thể giữ cổng ấy tới 35 phút trong lúc chờ đủ phòng 5 người — đó chính là cách những nhiệm vụ một
phút bị bỏ đói. Xếp lại thứ tự phóng không cứu được, vì cổng là toàn cục và các đàn khác cũng xếp
hàng trong đó.

Gỡ: nhánh song song trong `runCycle.mjs`, hai trợ thủ đã thành mã chết (`questTabLimit` với biến
môi trường `WORKER_QUEST_TABS`, và `mapWithLimit` cùng 4 phép kiểm của nó), ô tick「Chạy song song
các nhiệm vụ」trên Ngọc Giản, và dòng đọc form. Trường `parallelQuests` **giữ lại trong schema**
theo đúng lệ của `runner` — Zod strip là mất round-trip của document cũ — nhưng không còn ai đọc.

**Cổng điều phối toàn cục VẪN còn và vẫn cần**: tuần tự trong một đàn không có nghĩa là một mình
trên máy — VM chạy nhiều đàn cùng lúc, nên hai nhiệm vụ trang riêng của HAI đàn khác nhau vẫn có
thể dẫm chân nhau trên cùng hai nhân. Đó đúng là sự cố mà cổng ấy sinh ra để chặn.

Sáu chốt smoke mới ghim thứ tự cho **cả hai hạng đàn** (VIP và thường) — và chúng đã bắt được một
cái sai thật ngay lần chạy đầu: bật hết mọi nhiệm vụ rồi xếp chung sẽ ra danh sách nhân đôi, vì mỗi
nhiệm vụ có cặp sinh đôi VIP/thường; phải lọc theo hạng như đời thật mới đúng. Bản desktop nhận cùng
thay đổi ở 1.56.0. Tổng 310 thuận.

## 0.74.0 — Hỷ Sự Đường cho chọn vào tiệc cưới nào, và nói ra nó thấy gì

**Tuỳ chọn mới「Vào tiệc cưới nào」**: *Chưa chúc* (mặc định, đúng hành vi cũ) / *Đã chúc* / *Tất
cả* — ghi chú 6 của bản ghi 11/08/2026 (`custom-20260811-233113`).

**Điều kiện dừng phải đổi theo, và đây mới là chỗ suýt hỏng.** Vòng lặp cũ dừng khi
`Hidden .not-blessed` — đúng khi chỉ vào phòng chưa chúc, vì chính lời chúc rút cạn điều kiện.
Nhưng chọn *Đã chúc* thì chúc xong lại **làm TĂNG** số `.blessed`, nên `until` không bao giờ đạt
và vòng lặp quay lại đúng những phòng cũ suốt 15 vòng / 30 phút. Nay quest giữ **sổ phòng đã ghé
của một lượt** (trong `sessionStorage` — thứ sống qua cú điều hướng mà flow này làm liên tục) và
dừng khi không còn phòng nào khớp bộ lọc mà chưa ghé. Phòng được ghi vào sổ **trước** khi điều
hướng, nên một phòng hỏng giữa chừng cũng không bị chọn lại — vòng lặp luôn tiến.

**Phòng đã chúc không phải "phòng chưa chúc thiếu mất cái nút".** Đo trên bản ghi: site bỏ HẲN
form — không `#blessing-default-options`, không `.blessing-form` — và thay bằng `.blessing-message`
("Đạo hữu đã gửi lời chúc phúc cho cặp đôi này!"). Flow cũ chờ form 25 giây rồi hỏng, tức *Đã chúc*
sẽ hỏng ở **mọi** phòng. Nay bước vào phòng chờ **một trong hai** hình dạng, và chỉ cắm cờ
`body.jvz-can-bless` khi form có thật; bốn bước gửi lời chúc gác theo cờ ấy. Bước「nút gửi đã biến
mất」cố ý **không** gác — nó vẫn phải canh cú gửi trượt ở phòng chưa chúc, nơi một lần trượt là mất
30 Tiên Ngọc.

**Và nó nói ra nó thấy gì.** Mỗi lần mở modal đều kể: tổng số tiệc, bao nhiêu đã chúc, bao nhiêu
khớp bộ lọc, còn bao nhiêu chưa ghé — thay cho một câu「đã chúc phúc hết」không kèm con số nào.

**KHÔNG lọc theo lì xì.** Ghi chú 6 của bản ghi đòi bỏ qua tiệc đã phát lì xì; chỉ đạo ngày 12/08
thì ngược lại — cứ vào. Ghi ra đây để người đọc sau không tưởng là sót.

**Fixture của chính bộ smoke này đã SAI và được sửa**: phòng đã chúc của nó vẫn dựng cả form, nên
nó không bao giờ bắt được cái hỏng ở trên — đúng bài học「phép kiểm phải mang hình dạng nhà cung
cấp thực sự phát ra」đã trả giá ở Mê Cung. Bốn chốt mới lái trọn nhánh *Đã chúc* qua engine thật:
vào đủ ba phòng, không gửi thêm lời chúc nào, và vòng lặp DỪNG chứ không quay lại phòng cũ.

Hồ sơ lên **schema 54** ở cả hai bên; bốn đoạn script khớp từng byte giữa hai bản sinh đôi và chốt
chống-trôi nay canh cả chúng (7 cặp). Bản desktop nhận cùng thay đổi ở 1.55.0. Tổng 310 thuận.

## 0.72.0 — hạn lưu nhật ký đàn đặt được theo GIỜ, không chỉ theo ngày

Núm ở tab Bảo Trì trước nay chỉ nhận NGÀY (1–365), mà đơn vị nhỏ nhất là một ngày thì không đặt
được những mốc ngắn — 12 giờ, 6 giờ — đúng lúc `job_events` phình nhanh. Nay ô số đứng cạnh một
ô chọn đơn vị: **giờ** hay **ngày**.

**Lưu xuống database bằng GIỜ** (`jobEvents.retentionHours`, 1–8760 — đúng 365 ngày cũ kể lại
bằng giờ), không lưu kèm một trường đơn vị. Lưu kèm đơn vị nghĩa là mọi chỗ đọc hạn lưu (lượt
quét, hai con số thống kê, câu thông báo sau khi Lưu) phải tự nhớ nhân lại — và chỗ nào quên là
xoá sớm gấp 24 lần, thứ không ai thấy cho tới lúc đi tìm một dòng nhật ký không còn ở đó nữa.
Đơn vị chỉ sống trong cái form.

**Document cũ vẫn đọc được.** Mọi document đã ghi trước bản này mang `retentionDays`, và schema
đổi nó thành giờ (×24) thay vì rơi về mặc định — đo trên database thật: `{"retentionDays":7}`
đọc ra đúng 168 giờ. Bỏ nhánh ấy đi thì hạn lưu trưởng môn đã đặt biến mất lặng lẽ ngay nhịp
deploy. Lần Lưu đầu tiên ghi ra `retentionHours` và khoá cũ tự rụng.

**Ô số KHÔNG tự đổi giá trị khi đổi đơn vị** — đổi hộ là quyết định hộ, mà「7」có thể là 7 ngày
đang gõ dở lẫn 7 giờ vừa định. Thay vào đó là một dòng「Sẽ giữ: …」chạy theo bàn phím, gọi ĐÚNG
hàm mà server sẽ kiểm, nên nó không bao giờ hứa một thứ mà cú bấm Lưu lại từ chối.

**Đơn vị vắng mặt thì TỪ CHỐI, không đoán.** Ca thật: một tab admin mở từ bản cũ, form chưa có ô
đơn vị. Đoán「giờ」cho một con số người ta định là「ngày」là cắt hạn lưu xuống 1/24 và lượt quét
kế tiếp xoá thật — một cái nút Lưu không được phép có nhánh im lặng nào dẫn tới đó.

**Đặt dưới một ngày thì form nói thẳng cái giới hạn của nó:** cron gói Hobby chạy `0 3 * * *` —
**một lần mỗi ngày**. Hạn lưu 6 giờ không có nghĩa là quét mỗi 6 giờ; muốn dọn đúng mốc thì bấm
「Quét ngay」. Không có dòng ấy thì núm mới trông như hỏng, đúng cái bẫy mà nút「Quét ngay」đã
sinh ra để gỡ ở bản trước.

**Đo trên database thật trước khi phát hành**: đặt 25 giờ (cố ý không tròn ngày, và cắt đôi đống
dữ liệu) → app đếm 10.183/12.889 dòng quá hạn, một câu SQL độc lập `now() - interval '25 hours'`
đếm đúng 10.183, lệch 0. Cùng con số ấy nếu bị hiểu thành 25 NGÀY thì ra 0 dòng — nên phép đo này
đỏ được, không phải một dấu tích cho vui. `verify:maintenance` nay giữ thêm: hai biên theo từng
đơn vị, đơn vị lạ/vắng, document cũ theo ngày, ca có cả hai khoá, và vòng đời「lưu → chẻ ra rót
vào form → bấm Lưu mà không sửa gì」phải về đúng con số cũ (mở trang admin rồi bấm Lưu không được
tự đổi hạn lưu của chính mình).

## 0.71.0 — bản desktop nhận cùng thiết kế, và có chốt giữ hai bản không trôi khỏi nhau

Bản 0.70.0 đổi cách Mê Cung hỏi trần ngày ở phía web. Bản này chở nguyên thiết kế ấy sang desktop
(`1.54.0`) — bên đó trước nay vẫn so chuỗi `"385/385"` ở **hai** chỗ, sai với mọi tài khoản có
trần khác, và chưa từng nhận cả bản vá 0.69.0.

**Hồ sơ lên schema 53** ở cả hai bên. Bên desktop, bump schema là thay hồ sơ đã lưu ngay lần mở
đầu tiên — phải bật lại nhiệm vụ và chọn lại tuỳ chọn. Bên này schema chỉ là con số, nhưng hai bản
sinh đôi phải mang cùng một số, và nay có chốt bắt đúng điều đó.

**Chín chốt smoke mới đọc THẲNG `DefaultQuestProfile.cs` của repo desktop** (qua đường dẫn anh em)
và so **từng byte** ba đoạn script Mê Cung, cộng số schema, cộng selector cờ đầy trần, cộng việc
bên ấy không còn `Text = "{{capCheck}}"` nào. Ba đoạn script ấy sống ở hai nơi và là JavaScript
nằm trong chuỗi: **không trình biên dịch nào bắt được lúc chúng lệch nhau** — chỉ có một đàn chạy
sai vào một ngày nào đó. Chốt bỏ qua (không đỏ) khi không thấy repo desktop nằm cạnh, vì bộ smoke
này còn chạy ở nơi chỉ có repo web.

Cả chín chốt đã được chạy ngược lên `DefaultQuestProfile.cs` ở `HEAD` để chắc chúng **đỏ được**:
9 bắt, 0 chốt vô dụng.

## 0.70.0 — Mê Cung hỏi MÁY CHỦ còn bao nhiêu huyền tinh, thay vì nạo chữ khỏi trang

Bản ghi 11/08/2026 (`me-cung-20260811-171336`) bắt trọn một lượt đánh, và cái rương cuối lượt
nói ra tất cả. `POST /wp-json/me-cung/v1/claim-boss5-chest` trả về:

```json
"huyen_tinh": 0, "huyen_tinh_daily_total": 385,
"huyen_tinh_daily_cap": 385, "already_got_items": true
```

Sáu ô vật phẩm — tu vi, tinh thạch, tiên ngọc, xu khoá, huyền tinh, chủ dược — **rơi số 0 cả
sáu**. Hai phút đánh không được gì, vì trần ngày đã đầy từ trước. Đó chính là cái mà người dùng
nhìn thấy dưới dạng「đánh xong một lượt là kẹt」: đàn cứ mở hiệp mới để lĩnh những cái rương rỗng
cho tới khi hết trần 6 hiệp / 35 phút.

**Nay trần ngày đọc từ phản hồi ấy.** Một bước mới ở đầu thân vòng gắn tai nghe vào `fetch` cho
đúng một địa chỉ (`claim-boss5-chest`), clone thân phản hồi rồi cất `total`/`cap`/`gain`/
`already_got_items` vào `sessionStorage`. Bước cuối thân vòng đọc lại, kể ra bằng số của máy
chủ —「Xong lượt đánh — huyền tinh hôm nay 385/385 (rương rỗng — hôm nay đã lấy hết vật phẩm) —
ĐÃ ĐẦY TRẦN, dừng ở đây」— rồi cắm cờ cho `until`.

**Vì sao `sessionStorage` chứ không phải `window`:** xong một lượt thì **trang tự nạp lại**. Bản
ghi có đúng hai `pageview`, cái thứ hai lúc `10:23:50`, ngay sau khi rương được lĩnh. Cú nạp ấy
xoá sạch `window` — và đó là lý do hai lỗi cũ tồn tại mà không ai thấy: bản tin cuối lượt (đọc
`window.__jvz`) **chưa chạy lần nào** trong 5 hiệp của một đàn thật, còn cờ `__jvzChatFightSent`
lẽ ra chặn câu chat sau hiệp đầu thì **gửi lại đủ 5 lần**. `sessionStorage` cùng gốc sống qua
nạp lại; cả hai lỗi tắt theo.

**Vì sao dám vá `fetch` ở đây** trong khi recorder vừa bỏ hẳn lối ấy: recorder có đường tốt hơn
(bắt ở tầng driver), một bước quest thì chỉ nói được tiếng DOM. Phạm vi cũng hẹp hơn hẳn — đúng
một địa chỉ, chỉ đọc, thân được `clone()` nên không ai bị mất body, và mọi nhánh đều trả lại
đúng promise gốc. Site dùng `fetch` cho toàn bộ API (đã kiểm: 9 chỗ `fetch(`, 0 chỗ
`XMLHttpRequest`).

**Ở sảnh vẫn kiểm như cũ** — và đó là chỗ quyết định có mở phòng hay không, nên nó phải đứng
riêng: trang vừa nạp thì con số trên ô chữ là của máy chủ. Bước ấy nay còn xoá số rương của lượt
ghé trước, vì `sessionStorage` sống lâu hơn một lượt ghé và một con số cũ sẽ làm hiệp đầu dừng
oan.

**Đường lui còn nguyên:** hiệp nào không lĩnh được rương (đội thua ải, tắt tự động mở rương) thì
mất bản tin nhưng KHÔNG mất cổng chặn — bước ấy lui về đọc ô chữ trên trang như trước.

19 chốt smoke mới, và chúng **chạy thật ba đoạn script ấy** bằng `new Function` trên một DOM giả
— kể cả tai nghe, với một `fetch` giả, để chắc nó bắt đúng số, không nuốt lời gọi khác, và gắn
hai lần là no-op. Đây là loại mã không trình biên dịch nào nhìn thấy: nó nằm trong JSON.

## 0.69.0 — Mê Cung phải RA KHỎI phòng cũ trước, không chỉ bấm giải tán rồi đi tiếp

Bước「chờ sảnh mê cung render」của Mê Cung là `waitForSelector #lobby-overview`, và nó **chưa
bao giờ chặn được gì**. Bản ghi 11/08/2026 (`me-cung-bonus-20260811-153934`) chụp DOM ở hai
thời điểm — lúc đang trong phòng và lúc đã về sảnh — và cả hai đều có đủ `#lobby-overview`,
`#btn-disband-room`, `#btn-start`, `#btn-leave-room`. Trang **không đổi DOM khi vào phòng**, nó
bật/tắt class `hidden` (`.hidden{display:none!important}`, lấy từ chính CSS trong bản ghi).

Nên `waitForSelector` qua ngay lập tức trong mọi hoàn cảnh, kể cả khi lượt chạy còn kẹt trong
phòng của lượt trước; và lời chú thích của chính bước ấy —「tới đây chắc chắn đang ở sảnh, không
ở trong phòng」— là một lời hứa suông. Lượt chạy đi thẳng xuống bấm「Lập Đội」trên một cái nút
đang bị khung phòng che.

Nay cổng ấy hỏi **hiển thị** (`waitForCondition` / `visible`), và **không optional**: không ra
nổi khỏi phòng thì lượt ấy hỏng ồn ào, thay vì lặng lẽ đi tạo phòng chồng lên phòng cũ.

**Site có HAI lối ra khỏi phòng, không phải một.**「Giải Tán」(`#btn-disband-room`) cho chủ
phòng và「Rời Phòng」(`#btn-leave-room`) cho thành viên — bản ghi có đủ cả hai trong DOM, cái
không dùng tới thì mang `hidden`. Trước bản này chỉ có lối giải tán, nên một tài khoản lỡ vào
phòng người khác sẽ kẹt lại **vĩnh viễn**: lượt nào cũng dò không thấy nút giải tán, rồi vẫn đi
tiếp và hỏng ở chỗ khác. Nay lượt dò soi cả hai, và mỗi cú bấm gác theo hiển thị của đúng nút
mình nên bấm nên hai lối không dẫm nhau.

**Còn một khe hẹp chưa bịt được, nói thẳng ra đây:** trang vẽ SẢNH TRƯỚC rồi mới hỏi
`/wp-json/me-cung/v1/user-status` và lật sang khung phòng. Trong khoảnh khắc đầu tiên,「đang ở
sảnh」là một câu trả lời sai. Lượt dò 8 giây ở đầu chính là cửa sổ chờ site trả lời; site chậm
hơn ngần ấy thì cổng vẫn qua nhầm. Bịt hẳn thì cần một dấu hiệu「user-status đã về」trên DOM, mà
bản ghi không cho thấy cái nào.

**Hồ sơ lên schema 52** (bản desktop sẽ thay hồ sơ đã lưu ngay lần mở đầu tiên — phải bật lại
nhiệm vụ và chọn lại tuỳ chọn). 14 chốt smoke mới, 7 cho mỗi bản sinh đôi VIP/thường; cả 15 chốt
(kèm chốt schema) đã được chạy ngược lên hồ sơ ở `HEAD` để chắc chúng **đỏ được** — không có
phép kiểm chết. Bản desktop nhận cùng thay đổi ở 1.52.0.

## 0.68.0 — nhiệm vụ ngày đã đủ lượt thì thôi mở lại

Chín nhiệm vụ ngày (Điểm Danh, Phúc Lợi Đường, Hoang Vực, Thí Luyện, Tế Lễ, Phúc Lợi VIP, Vòng
Quay, Vấn Đáp, Bí Cảnh) trước bản này được mở lại **mỗi vòng, cả ngày**, kể cả khi lượt đã hết
từ sáng. Mỗi lượt mở là một trang nặng dựng trên một VM hai nhân, và bảy vòng sau đó chỉ để đọc
lại đúng một câu trả lời đã biết.

Nay mỗi đàn giữ một **sổ đủ lượt hôm nay**. Vòng nào thấy một nhiệm vụ tự báo hết lượt thì ghi
tên nó vào sổ; các vòng sau không mở trang ấy nữa. Cả kế hoạch đã đủ lượt thì vòng ấy **không
mở trình duyệt** và ngủ tới sau mốc sang ngày — thay vì ghé lại mỗi năm phút để đẻ thêm 288
dòng nhật ký mỗi ngày cho một tài khoản đã xong việc.

Bốn quyết định đáng ghi, mỗi cái vá một cách hỏng khác nhau:

- **Sổ nằm trên JOB, không trên tài khoản.** Nhờ vậy luật「Khai Đàn lại thì kiểm lại từ vòng 1」
  được thoả mà không cần một dòng mã nào: một lần Khai Đàn là một dòng job mới với sổ trắng. Nó
  cũng chính là đường thoát hiểm — ghi nhầm thì Thu Đàn rồi Khai Đàn lại là xoá sạch, không cần
  ai vào database.
- **NGUỒN của lượt dừng mới là thứ được nhớ, không phải kết cục.** `alreadyDone` là một kết cục
  hai nghĩa: Hoang Vực dừng vì hết 5 lượt, còn Vấn Đáp cũng dừng y hệt khi *khôi lỗi chưa biết
  đáp án*. Cái thứ hai là giới hạn của ta chứ không phải của tài khoản, và nhớ nó thành「đã đủ
  lượt」là khoá cứng nhiệm vụ cả ngày đúng vào lúc kho đáp án có thể vừa học thêm được câu ấy.
  Nên engine đánh dấu ngay tại bước `stopIf` — chỗ duy nhất TRANG GAME tự phán — thay vì để nơi
  trên dò chữ trong thông điệp mà đoán.
- **Phạm vi khai rõ, không suy đoán.** `dailyQuota.mjs` liệt kê từng ID. Mê Cung và Luyện Đan
  Đường đứng ngoài dù chúng cũng ra `alreadyDone`: ở đó kết cục ấy có thể chỉ là một trạng thái
  thoáng qua của cái lò, và nhớ nhầm là tắt mất nhiệm vụ đáng giá nhất trong ngày, trong im
  lặng. `npm run smoke` đối chiếu danh sách với hồ sơ thật cả hai chiều, nên một cú đổi ID bên
  hồ sơ là một phép thử đỏ chứ không phải một tính năng tự tắt.
- **Ngày là ngày theo GIỜ VIỆT NAM, và lời khai mang theo ngày của nó.** Server phát ngày lúc
  claim, khôi lỗi trả lại nguyên văn lúc complete. Một vòng bắt đầu 23h50 và kết thúc 00h30 đã
  quan sát trạng thái của hôm qua; nhận nó vào sổ hôm nay là bỏ trắng chín nhiệm vụ suốt một
  ngày. Lời khai quá hạn bị từ chối — thà kiểm thừa một vòng còn hơn nghỉ nhầm một ngày.

Nhánh tắt-máy-sớm chỉ chạy khi **hạng tài khoản đã được chứng minh**: hạng quyết định kế hoạch
(VIP và thường là hai bộ flow loại trừ nhau), nên đoán hạng ở đó là có ngày bỏ trắng cả một
ngày chạy vì một phỏng đoán. Chưa dò được hạng thì cứ mở trình duyệt như thường, và phép lọc
thật nằm sau cổng hub — chỗ hạng đã chắc.

Tương thích hai chiều với khôi lỗi đã cài ngoài kia: bản cũ không gửi lời khai nên sổ đứng yên
và mọi thứ chạy y như trước; bản mới gặp một trạm chưa deploy thì không nhận được sổ nên cũng
chạy y như trước. Không ai phải cài lại cái gì.

18 phép mới trong `npm run smoke` canh nửa engine; `npm run verify:daily-quota` canh nửa còn
lại trên database thật — câu SQL hợp nhất là SQL thô, nên `tsc` không soát hộ được một tên cột
hay một phép ép kiểu nào trong đó.

## 0.67.0 — một cú bấm, mọi trạm cùng một commit

`deploy-all-stations.bat` ở gốc repo: bấm đúp là mọi trạm trong sổ gương nhận cùng một commit.
Trước bản này việc ấy làm bằng tay, hai lượt gần giống nhau, và「gần giống」là chỗ để quên.

**Hai trạm lệch mã là cái bẫy nằm im.** Trạm gương chỉ chuyển hướng nên không ai thấy nó cũ —
cho tới đúng ngày nó lên ngôi và trở thành nơi phát lệnh cho lượt sau. Mã cũ ở đó, ngày ấy, là
mã cũ của cả tông môn.

Chỗ khó không nằm ở việc gọi `vercel` hai lần mà ở **một lỗ hổng dữ liệu**: sổ gương không lưu
gì về Vercel — mỗi trạm chỉ có `id`, `name`, `url` và hai chuỗi kết nối đã mã hoá. Không
`projectId`, không `orgId`, không token. Nên phần thiếu được SUY RA thay vì thêm vào sổ: `url`
của trạm là `https://<project>.vercel.app` theo đúng lệ đặt tên §9, nên nhãn đầu của hostname
chính là tên project; còn tài khoản nào cầm nó thì hỏi Vercel — token nào nhìn thấy, token ấy là
chủ. Thêm hai trường vào sổ nghĩa là thêm một migration, một ô nhập, và hai thứ nữa phải giữ cho
khớp thực tế; cái tên thì đã là một sự thật duy nhất rồi.

Thêm một tài khoản = thêm một biến `VERCEL_TOKEN_<TÊN>` trong `.env.local`. Không sửa mã.

Ba chỗ từ chối thay vì đoán, vì đoán sai ở đây nghĩa là mã của tông môn hạ cánh xuống project của
người khác: URL không phải `*.vercel.app` (custom domain — §11, chưa tới), project trùng tên ở hai
tài khoản, và cùng một token khai ở hai biến (nếu không khử trùng thì MỌI project hiện hai lần và
MỌI trạm bị kết luận là nhập nhằng). `verify:deploy-targets` giữ cả ba, 23 phép.

Bốn quyết định vận hành đáng ghi:

- **Một tệp tar cho mọi trạm** — đóng gói một lần rồi giải nén cho từng trạm, nên「đồng bộ」đúng
  theo cấu trúc chứ không nhờ hai lượt `git archive` tình cờ giống nhau.
- **Hỏng một trạm KHÔNG chặn các trạm còn lại**, nhưng bảng tổng kết gọi tên trạm đang lệch mã và
  mã thoát khác 0. Một gương trạm cấu hình sai không được giữ bản vá lại khỏi trạm đang phục vụ.
- **Cây làm việc bẩn thì cảnh báo, không chặn** — cây này có nhiều phiên dùng chung nên tệp bẩn
  của người khác không được quyền giữ một bản vá lại. Đổi lại phải kêu to: thứ lên trạm là HEAD.
- **Token đi bằng biến môi trường, không phải `--token`** — nó không nằm trong command line để ai
  mở Task Manager cũng đọc được, và không phải đi qua phép nối chuỗi của `shell: true`.

`shell: true` chỉ bật cho đúng lệnh cần nó (`vercel` là tệp `.cmd` trên Windows): Node nối chuỗi
đối số thay vì escape, nên một đường dẫn có khoảng trắng sẽ vỡ làm đôi.

## 0.66.0 — hạn lưu nhật ký đàn lên trang Tông Môn

Van xả `job_events` (0.65.0) chỉ sửa được bằng cách sửa mã và deploy. Nay nó là một núm trong
tab **Bảo Trì** — cùng chỗ với những thứ trưởng môn chạm vào khi hệ thống cần dọn dẹp, và hiện
cho mọi admin chứ không riêng Gia chủ như tab Gương Trạm.

**Núm này KỂ SỐ, không để người ta gõ mù.** Nó hiện nhật ký đang có bao nhiêu dòng và bao nhiêu
dòng đã quá hạn theo mốc đang lưu. Lý do: `job_events` là bảng lớn nhất trong một lượt chuyển
trạm, nên con số gõ ở đây quyết định một lượt bế quan dài bao lâu — gõ vào chỗ trống thì không
ai biết mình vừa quyết định điều gì.

**Nút「Quét ngay」** đứng cạnh vì thiếu nó cái núm trông như hỏng: hạ 30 ngày xuống 7 rồi mà bảng
vẫn y nguyên tới nhịp cron kế — gói Hobby chỉ chạy MỘT LẦN MỘT NGÀY. Nút dùng mốc ĐANG LƯU chứ
không phải con số đang gõ dở, và dòng chữ dưới nút nói đúng như vậy.

Hai điều học được khi làm, đáng ghi hơn cả cái núm:

- **Hằng số biên phải ra khỏi `services/settings.ts`.** Form là `"use client"`, mà settings.ts
  import `db`/drizzle và dựng schema Zod ở cấp module — nhập một hằng số từ đó là gánh cả client
  database sang bundle trình duyệt. `tsc` không hé một lời. Nay biên hạn lưu sống ở
  `validation/retention.ts`, tệp KHÔNG import gì cả, đúng khuôn `validation/tags.ts` đã dựng sẵn
  cho bài học này.
- **Hai nút, MỘT action, phân nhánh bằng `intent`.** Bản đầu cho nút quét một action riêng và
  một `useState` riêng, thế là một khung chữ có hai nguồn và phải đoán cái nào mới hơn — mà phép
  đoán ấy lại dựa vào thứ tự `onSubmit` chạy trước form action, một chi tiết nội bộ của React
  không đáng để một dòng thông báo phụ thuộc vào.

Biên của parser và biên của schema Zod nay cùng đọc một hằng số, và `verify:maintenance` có phép
kiểm giữ đúng điều đó — lệch nhau nghĩa là có giá trị qua được action rồi chết ở `saveAppSettings`,
nơi dùng `parse()` chứ không `safeParse()`.

## 0.65.0 — vá đường thoát hiểm, và van xả cho nhật ký đàn

**Đường lật bằng dòng lệnh không dọn trạm đích — bẫy đặt đúng vào lúc tệ nhất.** Có hai đường
lật bảng điều phối: nút trên trang admin, và `mirror:control set`. Đường thứ hai tồn tại cho
đúng cái ngày trạm chính chết hẳn và không còn trang admin nào để bấm — mà nó chỉ ghi bảng,
không tắt bế quan, không đặt lại `mirrorSwitch`. Trạm được cất nhắc bằng dòng lệnh vì thế lên
ngôi mang nguyên trạng thái bế quan của lượt chuyển trước: không phục vụ ai, giữa lúc trạm
chính vừa chết. Đo được ngay sau diễn tập — trạm gương vẫn mang `maintenance.active = true`
từ 17:10 và sẽ mang mãi tới lượt promote kế.

Nay cả hai đường gọi chung `resetPromotedStation` (`src/lib/mirror/promote.ts`). Bước dọn ấy
**không được phép chặn lượt lật**: nếu đọc sổ hỏng (đúng kịch bản trạm chính chết, vì
`DATABASE_URL` dưới máy trỏ vào chính cái xác ấy) thì kêu to kèm câu SQL chữa tay, rồi vẫn
lật. Một trạm lên ngôi mang bảng bế quan vẫn hơn một tông môn không có trạm nào.

Phép kiểm cho phần này đi QUA schema Zod thật rồi so lại từng giá trị, không chỉ nhìn hình
thù: `appSettingsSchema` bọc mọi nhánh bằng `.catch()`, nên một trường lệch tên KHÔNG ném —
nó âm thầm hoá thành mặc định, và trạm mới lên ngôi với một bản ghi không phải cái ta viết.

**Van xả `job_events`.** §11 của thiết kế ghi trước là sẽ cần; số đo hôm nay nói rõ vì sao:
12.038 dòng cho 9 ngày, mà đỉnh tới **9.674 dòng một ngày**. Giữ mãi thì sau một tháng là
~290 nghìn dòng, và bước chép trong lượt chuyển trạm phình từ 26 giây thành hàng chục phút —
tức mỗi lượt bế quan dài ra theo tuổi của tông môn.

Hạn lưu mặc định **7 ngày**, trùng hạn lưu sảnh đàm đạo có chủ ý: một khái niệm「hạn lưu」duy
nhất cho cả hệ. Xoá theo lô 5.000, trần 50 nghìn dòng mỗi lượt cron (gấp năm lần nhịp sinh cao
nhất đo được); hết trần thì để dành lượt sau, và vì hạn lưu là mốc thời gian tuyệt đối nên
lượt sau dọn tiếp đúng chỗ vừa dừng. Cron trả luôn con số ra ngoài để một lượt curl là biết
nó có dọn được gì không.

Khác hai việc quét cũ, việc này **chỉ chạy trong cron** — xoá hàng loạt không đáng đặt trên
đường đi nóng của một trang. Đổi lại, với nó cron LÀ mạch sống chứ không còn là lưới an toàn:
cron không chạy thì bảng phình vô hạn.

## 0.64.0 — khôi lỗi đi theo trạm, và ba vết diễn tập để lại

Diễn tập chuyển trạm đi-và-về đã chạy trọn (số đo ở `deploy/mirror/README.md` §14). Bản này vá
những gì nó lôi ra.

**Khôi lỗi không đi theo bảng điều phối — lỗ hổng nặng nhất, và nó chưa từng được viết.** §8 của
thiết kế ghi「VM: thêm vòng đọc bảng điều phối」nhưng phần 4 chỉ làm việc đồng bộ, không làm việc
đi theo. Hậu quả đo được: web đã sang trạm gương, người dùng vào được, mà `tong-mon-khoiloi` nằm
im 20 phút — `WEB_URL` là hằng số trong env của nó, gặp 409 thì ném rồi ngủ 5 giây rồi gõ lại
đúng cửa cũ. Ai có khôi lỗi riêng thì vẫn chạy; ai không có thì không được phục vụ.

Bản thiết kế đầu còn SAI ở cách chữa: đọc bảng thì phải xác minh chữ ký, mà khoá ký là
`WORKER_TOKEN` của deployment — khôi lỗi máy nhà cầm linh phù cá nhân không có nó. Nên khôi lỗi
**đi theo 409** thay vì tự đọc bảng: trạm đã nghỉ phát 409 kèm `activeUrl` cho MỌI khôi lỗi, lấy
từ bảng nó vừa xác minh. Một đường, dùng chung cho cả hai vai, không thêm cấu hình nào.

Chỗ dễ vào sai nhất nằm ở chính con số 409: `/api/worker` cũng trả 409 cho「job is no longer
active」. Dấu hiệu để đi theo vì thế KHÔNG phải mã trạng thái mà là có một `activeUrl` https hợp
lệ và khác chỗ đang đứng — đi theo nhầm loại kia là biến một lỗi nghiệp vụ thành một cú đổi trạm.
Chỉ nhận https vì khôi lỗi gửi token theo mọi request, nên địa chỉ nền quyết định token đi về đâu.
Thử lại đúng MỘT lần, không ghi nhớ xuống đĩa (khởi động lại là đọc `WEB_URL` rồi lại đi theo).
`verify:worker-follow`: 23 phép bằng `fetch` giả — không cần mạng, không cần trạm nào phải nghỉ.

**Trạm vừa lên ngôi nay thức dậy ở `phase: idle`.** Bản trước để nó thừa hưởng phase dở dang, nên
trạm được cất nhắc lại không mở nổi lượt chuyển kế (`beginSwitchAction` chỉ nhận `idle`/`failed`)
cho tới khi có người bấm「Huỷ」— trái hẳn tinh thần promote. Lịch sử không mất, nó nằm trong `note`;
dấu vết có thẩm quyền vẫn là bảng điều phối.

**Chặn lượt lật sang chính mình.** Bản ghi `done` trỏ vào chính trạm đang đứng làm nút「Lật」hiện
ra, và mỗi cú bấm đẻ một revision mới chẳng đổi gì — sổ bảng điều phối hôm ấy nhảy 2→3→4→5 vì thế.
Chặn ở server (nơi có thẩm quyền), ẩn ở UI (cho khỏi bấm hụt).

Kèm một bẫy im lặng vừa lộ khi soát: hướng dẫn cài đè engine trên VM dò thay đổi bằng một danh
sách đường dẫn KHÔNG có `src/lib/worker`, nên từ nay ai chỉ sửa tệp ấy sẽ thấy diff trống rồi bỏ
qua bước cài, và VM chạy mã cũ mà không ai biết. Đã thêm vào danh sách.

## 0.63.1 — lượt diễn tập đầu tiên gãy: một luật tên database bị chép làm hai bản

Bấm chuyển trạm thật lần đầu. Chép xong **11.458 dòng** Postgres rồi gục ở bước Mongo:
「MONGODB_URI thiếu tên database ở cuối đường dẫn」. Chuỗi từ nút Connect của Atlas không mang
tên database bao giờ — path rỗng ở **cả hai** trạm — nên bước ấy chưa từng có cơ hội chạy đúng.

Ứng dụng thật vẫn sống suốt thời gian ấy, và đó chính là chỗ đáng học: `services/chat.ts` giải
tên database bằng **ba nấc** (`MONGODB_DB` → path → mặc định `jarvis`), còn `mirror/mongoSync.ts`
tự chép lại luật ấy thành một bản **chỉ có một nấc**. Bản sao không sai lúc viết; nó sai vào
đúng ngày được dùng lần đầu, sau khi đã tiêu 12 phút bế quan. Nay chỉ còn MỘT luật ở
`src/lib/mongo/dbName.ts`, cả hai nơi gọi chung.

Hai lớp gác đều đã xanh ở đúng chỗ sắp gãy — đó mới là phần đáng ghi:

- **`verify:mirror-sync` xanh 12/12 mà đời thật đỏ**, vì fixture nào cũng có path. Phép kiểm
  phải mang hình dạng chuỗi mà **nhà cung cấp thực sự phát ra**, không phải hình dạng tiện cho
  người viết test. Nay có phép kiểm mang đúng chuỗi Atlas ấy (19/19).
- **「Kiểm mạch」báo `Mongo ✔` mà chỉ `ping` cụm** — chưa hề chạm tới tên database. Nay nó in
  tên đã giải và có/chưa có `chat_messages`, nên cái bẫy này lộ ra trước khi bấm chứ không phải
  giữa lúc bế quan.

Chặn thêm một kiểu hỏng **chưa từng nổ nhưng lặng lẽ hơn nhiều**: trỏ đúng cụm mà sai tên
database thì nguồn đọc 0, đích nhận 0, `srcCount === destCount` — đối chiếu xanh mướt và trạm
gương lên ngôi với sảnh đàm đạo trống trơn. `assertSourceDb` dừng ngay khi `chat_messages` đang
nằm ở một database KHÁC trên cùng cụm; vắng ở mọi nơi thì không sao (tông môn chưa ai nhắn).
`MONGODB_DB` cũng vào bảng「env phải giống nhau ở mọi trạm」của thiết kế — nó vốn không nằm ở
đâu cả, nên việc dùng chung một biến cho cả hai bên là may chứ chưa phải chắc.

## 0.63.0 — chuyển trạm là PROMOTE, và hai lỗ hổng của bản trước

Đạo hữu chỉ ra đúng chỗ: hệ phải như promote standby thành master — trạm nào đang cầm bút
cũng chọn được trạm khác làm trạm chính mới, và trạm được chọn thành nơi phát lệnh của lượt
sau. Bản 0.62.0 không làm được, vì hai lỗ hổng chỉ lộ ra khi nghĩ theo mô hình ấy.

**Cụt đường về.** Sổ chỉ liệt kê những trạm KHÁC, mà sổ lại nằm trong app_settings nên nó đi
theo dữ liệu sang trạm mới mỗi lượt chuyển. Chuyển sang B xong, B nhận một cuốn sổ không có
tên A — không còn ai để pick mà quay về. Nay sổ là danh mục MỌI trạm kể cả trạm đang cầm bút,
và có nút「Ghi trạm này vào sổ」tự khai từ env + host của chính request, kèm cảnh báo khi sổ
còn thiếu entry ấy.

**Nguồn có thể sai — đây mới là cái nguy hiểm.** `/admin` được middleware miễn trừ chuyển
hướng (admin phải còn cửa quay lui), nên trang ấy mở được trên một trạm ĐÃ NGHỈ. Mà lượt đồng
bộ lấy nguồn từ `DATABASE_URL` của chính trạm đang chạy — phát lệnh từ trạm nghỉ nghĩa là chép
một database đứng yên từ lần lật trước đè lên trạm đích. Nay chặn ở cả ba cửa (mở lượt, mỗi
nhịp, lúc lật), vì mỗi nhịp là một request riêng và bảng có thể bị lật giữa chừng bởi lượt khác.

Luật ấy tách thành `canSwitch()` thuần để kiểm chứng được: verify:control lên 28 phép, trong
đó có phép「trạm gương sau khi promote chuyển ngược về main」— thứ bản cũ trả về "không có gì
để chuyển".

## 0.62.0 — máy chuyển trạm: chép, đối chiếu, rồi mới lật bảng

Phần 4 của hệ gương trạm. Nút「Chuyển trạm」trên tab Gương Trạm chạy một máy trạng thái sống
trong `app_settings.mirrorSwitch`: đóng cửa phát việc → chờ đàn cạn → chép Postgres theo
trang + Mongo → đối chiếu từng bảng → và CHỈ khi đối chiếu xanh mới hiện nút lật bảng điều
phối. Hỏng ở bước nào thì trạm hiện tại vẫn đang phục vụ, vì bảng chưa hề đổi.

Đổi một quyết định của bản thiết kế: đồng bộ KHÔNG chạy trên VM qua giao thức khôi lỗi nữa
mà chạy ngay trong server action, chia lô. Thứ mà "chạy trên VM" định giải quyết — trần thời
gian của function — giải được rẻ hơn nhiều bằng chia trang, mà lại không phải thêm op vào
giao thức, không phải cài lại VM, và credential không phải đi thêm một chặng mạng nào. Mỗi
nhịp là một request ngắn nên thanh tiến độ là tiến độ thật, và trạng thái nằm trong database
nên đóng tab rồi mở lại vẫn đi tiếp được.

Engine (`src/lib/mirror/`) là bản sản phẩm hoá của quy trình đã chạy tay hôm nay lúc dời
database: chép bằng `json_populate_recordset` để chính Postgres ép kiểu (jsonb, ba enum,
`text[]`), JSON đi dưới dạng CHUỖI để `bigint`/`numeric` không qua tay `Number` của JS, chép
theo thứ tự khoá ngoại, đặt lại sequence, rồi so MD5 nội dung — có bỏ qua hai cột nhịp tim vì
khôi lỗi vẫn đập nhịp trong lúc chép.

`verify:mirror-sync` dựng hai schema tạm trên database thật rồi xoá, nên không chạm một dòng
nào của tông môn: 12 phép kiểm phủ jsonb/mảng có dấu phẩy/enum/khoá ngoại/numeric 18 chữ số/
sequence/nhịp tim — và một phép kiểm "không mù": sửa một giá trị jsonb thì đối chiếu PHẢI đỏ.

## 0.61.1 — `framework: nextjs` trong vercel.json, và trạm gương đầu tiên

Một dòng trong `vercel.json`, và nó là điều kiện sống của mọi trạm gương sau này: project
tạo bằng `vercel project add` KHÔNG tự nhận diện framework — preset về `Other`, output trỏ
`public/`, site trả 404 ở mọi đường trong khi build log xanh và liệt kê đủ mọi route. Mất
một lượt dựng trạm mới lần ra. Trạm chính không dính vì project của nó sinh ra từ lượt deploy
đầu tiên, nơi Vercel tự dò.

Trạm gương `auto-hh3d-1` đã dựng thật trên một tài khoản Vercel khác hẳn: DB riêng (Neon
`jarvis-hh3d`, Atlas `atlas-jarvis-chat`), 10 biến bí mật chung khớp trạm chính, schema khớp
tới từng trigger. Tầng chuyển hướng đo bằng curl trên hai trạm sống — bảng đối chiếu đầy đủ
ở deploy/mirror/README.md §13.

## 0.61.0 — sổ gương trạm trên trang Tông Môn, và món nợ migration được trả

Phần 3 của lộ trình gương trạm: tab「Gương Trạm」(chỉ mọc cho người mang `site.switch` —
Gia chủ) ghi sổ trạm dự phòng: mã trạm (SITE_ID bên kia), URL, hai chuỗi kết nối. Chuỗi
kết nối mã hoá secretBox ngay trong server action — bản rõ không chạm document, không đi
xuống client (MirrorView chỉ mang host trần); ô sửa để trống nghĩa là giữ phong bì cũ.
Lượt lưu tự kiểm mạch: PG đếm sổ migration (nối được nhưng chưa migrate cũng là một câu
trả lời), Mongo ping 8s; kết quả ghi vào sổ cho ai nhìn cũng thấy.

Migration 0021 seed `site.switch` VÀ trả món nợ 10/08: `job.force_start` đã vào code từ
đợt Hàng Đợi nhưng thiếu migration — verify:roles đỏ trên production từ đó (code 7 quyền,
bảng 6). Nay cả hai vào sổ, verify:roles xanh lại.

## 0.60.0 — bảng điều phối gương trạm và tầng chuyển hướng

Hai phần đầu của lộ trình gương trạm (deploy/mirror/README.md §12). Chưa có gì đổi với người
dùng hôm nay: trạm chưa đặt `SITE_ID` hay chưa init bảng thì middleware cho qua toàn bộ —
fail-open là luật nền của cả tầng này, vì một biến env thiếu hay một lượt GET bucket hỏng
không có quyền quỳ cả trạm.

Lõi (`src/lib/control/doc.ts`) thuần và không SDK: schema bảng, chữ ký HMAC-SHA256 khoá
`WORKER_TOKEN` (bucket đọc công khai — quyền ghi OCI là rào thứ nhất, chữ ký là rào thứ hai,
và thứ nó gác chính là token mà VM sẽ gửi tới `activeUrl` của bảng), và phép quyết định
chuyển hướng. Chuỗi ký viết tay từng trường theo thứ tự cố định — `JSON.stringify` cả object
thì thứ tự khoá đi theo thứ tự chèn, hai phía parse lại là chữ ký thành xổ số.

Đường đọc (`read.ts`) cache 30 giây, trần fetch 3 giây, revision đơn điệu — bản cũ quay lại
(cache CDN, PUT đua nhau) không kéo được cả hệ về trạng thái trước. Middleware miễn trừ
`/admin` `/login` `/api/admin` (admin phải vào được trạm cũ mà quay lui), trả 409 kèm địa chỉ
cho `/api/worker` (khôi lỗi không đi theo redirect mù kèm Authorization), 204 cho `/api/cron`
trạm phụ (hai trạm không đua nhau dọn dẹp). `verify:control` bao 19 phép: ký/giả mạo/khoá
sai, từng nhánh quyết định (kể cả `/administrator` không được ăn theo miễn trừ `/admin`),
và đường đọc với fetch tráo — bucket chết, 404, bảng giả, bản cũ.

`mirror:control` là đường tay của bước `flipping`: ghi bảng có chữ ký rồi ĐỌC LẠI qua đúng
con đường middleware dùng, khớp revision mới tin là xong.

## 0.59.1 — đàn đã khai lại rồi vẫn đeo nút Bắt Đầu

Bậc trị sự bấm Bắt Đầu, đàn mới vào hàng chờ — nhưng dòng cũ vẫn nằm đó với nguyên cái nút,
và bấm lần nữa chỉ nhận về「đàn này đang chạy rồi」. Một cái nút chỉ để bị từ chối, đúng thứ mà
chú thích của `canStop` ngay bên cạnh đã dặn là đừng vẽ.

Cái nút chỉ là triệu chứng. Bệnh là **một tài khoản hiện HAI lần**: một dòng đang chạy và một
dòng đã tắt của cùng tài khoản ấy. `restartable` chỉ hỏi hai câu — đàn đã tắt chưa, tài khoản
còn bật không — mà quên câu thứ ba, câu duy nhất đổi sau lượt khai hộ: *tài khoản này giờ đã
có đàn sống chưa*. Đo trên production lúc phát hiện: 2 dòng còn nán lại, cả hai đều đã có đàn
sống, tức cả hai cái nút đều là nút chết.

Sửa ở chỗ sinh ra chúng — câu truy vấn — chứ không ở chỗ vẽ: dòng đã tắt nào có tài khoản
đang mang đàn sống thì không lọt vào ảnh chụp nữa. Vá ở tầng vẽ thì cái nút biến mất nhưng
tài khoản vẫn hiện hai lần, tức chỉ giấu đi một nửa cái sai.

**Một ca thứ hai cùng gốc, chưa ai gặp nhưng tới được:** dừng → khai lại → dừng tiếp trong
vòng 30 phút để lại HAI dòng đã tắt cho cùng một tài khoản, mỗi dòng một nút làm đúng một
việc giống nhau. Nay chỉ giữ lần tắt gần nhất của mỗi tài khoản. Nhánh `account_id is null`
(tài khoản đã bị xoá) phải tách riêng, vì phép so với NULL không bao giờ đúng và sẽ lặng lẽ
vứt mất dòng ấy khỏi bảng.

**Bẫy đã trả giá khi sửa:** chú thích SQL nằm trong template literal của `sql`, nên một dấu
backtick gõ vào giữa câu tiếng Việt sẽ KẾT THÚC chuỗi ngay tại đó. TypeScript báo
`TS1005: ',' expected` ở một cột vô nghĩa giữa câu tiếng Việt và không hề nhắc tới chuỗi —
mất một lượt build mới thấy. Trong khối SQL, đừng quote tên cột bằng backtick.

## 0.59.0 — Hàng Đợi: nút Bắt Đầu, và tab Đang Kẹt

Hai việc bậc trị sự phải làm bằng tay khi một đàn không thông, nay làm được trọn trên một
trang: **gỡ nó xuống, rồi dựng nó dậy**. Trước lượt này chỉ có nửa đầu — dừng xong thì dòng
biến mất khỏi bảng, và người vừa dừng phải đi nhờ chính chủ khai lại.

**Nút Bắt Đầu, chỉ sáng sau khi đã dừng hẳn.** Hàng Đợi giữ lại dòng đã tắt thêm 30 phút để có
chỗ mà bấm; hết 30 phút nó rụng, vì đây là hàng đợi chứ không phải sổ lịch sử. Đàn `stopping`
KHÔNG có nút — lệnh dừng còn trên đường, khai lại lúc ấy chỉ nhận về một lời từ chối. Bấm vào
là lập một đàn MỚI chứ không hồi sinh đàn cũ: một job đã kết thúc là một dòng lịch sử, và số
vòng, mốc giờ, nhật ký của nó phải còn nguyên để sau này còn soi lại vì sao nó kẹt.

Đường khai hộ đi qua **đủ mọi cánh cửa** của Khai Đàn thường — bảo trì, tài khoản còn sống và
đang bật, có ít nhất một nhiệm vụ được tick. Rút gọn một cửa là đẻ ra một lối khai đàn luật
lỏng hơn lối chính, và luật lỏng hơn thì sớm muộn cũng thành luật thật. Riêng ca **chủ nhân
đang TẮT tài khoản** thì từ chối thẳng và nói rõ: đè lên ý muốn của chủ là quyết định của tông
môn, không phải của một cái nút.

**Tab Đang Kẹt** liệt kê đàn mà khôi lỗi *vẫn còn sống* — nhịp tim đều — nhưng tiến độ không
nhích suốt hơn 45 phút. Hai chỗ đáng nói:

*Vì sao phải thêm một cột.* `last_heartbeat` nhảy mỗi 5 giây kể cả khi khôi lỗi đứng chôn chân,
nên nó chứng minh được "máy còn sống" mà KHÔNG chứng minh được "việc còn tiến" — nhìn nhịp tim
thì một đàn kẹt trông y hệt một đàn khoẻ. Cột mới `cycle_progress_at` chỉ nhích khi
`cycle_progress` thật sự đổi, so bằng `is distinct from` ngay trong câu UPDATE nên không có
vòng đọc-rồi-ghi nào để mà đua. Mọi chỗ xoá `cycle_progress` đều phải xoá nó theo, bằng không
một đàn vừa nhận vòng mới sẽ bị réo tên ngay từ giây đầu.

*Vì sao 45 phút.* Ngưỡng phải dài hơn nhiệm vụ dài nhất chạy đúng luật chứ không phải một số
tròn cho đẹp: Mê Cung chờ đủ 5 người rồi đánh có thể ngốn ~35 phút mà tiến độ không nhích nấc
nào — hoàn toàn khoẻ mạnh. Lấy 30 phút là mỗi ván Mê Cung tử tế đều bị réo, và một danh sách
toàn báo động giả thì người ta thôi đọc nó, tức là mất luôn cái tab. Khôi lỗi MẤT nhịp tim
cũng không hiện ở đây — ca ấy đã có `reapStaleJobs` dọn tự động trong 3 phút; thứ tab này săn
là ca ngược lại, nguy hiểm hơn vì không ai dọn hộ.

`job.force_start` là mã quyền RIÊNG chứ không núp dưới `job.force_stop`, dù cùng trao cho Gia
chủ và Thái thượng trưởng lão: hai việc khác nhau thật, và gộp lại thì cái nhãn「Dừng đàn của
người khác」trên bảng phân quyền nói dối về thứ nó mở ra.

## 0.58.10 — deploy được: bỏ `.git` ra khỏi thư mục deploy

Mục 0.58.9 chẩn đúng bệnh nhưng **kê sai thuốc**. Nó bảo đặt email commit thành địa chỉ gắn với
tài khoản GitHub; thực tế đã thử hai địa chỉ — kể cả `60702632+liquid8796@users.noreply.github.com`,
thứ GitHub cấp riêng cho chính chủ repo nên về lý không thể "không khớp" — và Vercel vẫn chặn y
nguyên cả hai lần.

Thứ gỡ được là bỏ hẳn danh tính đi: `vercel --prod` chạy từ một bản xuất **không có `.git`**.
Không có `.git` thì CLI không đính metadata commit, không có gì cho Vercel đối chiếu, nên không
còn gì để chặn. Công thức ba dòng nằm ở [README.md](README.md), mục「Bước 3 — Deploy」.

**Dấu hiệu phân biệt, đắt hơn cả công thức:** deploy chạy thật thì log hiện `Uploading (…KB)`
rồi `Building…`. Lúc bị chặn thì **không có dòng `Uploading` nào cả** — deployment vẫn sinh ra,
vẫn được gắn alias, `vercel ls` hiện `UNKNOWN`, `vercel inspect` hiện `Builds . [0ms]`, và
`--logs` trả về rỗng. Tôi đã đọc nhầm bộ triệu chứng ấy hai lần: lần đầu tưởng tải lên dở dang,
lần sau tưởng sai email. Cả hai lần đều đi sửa thứ không hỏng. Nhìn dòng `Uploading` trước đã.

## 0.58.9 — push `master` KHÔNG deploy, và vì sao `vercel --prod` cũng kẹt

[README.md](README.md) viết rằng import repo vào Vercel là "mỗi lần push lên `master` là tự
deploy". Ở dự án này câu ấy **sai**, và cái giá của nó là một quãng ngồi dò một bản deploy không
bao giờ tới: push xong, đợi, danh sách production vẫn đứng nguyên ở bản hai giờ trước.

Vercel chặn thẳng mọi bản dựng có commit email không khớp một tài khoản GitHub:

```
The deployment was blocked because the commit email <…> could not be matched to a GitHub account.
```

Máy làm việc mang email công ty ở `--global`, nên mọi commit đều đóng dấu địa chỉ ấy.

**Chỗ đắt nhất không phải chuyện git bị chặn — mà là `vercel --prod` cũng chặn theo.** CLI đính
kèm metadata git của commit đang đứng, nên nó dính đúng luật ấy. Triệu chứng thì lại chẳng giống
một cú chặn tí nào: deployment **tạo được**, `vercel ls` hiện `UNKNOWN`, thời lượng `?`, và
`vercel inspect --logs` trả về **không một dòng build nào** — vì bản dựng chưa từng khởi động.
Nhìn từ ngoài y hệt "build hỏng" hoặc "tải lên dở dang", và tôi đã đoán nhầm cả hai hướng ấy
trước khi nhìn đúng chỗ. Dấu hiệu để nhận ra lần sau: **UNKNOWN + nhật ký rỗng = lỗi danh tính,
không phải lỗi mã.**

Thuốc: `git config user.email hanam.tranle.5@gmail.com` cho **riêng** repo này — toàn cục giữ
email công ty vì máy còn repo khác. Cấu hình chỉ áp cho commit về sau, nên commit đã lỡ tạo bằng
email cũ phải `--amend` hoặc chồng một commit mới lên.

## 0.58.8 — chép lại lối vào OCI, và cách cứu khi mất khoá SSH

Ngày 10/08/2026 một phiên làm việc mở ra thì **không vào được gì cả**: `~/.ssh/jarvis_oci_ed25519`
biến mất khỏi máy, `~/.oci/jarvis_api_key.pem` cũng không còn, và profile `[jarvis]` — thứ
[deploy/oracle/README.md](deploy/oracle/README.md) dựng ra đúng để chuyện này không bao giờ chặn
ai — thì không có trong `~/.oci/config`. Chỉ còn một session token chết từ bốn hôm trước. Tài
liệu tả một cái máy không phải cái máy đang có. Lượt này chép lại cho khớp.

**Fingerprint của `[jarvis]` nay là `e9:4b:11:…`.** Khoá `64:74:2f:…` mà tệp cũ ghi vẫn ACTIVE
trên user nhưng phần riêng đã thất lạc — giữ lại phòng khi nó nằm ở máy khác, và ghi rõ là đừng
lấy ra dùng. Mục「Dựng lại profile khi mất」hoá ra chỉ đúng **khi còn cặp khoá**; mất `.pem` thì
khoá riêng không tái tạo được từ khoá công khai, nên phải đi lối trình duyệt một lần rồi tự đúc
khoá mới. Công thức đầy đủ nằm trong tệp ấy, kèm bẫy đặt tên: session phải là `jarvis-session`
chứ trùng tên `jarvis` là mục khoá-API bị đè.

**Khoá API mới cần ~45 giây mới hiệu lực, và lan không đều giữa các endpoint** — object-storage
nhận trước, `instance-agent` sau. Trong khoảng ấy OCI trả 401 `NotAuthenticated`, đọc hệt như
"khoá chưa nằm trên user", và đủ sức lừa người ta đi sửa cấu hình đang đúng. Đúng cái bẫy đã
chép cho khoá S3; hoá ra khoá API cũng thế.

**Lối cứu khi mất khoá SSH, viết ra vì đã phải mò:** Run Command là ngõ cụt — plugin ấy mang
`desired-state: ENABLED` nhưng agent chưa bao giờ báo nó về, nên lệnh nằm `ACCEPTED` vĩnh viễn.
`agent-config` là ý muốn, `instance-agent plugin list` mới là hiện thực. Bastion thì được, vì
agent CÓ liệt kê nó. Mấu chốt đắt nhất: **agent chỉ nạp plugin mới lúc khởi động** — bật rồi
ngồi đợi là đợi mãi (đo 8 phút cho mỗi plugin, bất động), reboot xong thì `RUNNING` sau ~100
giây. Và một cái bẫy nữa suýt nuốt trọn: Bastion tự nạp chính khoá của mình vào `authorized_keys`
trong một khối gắn nhãn session, khối ấy **bị gỡ khi session hết hạn**, nên phép `grep` khoá để
"khỏi thêm trùng" sẽ khớp vào dòng tạm rồi báo "đã có sẵn" mà không thêm gì — ba tiếng sau khoá
cửa lại như cũ. So theo **chú thích**, đừng so theo phần khoá.

**Kích cỡ VM: 4 OCPU / 24GB**, không phải 2/12 như bảng cũ. `shape-config` của OCI và
`nproc`/`free` trên máy nói cùng một điều. Con số này là căn cứ của trần hub ở 0.58.7, nên chép
sai chỗ này là tính sai chỗ kia.

## 0.58.7 — nới trần theo VM 4 vCPU/24GB: hub 3→5, 8 đàn, 4 tab

VM đã lên **4 vCPU / 24 GB** (kịch trần Always Free A1), nên bộ số cũ — vốn đặt cho 2 vCPU —
đã quá dè dặt. Nới:

| | Cũ | Mới | Ở đâu |
|---|---|---|---|
| `MAX_HUB` | 3 | **5** | `questGate.mjs` |
| `MAX_DEDICATED` | 2 | **giữ 2** | `questGate.mjs` |
| `WORKER_MAX_JOBS` | 5 | **8** (kịch trần mã) | drop-in systemd |
| `WORKER_QUEST_TABS` | (mặc định 3) | **4** | drop-in systemd |
| `MemoryMax` | 10G | **18G** | drop-in systemd |

Tổng nhiệm vụ chạy cùng lúc: 2 + 5 = **7**.

**`MAX_DEDICATED` giữ nguyên 2, và đó là con số duy nhất cố ý không đụng.** Sự cố 07/08 là HAI
nhiệm vụ nặng trên HAI vCPU — tỉ lệ hỏng là 1 vCPU mỗi nhiệm vụ nặng. Giữ 2 trên 4 vCPU cho mỗi
cái 2 vCPU, gấp đôi ngưỡng đã gãy; nâng lên 3 là tụt về 1,33 và bò lại đúng vạch ấy. RAM dư thì
nới được, CPU mới là thứ đã từng làm hỏng dữ liệu. Hub thì ngược lại — thao tác ngắn, gần như
không ngốn CPU — nên nới thoải mái.

`MemoryMax` 18G chừa ~6 GB cho OS. **Không có swap**, nên chạm trần là bị giết ngay, không có
bước đệm — đó là lý do không lấy sát hơn.

## 0.58.6 — huy hiệu ở tab Môn Đồ xuống dòng khi nhiều quá

Một người mang bốn huy hiệu (vai + tag) làm cả hàng kéo dài thành MỘT dòng, đẩy ba cột Trạng
thái / Nhập môn / Thao tác tràn khỏi khung.

**Chỗ dễ sửa sai:** thêm mỗi `flex-wrap` là vô tác dụng. Bảng này auto-layout
(`w-full min-w-[46rem]`) nằm trong `overflow-x-auto`, nên cột danh xưng cứ nới ra ôm trọn hàng
huy hiệu rồi để cả bảng trượt ngang — `flex-wrap` không có cớ gì để gãy dòng. Thứ thật sự làm
nó xuống dòng là cái TRẦN bề rộng đặt lên ô: `w-[38%]`.

Dùng phần trăm chứ không phải một con số rem: nó co theo bảng, và 38% của 46rem ≈ 17,5rem vẫn
rộng hơn huy hiệu dài nhất (「Thái thượng trưởng lão」≈ 11rem) nên auto-layout không có lý do ép
ngược lại. Kèm `items-start` thay `items-center` (đã gãy hai dòng thì căn giữa làm danh xưng
trôi lửng lơ giữa khối huy hiệu) và `break-words` cho danh xưng dài không có chỗ ngắt.

Đã chụp ở 1200px: huy hiệu gãy ba dòng, ba cột bên phải về đúng chỗ.

**Thấy trong lúc kiểm, KHÔNG sửa:**「Thái thượng trưởng lão」hiện HAI lần trên cùng một hàng —
một là huy hiệu VAI, một là huy hiệu TAG trùng tên. Lỗi có sẵn, không do lượt này; sửa nó là
một quyết định thiết kế (giấu tag trùng nhãn vai?) nên để tông chủ chốt.

## 0.58.5 — mang hai danh xưng thì đeo cả hai bài vị

Đạo hữu mang tag「Thánh nữ」và「Thái thượng trưởng lão」— CẢ HAI đều có khung trong tàng khố —
nhưng chỉ「Thánh Nữ」hiện ra bài vị, còn cái kia nằm cạnh như một viên chữ trơn.

Không phải lỗi ngẫu nhiên: `frameForTags` duyệt tag theo thứ tự mảng và lấy CÁI ĐẦU TIÊN có
khung, đúng luật cũ「mỗi người một bài vị」. Luật ấy hợp lý cho tới khi gặp người mang hai danh
xưng đều xứng có bài vị. Tông chủ chốt: có khung thì vẽ khung, đủ cả.

`framesForTags` thay `frameForTags` (không giữ lại bản cũ — nó thành hàm chết). Trả MỌI khung
khớp, theo đúng thứ tự tag đã sắp, dedup theo nhãn đã chuẩn hoá — hai tag「Thánh nữ」/「Thánh Nữ」
trỏ cùng một khung thì vẽ một lần, vẽ hai lần trông như lỗi chứ không như vinh danh. Không tag
nào có khung thì vẫn rơi về bài vị mặc định như cũ.

Hai chỗ đi kèm, thiếu là hỏng: viên chữ nay lọc theo TẬP khung đã chọn chứ không chỉ một cái
(không thì tag thứ hai vừa thành bài vị lại hiện thêm một viên chữ trùng tên ngay cạnh), và
vương miện ✦ của tông chủ chỉ hiện khi KHÔNG có bài vị nào.

Kiểm chứng: `verify:tag-frames` xanh với các ca mới (hai khung hiện đủ, thứ tự theo tag, tag
trùng gộp một, đã có bài vị thật thì không kèm mặc định). Cộng một lượt dựng sảnh thật dưới máy
với đúng bộ tag ấy — đo trong trang: 2 bài vị, 0 viên chữ, 0 vương miện.

**Còn một chỗ chưa đẹp:** hai bài vị (~209px mỗi cái) cộng danh xưng vượt `max-width` 560px của
cột bong bóng, nên bài vị thứ hai XUỐNG DÒNG — kể cả trên màn rộng, vì trần ấy là con số cứng.
Chưa sửa: nới nó là đụng vào bố cục chung của mọi tin, cần tông chủ chốt.

## 0.58.4 — cổng nhiệm vụ tách thành hai làn: 2 trang riêng + 3 hub

Luật cũ cho ĐÚNG một nhiệm vụ trang riêng cộng ĐÚNG một hub đồng hành — tổng ≤ 2 cho cả khôi
lỗi, kể cả của đạo hữu khác. Nó ra đời từ sự cố 07/08 (Mê Cung và Hoang Vực giành nhau hai
nhân CPU, một đòn đánh trúng bị báo thành thất bại) và đã làm đúng việc của nó, nhưng cái giá
là: hễ một người đánh Mê Cung là cả năm ghế tụt xuống 2, kể cả những đàn chỉ còn vài thao tác
hub vụn vặt. Tông chủ nới lên **hai làn riêng, mỗi làn một trần, không tranh ngân sách nhau**:

- Làn TRANG RIÊNG (`pagePath` khác `/nhiem-vu-hang-ngay`): tối đa **2**.
- Làn HUB: tối đa **3**.
- Cùng lắm 5 nhiệm vụ một lúc. Vẫn không phân biệt tài khoản — bộ đếm là của cả tiến trình.

**Tách làn kéo theo một thay đổi không hiển nhiên: luật「hub phải nhường khi có trang riêng
đứng đợi」bị GỠ BỎ.** Nó tồn tại vì hồi ấy hai loại tiêu chung một ngân sách, nên dòng hub bất
tận từ các đàn khác sẽ bỏ đói trang riêng vĩnh viễn. Nay trang riêng có hai chỗ của riêng nó,
hub nhường cũng chẳng mở thêm được chỗ nào cho nó — giữ luật ấy chỉ tổ bắt hub đứng im vô ích.
FIFO trong LÀN thì giữ nguyên: một trang riêng không vượt mặt trang riêng đã xếp trước.

Phép thử đóng đinh đủ bốn góc mới: hai trang riêng ĐƯỢC chạy cùng nhau (điều luật cũ cấm tuyệt
đối), con thứ ba phải xếp hàng, ba hub vào đủ dù hai trang riêng đang chạy, hub thứ tư hết chỗ,
và hub buông thì hub sau vào chứ KHÔNG mở chỗ cho trang riêng. Cộng một lượt chạy thật một vòng
song song với observer soi mọi ảnh chụp cổng: không ảnh nào vượt trần. 234 thuận, 0 nghịch.

## 0.58.3 — bình chú cấu hình khôi lỗi khớp lại với thực tế

Bình chú trong drop-in systemd của VM tính ngân sách bộ nhớ theo「5 ghế × ~1,8GB (Chromium +
~10 tab quest song song)」≈ 9GB. Con số **10 tab là sai**: `WORKER_QUEST_TABS` không được đặt ở
đâu nên mã lấy `DEFAULT_QUEST_TABS = 3`. Lệch về phía an toàn (dùng ít hơn dự trù), nhưng ai
đọc nó để chỉnh `WORKER_MAX_JOBS` về sau sẽ tính nhầm.

Thay ước lượng bằng số ĐO trên chính máy ấy: `MemoryPeak` ~1,92GB, `MemoryCurrent` ~0,63GB cho
TOÀN service sau ~2h chạy thật — kèm cảnh báo rằng đó là đỉnh của khoảng thời gian ấy, KHÔNG
phải đỉnh lúc cả 5 ghế cùng đầy, nên đừng nhân 1,92 cho 5.

**Phát hiện lớn hơn cái bình chú:** hai con số thật của production KHÔNG có trong repo.
`setup.sh` ghi `MemoryMax=4G` và không đặt `WORKER_MAX_JOBS` (mặc định 2), trong khi VM chạy
10G và 5 đàn — chênh lệch sống được vì `setup.sh` cố ý chỉ viết lại unit chính, không đụng
drop-in. Ai soi `.env` hay `setup.sh` đều sẽ kết luận sai. Nay `setup.sh` có một dòng chỉ
thẳng sang drop-in, và bảng vận hành trong `deploy/oracle/README.md` có hẳn một hàng cho nó
cùng đoạn giải thích hai tầng song song (5 đàn × 3 tab = tối đa 15 tab đồng thời).

Không đổi hành vi: sau khi ghi lại drop-in đã `daemon-reload` và xác nhận `MemoryMax` vẫn
10737418240 byte, `WORKER_MAX_JOBS` vẫn 5, service vẫn `active`. Bản cũ giữ ở
`/root/override.conf.bak` trên VM.

## 0.58.2 — khôi lỗi tông môn đổi tên thành `tong-mon-khoiloi`

Trang Hàng Đợi vẽ THẲNG `worker_id` của đàn đã có khôi lỗi nhận (chỉ đàn chưa ai nhận mới ra
nhãn đẹp「khôi lỗi tông môn」), nên cái tên `tong-mon-linhsu` hiện trên màn hình là DỮ LIỆU,
không phải một chuỗi trong mã nguồn. Đổi nó là đổi ba nơi, và thứ tự bắt buộc:

1. `WORKER_ID` trong `/opt/auto-hh3d/linh-su/.env` trên VM, rồi restart. Phải TRƯỚC — đổi
   database trước thì nhịp tim kế tiếp lập tức dựng lại dòng cũ (`workers` là upsert theo id).
2. Migration 0019: bảng `workers` và 51 dòng `automation_jobs.worker_id`.
3. Bảng env trong `deploy/oracle/README.md`.

**Cái giá của thứ tự ấy, và là lý do 0019 không phải một câu `UPDATE workers SET id`:** khôi
lỗi khởi động lại và tự đăng ký tên mới chỉ trong vài giây, nên tới lúc migration chạy thì
`tong-mon-khoiloi` ĐÃ tồn tại — đổi tên dòng cũ sang nó là đụng khoá chính. Đã ngã thật ở lần
chạy đầu. Bản sau: đổi tên nếu chỗ mới còn trống, còn nếu đã có người thì kéo `first_seen` sớm
hơn về dòng mới rồi mới xoá dòng cũ — nhờ vậy tông môn không mất ngày 04/08, ngày khôi lỗi lên
ca lần đầu.

Không đụng khôi lỗi máy nhà (`desktop-…`, `lt-…`) và đàn chưa ai nhận. Người dùng OS `linhsu`
trên VM giữ nguyên — đó là tài khoản hệ thống, không phải cái tên hiện trên màn hình.

## 0.58.1 — vai PHÀM NHÂN cho người chờ duyệt, và mọi môn đồ thành Đệ tử

Thang vai còn NĂM, `pham-nhan` đứng cuối vì nó là bậc thấp nhất — chưa nhập môn:

    gia-chu › thai-thuong-truong-lao › chuong-mon › de-tu › pham-nhan

**Vòng đời một người mới:** gõ cửa → `pending` + danh xưng「Phàm nhân」→ được duyệt → `active`
+ danh xưng「Đệ tử」. Phàm nhân là vai DUY NHẤT do TRẠNG THÁI quyết định chứ không do ai ban.

Backfill: tám đạo hữu chưa mang vai nào nay là Đệ tử. Gia chủ không bị đụng tới —
`[gia-chu, thai-thuong-truong-lao]` giữ nguyên. Lúc migration chạy không có ai đang chờ duyệt
nên nhánh Phàm nhân là phép rỗng; nó có mặt cho những lần sau.

**Ô nguy hiểm nhất là `ROLE_SHIELDS_BEARER["pham-nhan"] = false`.** Ghi `true` ở đó là khoá
cửa hàng chờ lại từ bên trong: mỗi người mới đăng ký lập tức thành kẻ mà Chưởng môn và Thái
thượng trưởng lão đều KHÔNG duyệt nổi, chỉ Gia chủ làm được — đúng cái bẫy `de-tu` đã vấp một
lần. Có một dòng khẳng định riêng canh nó (`bậc trị sự PHẢI quản được phàm nhân`).

**Luật thăng vai sống trong `setStatus`, không trong nút bấm**, vì nó là tính chất của cú
chuyển trạng thái chứ không của một cái nút — ngày có đường duyệt thứ hai thì nó đã đúng sẵn.
Ba điều cố ý ở đó:

- **Chỉ chiều đi lên.** Đẩy ngược về `pending`/`disabled` KHÔNG thu lại danh xưng: thu vai là
  việc của Gia chủ, tự hạ vai khi đình quyền tạm thời là hành vi bất ngờ không ai yêu cầu.
- **Ban `de-tu` vô điều kiện** (trừ Gia chủ), không chỉ khi đang mang `pham-nhan` — nhờ vậy nó
  vừa là phép thăng vai vừa là phép TỰ CHỮA cho hàng cũ chưa có danh xưng.
- **Một câu lệnh.** `neon-http` không có transaction tương tác, nên "trạng thái và danh xưng
  cùng sống hoặc cùng chết" chỉ có một hình dạng.

Chỗ suýt sai trong `register`: KHÔNG trả thẳng `RETURNING` của câu chèn. Cột `roles` là một
truy vấn con, mà CTE cấp vai ghi trong CÙNG ảnh chụp — `RETURNING` sẽ trả mảng vai RỖNG, sai
lặng lẽ. Nên: ghi nguyên tử trước, đọc lại sau.

Phép thử: `verify:permissions` quét trọn 169 ô actor×target; `verify:roles` thêm một lượt đi
đường THẬT — dựng người chờ duyệt, kiểm họ mang đúng `["pham-nhan"]`, gọi `setStatus(active)`,
kiểm đã thành `["de-tu"]`, rồi duyệt lần hai để chắc nó là phép rỗng. Một khẳng định cũ phải
sửa vì nó đóng đinh hành vi cũ ("người mới phải ra mảng vai RỖNG") — nay nó đọc `status` để
đúng ở cả hai nhánh của công tắc xét duyệt.

## 0.58.0 — Hàng Đợi có nút Dừng cho đàn kẹt mãi không thông

- **Gia chủ và Thái thượng trưởng lão dừng được MỘT đàn bất kỳ** ngay trên trang Hàng Đợi —
  dành cho lúc một đàn cứ kẹt vòng này qua vòng khác mà không ai gỡ được.
- **Đây là lần đầu ba vai bậc trị sự thôi ngang nhau.** Chưởng môn KHÔNG có quyền này, cố ý:
  dừng đàn là đụng vào việc đang chạy của người khác, và tông môn muốn ít tay chạm vào đó.
  Câu「ba vai ngang nhau」ở đầu `permissions.ts` vẫn đúng ở chỗ nó nói — quản người — và giờ
  có đúng một chỗ chúng khác nhau.
- **Là lời THỈNH CẦU, không phải lệnh giết**, y hệt nút Thu Đàn của chính chủ: đàn đang xếp
  hàng chết ngay, đàn đang chạy chuyển sang「đang thu」rồi khôi lỗi tự dừng ở điểm an toàn kế
  tiếp. Cân nhắc rồi mới chọn thế — ép thẳng sang `stopped` sẽ để khôi lỗi chạy nốt vòng rồi
  báo cáo vào một đàn đã terminal, mà `reapStaleJobs` vốn đã dọn hộ ca khôi lỗi CHẾT trong 3
  phút. Ca còn lại — khôi lỗi SỐNG mà vòng nào cũng hỏng rồi tự xếp lại — chính là ca cần nút
  này, và「đang thu」cắt đúng vòng lặp ấy.
- **Nhật ký của đàn gọi đích danh người ra lệnh**, mức `warning`. Chủ đàn mở Auto lên phải
  hiểu ngay vì sao đàn mình dừng, chứ không phải ngồi đoán.
- **Bấm lại một đàn đang dừng thì bị từ chối và KHÔNG ghi thêm nhật ký** — một dòng nữa sẽ nói
  dối là vừa có lệnh mới. Phân biệt được ca ấy nhờ tự-join đọc trạng thái CŨ trong cùng câu
  lệnh, vì `returning` chỉ trả về hàng mới.
- Lệnh này đánh thức realtime (`notifyDashboard`), thứ mà nút Thu Đàn của chính chủ không làm —
  người ra lệnh đang đứng nhìn đúng cái bảng ấy, không có lý do bắt họ đợi nhịp soát 30 giây.
- `npm run verify:force-stop` đóng đinh bảy điều trên database thật, trong đó có điều dễ chép
  nhầm nhất: dừng một đàn KHÔNG được kéo theo đàn khác của cùng chủ (`requestStop` thì dừng
  tất cả — hai hàm ở sát nhau và chỉ khác đúng chỗ ấy).

## 0.57.7 — xoá vai `admin`, gộp vào `chuong-mon`

Thang vai còn BỐN: `gia-chu`, `thai-thuong-truong-lao`, `chuong-mon`, `de-tu`. Danh xưng
「Trưởng môn」biến mất khỏi hệ thống.

**Gộp được mà không mất gì của ai**, vì `admin` và `chuong-mon` xưa nay nắm ĐÚNG một bộ quyền
(`TRI_SU_PERMISSIONS`) — chúng chỉ khác nhau ở cái tên. Đây là bỏ một danh xưng thừa, không
phải hạ quyền. Lúc migration chạy, `user_roles` không có dòng nào mang `admin` (đã đếm trước
và sau), nên không môn đồ nào bị đụng tới.

Migration `0016` vẫn viết đủ bước chuyển người sang `chuong-mon` trước khi xoá, dù bước ấy là
phép rỗng: nó phải đúng cả khi có người kịp nhận vai giữa lúc viết và lúc chạy trên production.
`role_permissions` của `admin` tự rụng theo `ON DELETE CASCADE`.

**Chỗ suýt sót:** `de-tu` phải tụt `sort_order` từ 4 xuống 3. Không phải thẩm mỹ —
`verify:roles` khẳng định `sort_order` bằng ĐÚNG chỉ số của vai trong `ASSIGNABLE_ROLES`, mà
`admin` vừa rời vị trí 3. Quên là thang vai dưới database thủng một nấc.

**Bốn nghĩa của chữ "admin" trong repo, và chỉ MỘT bị xoá:**

| Chỗ | Nghĩa | Đã đụng? |
|---|---|---|
| `ASSIGNABLE_ROLES`, bảng `roles` | mã VAI | **xoá** |
| `role: "user" \| "admin"` trong JWT phiên | claim của token | giữ nguyên |
| `/admin`, `/api/admin/*`, `admin.panel` | đường dẫn & mã QUYỀN | giữ nguyên |
| `ADMIN_USERNAME`, đạo hiệu `admin` khi gieo mầm | TÊN ĐĂNG NHẬP | giữ nguyên |

Trình biên dịch làm phần lớn việc rà: `ROLE_LABEL`, `ROLE_PERMISSIONS`, `ROLE_SHIELDS_BEARER`
và `ROLE_BADGE_CLASS` đều là `Record<Role, …>`, nên bỏ `admin` khỏi `ASSIGNABLE_ROLES` là `tsc`
tự chỉ ra từng chỗ còn khai thừa.

Kèm theo: mấy câu báo lỗi xưng hô「Trưởng môn không đụng được người mang vai」đổi sang gọi theo
BẬC (「Bậc trị sự…」) — giữ nguyên là gọi sai tên một Chưởng môn. Và bộ `verify:permissions`
được dọn: hai fixture `admin`/`admin2` nay trùng hệt `master`/`master2` nên bỏ hẳn, còn dòng
kiểm「ngang vai không ai đụng được ai」đổi sang cặp KHÁC vai (Thái thượng × Chưởng môn) — để
nguyên thì nó so một fixture với chính nó.

## 0.57.6 — bỏ hai đoạn chữ dẫn giải trong Ngọc Giản

- **Bỏ đoạn mở đầu của khối chọn hạng tài khoản** ("Một bộ cấu hình chung cho cả đội…") và
  **đoạn mô tả khối Nhiệm vụ tài khoản thường** ("Tám nhiệm vụ chạy trên trang riêng…"). Hai
  cái tab đã tự nói ra chúng làm gì, và bảng nhiệm vụ ngay dưới cũng vậy.
- Giữ lại đúng dòng còn mang THÔNG TIN chứ không phải lời dẫn: `Đội hình hiện tại: 1 VIP.`
  Nó giờ đứng một mình, nên điều kiện `accounts.length > 0` bọc CẢ thẻ `<p>` thay vì chỉ phần
  chữ bên trong — không thì lúc chưa có tài khoản nào, đoạn rỗng ấy vẫn chiếm nguyên `mb-4`,
  tức một khoảng trống 1rem không ai hiểu từ đâu ra.

## 0.57.5 — bỏ trống ô tên thì tài khoản tự mang tên nhân vật trong cookie

Ô「Tên gợi nhớ」để trống trước đây cho ra một cái nhãn vô hồn:「Tài khoản 2」. Nay nó lấy đúng
tên nhân vật đọc được trong cookie vừa dán — cùng phép và cùng thứ tự ưu tiên với bản PC
(`GameAccount.ResolveLabel`): **tên tự đặt → tên đọc từ cookie → tên đánh số**. Nấc cuối vẫn
do `accounts.ts` cấp, vì đó là nơi duy nhất biết số thứ tự.

Cookie đăng nhập WordPress mang giá trị `user|expiry|token|hmac` đã URL-encode, nên tên là
đoạn trước dấu `|` đầu tiên. Hàm `detectWordPressUser` đặt trong `quest-engine/cookies.mjs`
chứ không trong server action — đó là kiến thức về ĐỊNH DẠNG COOKIE, đúng thứ module lá ấy
giữ, và cũng là nơi duy nhất `npm run smoke` với tới được (server action kéo theo `next/cache`
và cả tầng database, không đơn vị hoá được).

**Hai chỗ cố ý KHÁC bản PC, cả hai đều là ca xấu nhất:**

- `decodeURIComponent` **ném** khi gặp phần trăm hỏng (`%zz`, hay một `%` lạc lõng), khác
  `WebUtility.UrlDecode` bên C# vốn im lặng để nguyên. Một chuỗi dán thiếu đuôi là đủ dựng ra
  cảnh ấy, mà một cái tên gợi nhớ thì không đáng để làm hỏng cả lượt lưu tài khoản — nên bắt
  lại và dùng giá trị thô.
- Bản PC lấy `pipe > 0 ? decoded[..pipe] : decoded`, tức giá trị bắt đầu bằng `|` cho ra
  NGUYÊN chuỗi làm tên. Ở đây đoạn đầu rỗng nghĩa là không đọc được tên → rơi về tên đánh số,
  thay vì khắc một chuỗi rác lên nhãn phải nhìn mỗi ngày.

Thêm 11 phép thử trong `npm run smoke` cho đúng những ca ấy (235 thuận, 0 nghịch), và một lượt
kiểm đầu-cuối đi đúng đường người dùng đi: để trống ô tên, dán cookie, bấm Lưu — nhãn ra đúng
tên trong cookie, rồi xoá lại tài khoản thử bằng chính nút Xoá của giao diện.

Nhân tiện hai chỗ nhỏ: lời nhắn sau khi lưu giờ khoe luôn tên đọc được (「có phiên đăng nhập
của『…』」) để biết ngay mình vừa dán cookie của ai; và phép nhận diện cookie đăng nhập trong
lời nhắn được siết lại cho khớp với phép đoán tên — trước nó so tiền tố lỏng hơn, thiếu gạch
dưới cuối và phân biệt hoa thường, nên có thể khoe「có phiên đăng nhập」trong khi phép đoán tên
lại bảo không thấy gì.

Dọn một dòng chết: `@ts-ignore` trên lượt import `cookies.mjs`. Đã đo — gỡ ra thì `tsc --noEmit`
vẫn sạch (`allowJs` lo được). Và import nay trải nhiều dòng nên lỗi module, nếu còn, sẽ rơi ở
dòng cuối, ngoài tầm che của nó: còn cần thật thì tsc đã đỏ.

## 0.57.4 — dời tàng thư sang kho Postgres mới, và vá một phép thử đã đỏ từ 0.57.0

- **Toàn bộ dữ liệu đã chuyển sang database Postgres mới** (`jarvis-auto-hh3d`, Neon
  `us-east-1`), rời kho cũ ở `ap-southeast-1`. 11 bảng, 1.941 dòng. Không đổi một dòng code
  nào — đây là việc của biến môi trường và dữ liệu.
  - Chép bằng `json_agg` bên cũ → `json_populate_recordset` bên mới, tức để CHÍNH Postgres
    dựng lại từng giá trị về đúng kiểu cột. Một vòng qua JavaScript là một vòng có cơ hội biến
    `text[]` thành chuỗi, timestamptz thành ISO lệch múi, hay bóp jsonb thành `[object Object]`.
    (`pg_dump` không dùng được: máy làm việc không có bộ công cụ client của Postgres.)
  - Schema bên mới dựng bằng CHÍNH bộ migration của repo, không chép DDL tay — nhờ đó bảng
    `drizzle.__drizzle_migrations` bên mới khớp đúng repo.
  - Đối chiếu bằng **md5 nội dung từng bảng**, không chỉ đếm dòng: đếm dòng không bắt được một
    cột bị nuốt hay một mốc thời gian lệch múi. Cả 11 bảng khớp từng byte.
  - `job_events_id_seq` được `setval` về max id (25889). Chép id tường minh KHÔNG đẩy sequence,
    nên bỏ bước này là dòng nhật ký kế tiếp đâm vào một id đã tồn tại.
  - **Bảng `workers` được so bằng phép loại trừ cột `last_seen`** — khôi lỗi ghi lại nhịp tim
    5 giây một lần kể cả trong lúc bế quan (cửa claim đóng, nhưng nó vẫn gõ cửa và vẫn được
    điểm danh). Đo được: hai bên lệch đúng 32 giây, mọi cột khác trùng khít.
  - Chép lượt cuối trong lúc **đóng cửa tông môn**, để không có lượt ghi nào rơi vào kho cũ
    giữa chừng. Cửa mở lại ngay sau khi production đã đọc kho mới.
- **`PGHOST_UNPOOLED` bị gỡ khỏi Vercel**, và đó là cái bẫy suýt bị bỏ sót: realtime (LISTEN)
  không dùng thẳng `DATABASE_URL` mà SUY ra host trực tiếp từ nó — ưu tiên `PGHOST_UNPOOLED`
  nếu có. Biến ấy còn trỏ vào host kho CŨ, nên đổi mỗi `DATABASE_URL` là bảng Auto mất realtime
  mà trang vẫn xanh. Gỡ đi thì phép suy `-pooler.` → `.` tự cho đúng host mới, và
  `DATABASE_URL` trở lại làm nguồn DUY NHẤT như thiết kế đã định.
- **Bảng mồ côi `password_resets` KHÔNG được mang theo** (0 dòng, không nằm trong schema.ts,
  không migration nào tạo, không code nào đọc). Kho cũ đã áp 17 migration trong khi repo chỉ có
  16 — đúng một migration đã bị gỡ khỏi repo, và bảng ấy là dấu vết còn lại của nó.
- Vá `verify:maintenance`: nó đã ĐỎ từ bản 0.57.0 mà không ai chạy. Vòng lặp cũ quét trọn
  `ASSIGNABLE_ROLES` và đòi **vai nào cũng** đi qua được lúc bế quan — đúng khi mọi vai đều là
  vai trị sự, sai ngay khi có `de-tu`. Đệ tử phải gặp bảng chắn như mọi môn đồ; bảng viết tay
  `ROLE_PASSES_MAINTENANCE` giờ bắt mỗi vai thêm về sau khai mình thuộc phía nào.

## 0.57.3 — chỉ đích danh một cách lấy cookie, thay cho lời tả định dạng

Ô「Chuỗi cookie đăng nhập」trước đây mời người dùng bằng một câu tả ĐẦU RA:「'a=1; b=2' từ
DevTools hoặc bản xuất JSON」. Câu ấy đúng nhưng vô dụng với đa số — nó nói cái chuỗi trông
như thế nào, không nói làm sao có được nó. Ai không quen DevTools đọc xong vẫn đứng im.

Nay ô nhập chỉ còn「Dán chuỗi cookie đăng nhập vào đây」, và ngay dưới là một đường đi cụ thể:
cài tiện ích Chrome **J2TEAM Cookies**, mở trang game đang đăng nhập, bấm tiện ích → **Export**,
dán nguyên chuỗi vừa chép. Câu báo lỗi「chuỗi cookie không đọc được」cũng đổi theo đúng một
đường ấy — trước nó chỉ sang DevTools và Cookie-Editor, tức đá nhau với dòng hướng dẫn nằm
ngay dưới ô dán.

**`parseCookieString` KHÔNG đổi.** Nó vẫn dễ tính như cũ và vẫn nhận cả bốn định dạng (chuỗi
`a=1; b=2`, `{url, cookies:[…]}`, mảng JSON trần, object phẳng) — nói hẹp lại ở phần chữ không
đóng đường nào cả, chỉ là chỉ cho người ta con đường ngắn nhất. Đã kiểm bằng một bản export
đúng hình dạng J2TEAM Cookies: đọc ra 2 cookie của site game, và cookie `.facebook.com` lẫn
trong bản "export tất cả" bị lọc bỏ đúng như thiết kế.

Còn sót một chỗ CHƯA đổi, cố ý: câu báo lỗi trong `runCycle.mjs` (khi cookie đã lưu hết hạn
giữa lượt chạy) vẫn nói「dạng 'a=1; b=2' từ DevTools hoặc bản xuất JSON」. Nó nằm trong
quest-engine, mà sửa quest-engine thì phải cài đè khôi lỗi trên VM — một cái giá không tương
xứng cho một câu chữ, nên để dành ghép vào lượt nào có sửa engine thật.

## 0.57.2 — quét dọn Chromium mồ côi, bằng sổ chứ không bằng cách quét tiến trình

- **`npm run shot:clean`** dọn những Chromium mà một lần treo hay một cú Ctrl-C để lại. Lượt
  chụp bình thường cũng tự dọn ở đầu mỗi lần chạy, nên thường không ai phải gõ tay.
- **Không quét tiến trình — giữ MỘT CUỐN SỔ.** Hai lý do, và cả hai đều là lý do chắc:
  - Quét theo TÊN là giết luôn Chrome thật của chủ máy: Chromium của Playwright cũng tên
    `chrome.exe`.
  - Quét theo ĐƯỜNG DẪN thì an toàn hơn, nhưng đo được trong môi trường này: `tasklist` và
    `Get-CimInstance Win32_Process` **đều trả về rỗng ngay cả khi Chromium đang chạy**. Một
    phép dọn dựa vào thứ có lúc không nhìn thấy gì là một phép dọn không kiểm chứng được.
- **Bằng chứng trước, lệnh giết sau.** Sổ nhớ PID kèm `wsEndpoint`; lúc dọn thì BẮT TAY qua
  chính endpoint ấy, và chỉ thứ trả lời được giao thức Playwright mới bị đụng tới. PID bị hệ
  điều hành cấp lại cho tiến trình khác cũng không sao — tiến trình lạ không bắt tay được.
- **Hàng rào tuổi**: mặc định chỉ dọn bản ghi cũ hơn 10 phút, nên một lượt chụp của phiên khác
  đang chạy song song không bao giờ bị đụng. Một lượt có trần 90 giây × 2, nên mười phút là xa
  hơn mọi lượt hợp lệ.
  - **Cờ `--all` tháo hàng rào ấy, và nó nguy hiểm thật.** Chính lượt kiểm chứng đầu tiên của
    bản này đã dùng `--all` rồi giết mất một trình duyệt mở 7 giây trước — gần như chắc chắn là
    lượt chụp của một phiên đang chạy trên cùng cây làm việc. Giờ `--all` in ra danh sách những
    gì nó sắp giết kèm tuổi, và `verify:sweep` **không dùng cờ ấy**.
- **`npm run verify:sweep`** đóng đinh ba điều, vì đây là mã GIẾT TIẾN TRÌNH: nhặt đúng orphan,
  chừa nguyên lượt đang chạy, và tuyệt đối không phát lệnh giết nào khi không bắt tay được.
- Bỏ kết cục「đóng tử tế」khỏi phép dọn: đo ra là `browser.close()` trên một trình duyệt nối
  qua `connect()` chỉ cắt dây, tiến trình server vẫn sống. Giữ cái nhãn ấy chỉ để nhật ký
  nói「không đóng được」về một chuyện hoàn toàn bình thường.

## 0.57.1 — hàng danh tính trong sảnh nhỏ lại một bậc

Đạo hữu đặt ảnh chụp lên và nói chân dung với bài vị quá khổ. Đúng: ở 980px bề ngang, riêng
hàng tên đã chiếm 60px chiều cao và bài vị dài 260px — nó át cả bong bóng chữ nằm ngay dưới.
Cả hàng nhỏ đi ~20%: chân dung 78→62px, tên 1.2→1.05rem, bài vị 92→74px.

**Ba con số này phải đi cùng nhau.** Chân dung giữ đúng tỉ lệ 0,77 so với chiều cao DÙNG THẬT
của bài vị (74 − 2×13 = 48px, đo lại trong trang: đúng 48px) — sửa lẻ một món là lệch thế cân
giữa mặt người và tấm biển bên cạnh. `margin-block` âm cũng phải co cùng tỉ lệ (−16→−13px):
giữ nguyên −16px ở chiều cao 74px là ăn lẹm vào chính cái biển.

Chỗ dễ sai vẫn là chỗ cũ: chiều cao CSS **không** phải chiều cao cái biển — tệp gốc 920×291
mang quầng sáng chiếm gần nửa khung, biển thật chỉ ~0,6 chiều cao khai báo. Nên trước khi chọn
số đã dựng bàn thử bốn cỡ với ĐÚNG tấm webp thật: 92px (biển ~55px), 80 (~48), 74 (~44), 66
(~40). Ở 66px chữ khắc bắt đầu bết, nên 74px là gần sàn — ai muốn hạ tiếp thì phải chụp lại,
đừng suy từ con số.

Kiểm chứng dưới máy phải đi đường vòng vì Mongo không kết nối được từ đây (resolver không trả
bản ghi SRV) nên sảnh luôn rỗng: chặn `/api/chat` bằng Playwright rồi trả tin dựng sẵn, để
React vẽ đúng component với đúng CSS vừa biên dịch, chụp hai tấm mới/cũ trong cùng một trang.

## 0.57.0 — vai ĐỆ TỬ, và bài học về một tấm khiên phát nhầm

- **Thêm vai `de-tu` (Đệ tử)** — danh xưng cho môn đồ thường, đứng CUỐI thang vai. Nó là vai
  ĐẦU TIÊN của hệ thống **không mang quyền nào**: `ROLE_PERMISSIONS["de-tu"]` rỗng, không mở
  trang Tông Môn, không quản ai, không đổi vai của ai. Trưởng môn ban nó cho ai thì người ấy
  được gọi tên trong bảng môn đồ và trong sảnh đàm đạo, chấm hết.
- **Chỗ khó nằm ở phép CHE CHẮN, không nằm ở việc thêm một dòng vào danh mục.** Trước bản này,
  `canManageUser` che chắn *bất kỳ ai mang một vai có trong danh mục* khỏi bậc trị sự — một luật
  đúng khi mọi vai đều là vai trị sự. Thả `de-tu` vào theo cách ấy là **trao cho mỗi đệ tử một
  tấm khiên chắn cả ba bậc trị sự**: Trưởng môn, Chưởng môn và Thái thượng trưởng lão đều không
  duyệt, không sửa, không trục xuất được họ nữa — chỉ Gia chủ làm nổi. Đúng ngược với ý nghĩa
  của vai: đệ tử chính là người mà bậc trị sự sinh ra để quản.
  - Tách đôi bằng `ROLE_SHIELDS_BEARER`, và cố ý là `Record<Role, boolean>` chứ không phải một
    danh sách các vai được che: kiểu này bắt MỌI vai thêm về sau phải trả lời câu hỏi ấy ngay
    tại chỗ, **không biên dịch được nếu bỏ trống**. Một danh sách thì im lặng bỏ sót, và bỏ sót
    ở đây nghĩa là một vai trị sự mới lặng lẽ thành người ai cũng trục xuất được.
  - Ba câu hỏi từ nay rời hẳn nhau: "mở được trang Tông Môn" (`isAdminUser`), "có tên trong danh
    mục vai" (đúng cả với đệ tử), và "được che chắn khỏi bậc trị sự" — chỉ câu cuối được dùng ở
    `canManageUser`.
- **Hai hàng rào cũ đã ĐỎ đúng lúc, và đó là tin tốt**: `verify:permissions` khẳng định "vai nào
  cũng phải mở được cửa trị sự" và "vai không mở được việc gì thì nó là một cái nhãn". Cả hai
  đều là giả định đúng của thời bốn vai, và cả hai đều gãy khi có vai đầu tiên sinh ra để làm
  cái nhãn. Thay bằng bảng `ROLE_SHAPE` viết tay (`opensAdminDoor` × `labelOnly`) — vẫn giữ đúng
  nguyên tắc của tệp ấy: oracle phải VIẾT TAY, vì oracle đi hỏi chính thứ đang bị kiểm thì nó
  gật đầu với mọi lỗi mà code mắc.
- Huy hiệu「Đệ tử」dùng sắc nhã của tag, KHÔNG dùng màu của bậc trị sự — theo đúng luật đã ghi
  tại `ROLE_BADGE_CLASS`: màu nói về QUYỀN, và vai này không mở gì cả.
- Migration `0015` chỉ thêm một dòng vào danh mục `roles` (sort_order 4) và **không** thêm dòng
  nào vào `role_permissions` — phép so của `verify:roles` là hai chiều, nên một ô thừa ở đó cũng
  đỏ y như một ô thiếu.
- Kiểm chứng: `verify:permissions` quét trọn **169 ô** actor×target (13 người, thêm một đệ tử,
  một đệ tử thứ hai và một Trưởng môn đeo kèm danh xưng đệ tử — để chắc tấm khiên của vai trị sự
  KHÔNG mất đi vì đeo thêm nhãn). `verify:roles` xanh trên database thật: 5 vai, 5 quyền, 11 ô
  vai→quyền.

## 0.56.2 — `npm run shot` thôi treo, và thôi để lại Chromium mồ côi

- **Tìm ra chỗ treo, và nó không phải `networkidle`.** Phép chờ ảnh trước khi bấm máy viết
  `img.decode().catch(() => {})` — mà `.catch()` chỉ bắt lời hứa BỊ TỪ CHỐI, nó không cứu được
  một lời hứa KHÔNG BAO GIỜ NGÃ NGŨ. Ảnh `loading="lazy"` chưa từng vào khung nhìn thì
  `decode()` nằm đó mãi, và `page.evaluate` không có hạn giờ nào cả.
  - Trang Tông Môn hội đủ điều kiện: `AdminTabs` vẽ MỌI tab rồi chỉ `hidden` tab không hoạt
    động, nên ảnh trong tab đang ẩn không bao giờ tải. Đo được: lượt chụp `/admin` in
    ra「đã bấm」rồi đứng im **hơn ba phút**, không tệp nào được ghi. Sau bản này: **12,2 giây**.
  - Giờ phép chờ có trần 4 giây, và trần ấy nằm TRONG trang — hết giờ thì chụp với những gì đã
    tải được. Một tấm ảnh thiếu vài hình còn hơn không có tấm nào.
- **Đồng hồ canh giờ + thử lại**, vì "đã vá cái treo đã biết" không phải một lời hứa: mỗi lượt
  có hạn (mặc định 90 giây, đổi bằng `--timeout`), hụt hạn thì GIẾT trình duyệt rồi thử lại một
  lượt nữa, hết lượt thì thoát mã 1 kèm lý do — thay vì treo im lặng.
  - Cả phép KHỞI ĐỘNG trình duyệt cũng nằm trong hạn ấy. Khe này suýt bị bỏ sót: `launchServer`
    treo thì chưa có PID nào để giết, tức không hàng rào nào phía dưới với tới được.
- **Dọn tiến trình theo PID, ba nấc**: `server.kill()` (đo được 101ms) → hạn chót cho chính lời
  hứa ấy → `taskkill /T /F` cả cây nếu vẫn còn sống. Đổi sang `chromium.launchServer()` chính
  là để có PID — `browser.process()` không tồn tại trên `Browser` của bản playwright-core này.
  - **Giết theo PID, TUYỆT ĐỐI không quét theo tên.** Trên máy còn `next dev` của phiên khác và
    Chrome thật của chủ máy; một lệnh `taskkill /IM chrome.exe` là giết luôn tab ngân hàng của
    họ. Đây là lý do bản này không có tính năng "quét dọn Chromium mồ côi" nào cả.
- Thoát tường minh sau khi chụp xong: `connect()` để lại socket, và một tiến trình node nằm lại
  sau khi đã in「Đã chụp」đúng là thứ phiền toái cần dẹp.

## 0.56.1 — dọn nốt tấm nền Hàng Đợi khỏi repo

- **`public/backdrop-hang-doi.png` đã đi** (1.8MB): bản 0.56.0 đưa nó lên tàng khố và gán cho
  trang Hàng Đợi, đã xác nhận production đang ăn ảnh từ OCI — nên bản trong repo chỉ còn là
  trọng lượng chết. `public/backdrop.png` ở lại, nó là nấc cứu hộ.
- **Script di dân `media:backdrops` cũng đi cùng.** Nó đọc đúng tệp vừa xoá, nên giữ lại là để
  một lệnh chắc chắn ngã nằm trong package.json. Việc nó làm giờ là việc của tab Giao Diện.

## 0.56.0 — tấm nền dời sang tàng khố, và mỗi trang chọn được nền riêng

- **Tab Giao Diện mới trong trang Tông Môn**: tải ảnh nền lên, xem lưới ảnh trong kho, và gán
  nền cho từng trang. Không sửa mã, không deploy — đổi nền giờ là một cú bấm.
- **Ảnh nằm ở OCI** (tiền tố `backdrops/`), **phép gán nằm ở `app_settings`**, và **luật CSS do
  layout gốc dựng ở mỗi lượt vẽ trang**. Trước bản này cả hai tấm nền đều gõ cứng trong
  `globals.css` và nằm trong `public/`.
- **Lưới ảnh đọc THẲNG từ kho**, không qua một sổ trong `app_settings` — khác hẳn Khung Tag.
  Nghĩa là không có hai bản danh sách để mà lệch nhau, và một tấm vừa tải lên là thấy ngay dù
  chưa gán cho trang nào. Cái giá: kho không giữ nhãn, nên tên hiển thị suy từ key.
- **Thang rơi ba nấc**: nền riêng của trang → nền mặc định (cũng là nền trang chủ) → tấm cứu hộ
  `public/backdrop.png` còn nằm trong repo. Nấc cuối cố ý giữ lại: một tông môn thiếu nền riêng
  thì vẫn đẹp, một tông môn chỉ còn màu đen trơn thì không.
- **Trang tự khai mình là ai** bằng `data-backdrop`, vì layout gốc không biết nó đang dựng
  đường dẫn nào — và đường "proxy gắn đường dẫn vào header" đã được đo là không chạy trên
  Next 16.2. Chín trang khai dấu; trang chủ không, vì nó CHÍNH LÀ nền mặc định.
- **Một lỗ bảo mật do chính phép thử bắt được, trong mã của bản này.** URL trong `app_settings`
  đi thẳng vào một thẻ `<style>`, nên phép làm sạch ở đó là ranh giới tin cậy thật. Bản đầu cho
  qua `//example.com/a.png` — dấu gạch chéo nằm trong bộ ký tự hợp lệ nên chuỗi ấy vẫn là
  "gạch chéo rồi toàn ký tự hợp lệ", mà nó là URL theo GIAO THỨC TƯƠNG ĐỐI: trình duyệt sẽ tải
  tấm nền từ một tên miền lạ. `verify:backdrops` đóng đinh 15 ngả thoát ra, và đúng ngả này là
  ngả đã đỏ.
- **Xoá ảnh đang dùng thì bị từ chối**, kèm tên những chỗ đang treo nó — thay vì để lại một URL
  chết và một trang lặng lẽ rơi về nền mặc định.
- **Client gửi KEY, server tự dựng URL.** Nếu nhận URL từ client thì phép làm sạch là hàng rào
  duy nhất; nhận key rồi tự dựng thì URL luôn là URL của chính kho, và phép làm sạch thành lớp
  thứ hai.
- Cửa bế quan và tấm nền giờ **dùng chung một lượt đọc `app_settings`** (`getRenderSettings`,
  bọc `cache()` của React). Không chung thì mỗi lượt vẽ trang tốn hai câu truy vấn cho cùng một
  dòng JSONB — và tệ hơn, hai câu ấy có thể trả về hai đời cấu hình nếu trưởng môn bấm Lưu đúng
  khe giữa chúng.
- `npm run media:backdrops` đưa tấm Hàng Đợi đang có lên kho rồi gán đúng chỗ cũ, idempotent —
  chạy SAU khi deploy, vì bản code cũ không biết nhánh `appearance` và `saveAppSettings` sẽ
  nuốt mất nó.

## 0.55.2 — khay emoji mang mặt cười, và đổi chỗ với nút kẹp file

Thanh soạn Phòng Chat trước đây là `[💬] [ô nhập] [📎] [➤]`. Bong bóng thoại đọc ra là "nhắn
tin" — trùng nghĩa với chính ô nhập ngay bên cạnh, nên nó chẳng nói được rằng bấm vào thì ra
emoji. Nay là `[📎] [ô nhập] [😊] [➤]`: kẹp file sang trái, khay chọn sang phải sát ấn Truyền
Âm. Mặt cười cố ý dùng ĐÚNG 😊 của nút thả cảm xúc trên mỗi tin — hai nút cùng một nghĩa
"chọn một emoji" thì chung một mặt chữ là nhất quán, không phải lẫn.

`.chat-picker` phải đổi neo `left` → `right` theo. Khay `position: absolute`, nên nút dời đi
mà neo đứng yên thì khay rơi xuống ở tận đầu kia thanh soạn, như từ đâu hiện ra.

Đã cân nhắc 😀 rồi bỏ: dựng thử bằng chính bộ Chromium của `npm run shot` cho thấy Segoe UI
Emoji vẽ nó mắt TRẮNG to và miệng há màu hồng, lạc hẳn khỏi tông vàng-cam của sảnh — trong khi
😊 là mặt cam, mắt hai nét cong, cùng bảng màu với viền khung. Đây là loại khác biệt mà đọc mã
không thấy, phải dựng ảnh ra mới phán được.

Kèm một vá cho `scripts/shotPage.mts`: `waitUntil: "networkidle"` **không bao giờ** tới trên
`/chat` dưới máy phát triển — trang poll `/api/chat` mỗi 2,5 giây, mà kết nối Mongo dưới local
treo ~50 giây (resolver máy nhà không trả bản ghi SRV), nên mạng không có nổi một khoảng lặng
500ms. Script chết vì hết giờ dù trang đã vẽ xong từ lâu, và lần chụp đầu tiên chạy được chỉ
là gặp may về nhịp. Nay hụt thì lùi về `load` rồi chụp tiếp, và in ra là đã lùi — mốc chờ ảnh
`decode()` phía sau vẫn giữ cho không bấm máy sớm.

## 0.55.1 — viền khung Phòng Chat vẽ lại cho khớp bản thiết kế

Đạo hữu đặt ảnh hiện tại cạnh bản thiết kế và nói vẫn chưa giống. Đúng — ba chỗ lệch, và
chỉ ảnh chụp mới lộ ra:

- **Ngoặc góc từ `linear-gradient` sang SVG.** Gradient chỉ vẽ được hình CHỮ NHẬT, nên bốn
  ngoặc luôn vuông trong khi khung thì bo tròn — nét ngoặc cắt ngang đường bo, trông như dán
  lên. SVG vẽ được cung tròn nên ngoặc chạy song song với viền. Nét đôi cách 5px và chỉ dày
  lên ở vùng góc, còn giữa cạnh vẫn một nét, đúng như bản thiết kế.
- **Ấn đỉnh từng bị cắt mất nửa trên.** `.chat-shell` phải `overflow: hidden` (header và
  thanh soạn có nền riêng, không cắt thì chúng vuông góc chồi ra khỏi bốn góc bo), và chính
  cái cắt ấy xén đôi viên ngọc — nó hiện ra thành một hình chữ V cụt. Bản trước vá bằng cách
  kéo ấn xuống rồi lấy một dải màu che chỗ nối: chữa triệu chứng. Nay tách một lớp bọc
  `.chat-frame` KHÔNG cắt, hoa văn nằm ngoài khung con — ấn vẽ trọn vẹn, cưỡi đúng lên viền,
  và cái dải che kia biến mất.
- **Nút thanh soạn đè lên ngoặc góc dưới.** Đệm ngang 14px → 30px để hai nút tròn nằm gọn
  bên trong, hoa văn thông suốt như bản thiết kế.

Một lỗi tự gây rồi tự bắt trong lúc sửa: lớp bọc dùng `height: calc(...)` + `min-height`, mà
khung con lại `height: 100%` — phần trăm ấy phân giải theo chiều cao KHAI BÁO, không theo
`min-height`. Màn thấp hơn 560px thì bọc cao 420px còn con vẫn tính theo calc, ngắn hơn bọc,
và hoa văn đáy trôi hẳn khỏi viền. Cho con làm flex item là căng đúng chiều cao dùng thật.
Đã đo lại ở khung 900×520: cả bốn ngoặc bám khít viền.

Cũng đã THỬ rồi BỎ một lớp mây cuộn nằm sâu trong góc, vì ảnh chụp cho thấy nó đè lên chữ
「Phòng Chat」(header chỉ cách mép 22px) — và soi kỹ thì phần "hoa văn" ấy ở hình mẫu nhiều
khả năng là cành cây của ảnh nền lọt qua, không phải nét của khung.

- **`npm run shot` thêm `--clip x,y,rộng,cao`** để chụp đúng một vùng. Không có nó thì một
  tấm 1450px thu vừa màn hình chỉ còn vài pixel cho nét viền, nhìn không phán được gì — mọi
  kết luận ở trên đều đến từ các ảnh cắt vùng chụp ở 2×.

## 0.55.0 — Hàng Đợi có tấm nền riêng

- **Trang Hàng Đợi Công Việc đổi sang「Tử Linh Tiên Tử」** (`public/backdrop-hang-doi.png`),
  các trang khác giữ nguyên「Nam Cung Uyển dưới trăng」. Đây là lần đầu một trang mang nền riêng,
  nên nó cũng là lần đầu cần một cơ chế cho việc ấy.
- **Cơ chế là MỘT luật CSS, không phải JS.** Trang đánh dấu `data-backdrop="hang-doi"` trên
  `<main>`, và `body:has(...) .backdrop` đổi ảnh. Không chọn `usePathname` rồi gắn class vì tấm
  nền là thứ được vẽ sớm nhất trên trang — một quyết định chạy sau hydrate thì luôn đến sau
  nước sơn đầu tiên, tức người dùng thấy nền cũ loé lên rồi mới bị thay.
- **`:has()` là selector ĐỘNG, và đó là chỗ phải đo chứ không đoán.** `.backdrop` nằm trước
  `<main>` trong HTML (byte 2264 so với 4387), nên nếu trình duyệt tính kiểu lúc dấu chưa được
  phân tích thì nó tải tấm mặc định rồi mới đổi — 2MB thừa cộng một cú nháy. Dựng sân thử riêng
  đúng hình dạng DOM ấy: gửi tài liệu một cục thì chỉ tải MỘT tấm, cắt làm hai với 300ms ở giữa
  thì tải CẢ HAI. Trang thật gửi một cục (production: 17,5KB, TTFB 1,628s, tổng 1,631s — chênh
  2,5ms), và đo lại trên trang thật thì đúng một tấm được tải ở cả desktop lẫn mobile.
  - Nó gửi một cục vì trang không có `loading.tsx`, mà đó lại chính là chủ ý đã ghi sẵn trong
    `hang-doi/page.tsx`. Hai chủ ý ấy giờ đứng chung một chỗ trong chú thích, không phải trùng hợp.
- **Phép pan tranh trên mobile không phải đụng tới**: tấm mới đúng bằng 1672×941 như tấm gốc,
  nên `width: calc(100lvh * (1672 / 941))` vẫn khớp — đo lại trên máy: 1443×812, tỉ lệ 1,7771.
- **Màu lót đi theo ảnh**: `#050d20`, đo ở dải mép trái của chính tấm mới, cùng lẽ với `#060b1a`
  của tấm gốc. Nó là thứ hiện ra trong tích tắc ảnh chưa tải xong và ở tỉ lệ màn hình cực đoan.
- Đã kiểm cả đường điều hướng phía client — bấm「Hàng Đợi」rồi bấm「Auto」quay lại thì nền đổi
  đúng cả hai chiều, không phải tải lại trang.

## 0.54.0 — nút Ngắm Tranh: làm mờ cả trang để nhìn rõ tấm nền

- **Một nút tròn ở góc trên bên phải, có mặt trên MỌI trang** (kể cả cửa đăng nhập và trang bái
  sư — nơi tấm tranh lộ ra nhiều nhất). Bấm một cái là cả trang mờ xuống còn **12%**, đủ để ngắm
  trọn mặt trăng và mái chùa sau những tấm thẻ đục nhất. Bấm lại, hoặc gõ **Esc**, là trở về.
- **CHỈ MỜ, KHÔNG GIẤU** — và đó là cả yêu cầu, nên nó được đóng đinh bằng phép thử: không
  `display:none`, không `visibility:hidden`, không `pointer-events:none`. Nội dung vẫn ở đó, vẫn
  đọc được lờ mờ, và vẫn **bấm được** (đo tận nơi bằng `elementFromPoint`).
- Cách làm: một thuộc tính `data-peek` trên `<body>`, rồi **một** luật CSS làm mờ mọi con trực
  tiếp của body trừ tấm nền và chính cái nút. Chọn đường ấy thay vì bọc nội dung trong một thẻ
  có `opacity` vì hai lẽ: nút phải nằm NGOÀI vùng mờ (bọc rồi đặt nút bên trong là tự làm mờ
  luôn đường quay lại — người dùng kẹt trong một trang 12% không còn gì để bấm), và thanh đầu
  trang / nội dung / chân trang vốn là ba con riêng của body nên một luật phủ trọn cả ba, phủ
  luôn trang nào thêm vào sau này.
- **KHÔNG lưu lại lựa chọn.** Đây là cử chỉ nhất thời — liếc nhìn tấm tranh rồi thôi. Lưu vào
  localStorage thì hôm sau người ta tải trang và thấy cả web mờ tịt, và thứ đầu tiên họ nghĩ là
  web hỏng chứ không phải "à mình đang bật chế độ ngắm".
- Thanh đầu trang **chừa chỗ** ở mép phải (`--peek-gutter`) thay vì nút đi né nó. Bản đầu làm
  ngược lại — ghim nút ngay dưới thanh ấy theo một con số `top` đoán theo chiều cao — và **đo ra
  là sai**: ở khung 375px cụm menu XUỐNG DÒNG, cao tới 221px, nên nút rơi trúng giữa hàng nút.
  Chiều cao hàng menu co giãn theo cả bề rộng màn lẫn số mục (khách thấy 2, Gia chủ thấy 6), nên
  mọi con số đoán trước đều là bẫy chờ đúng người mở trúng. Sau khi đổi chiều: **0/6 mục bị che**
  ở 375px, **0/2** ở desktop.
- CSS của tính năng nằm ở `src/app/peek.css` chứ không nhập vào `globals.css`, vì lý do rất trần
  tục: lúc viết, `globals.css` đang mang phần sửa chưa commit của một phiên khác.

## 0.53.0 — vá ba lỗ bảo mật: XSS lưu trữ trong sảnh, nhãn tệp do client khai, và cửa cron mở

Một lượt rà soát cả website. Ba lỗ tìm được, vá cả ba; thứ tự dưới đây theo mức nguy hiểm.

- **XSS LƯU TRỮ trong Phòng Chat — nặng nhất.** `z.string().url()` của Zod **NHẬN**
  `javascript:alert(1)`, `data:text/html,<script>…</script>` và `vbscript:` — đo được, không
  phải suy đoán. Mà bong bóng tin vẽ mọi đính kèm thành `<a href={url}>`, nên **bất kỳ môn đồ
  nào** cũng chỉ cần POST thẳng vào `/api/chat` một đính kèm mang `javascript:` là gài được mã
  chạy **trên chính tên miền của tông môn**, trong trình duyệt của người bấm vào — kể cả một
  Trưởng môn. Cookie phiên là `httpOnly` nên không đọc trộm được, nhưng mã ấy gọi được mọi
  action/API dưới danh nghĩa nạn nhân, và đó đã là chiếm quyền.
  - Vá bằng danh sách **CHO PHÉP** (`https:`), không phải danh sách cấm: một lược đồ lạ mai kia
    mặc định nằm ngoài, chứ không mặc định lọt vào. Mọi URL hợp lệ của hệ thống đều là https.
  - **Hai lớp**: server chặn lúc GHI, client chặn lúc VẼ. Lớp thứ hai không thừa — nó phủ cả
    những tin đã nằm trong kho từ trước khi có lớp thứ nhất; đính kèm không an toàn hiện thành
    chữ chết「đính kèm không hợp lệ」, không có gì để bấm.
- **Nhãn tệp đính kèm do CLIENT khai.** `/api/chat/upload` chép thẳng `file.type` xuống object.
  Bucket công khai đọc, nên một môn đồ tải lên tệp HTML tự khai `text/html` (hoặc SVG có
  `<script>`) là có ngay một trang web của họ chạy trên `objectstorage.…oraclecloud.com` — một
  tên miền nghe rất chính danh để dựng trang lừa. Nhãn giờ do **BYTES** quyết định: soi ra ảnh
  thì giữ nhãn ảnh thật (bong bóng vẫn vẽ `<img>` như cũ), còn lại ra `application/octet-stream`
  kèm `Content-Disposition: attachment` — trình duyệt tải xuống thay vì dựng trang. PDF, zip,
  tài liệu vẫn gửi bình thường. Cùng phép soi đã dùng cho ảnh đại diện từ 0.45.0.
- **`/api/cron` mở cho cả Internet.** Route cho qua khi `user-agent` chứa chữ "vercel-cron" —
  mà header thì do client đặt, nên một dòng `curl` là chạy được vòng quét. Hậu quả có giới hạn
  (hai việc đều idempotent, chỉ đụng thứ vốn đã quá hạn) nhưng đó vẫn là một cửa mở và một
  đường bào tài nguyên. Giờ **bắt buộc** `Authorization: Bearer CRON_SECRET`, so bằng
  `timingSafeEqual`, và **fail closed** khi chưa đặt biến. Vercel Cron tự gắn header ấy khi
  project có `CRON_SECRET` — đã xác nhận biến này có trong môi trường Production.
- Siết thêm một nấc không tốn gì: `jwtVerify` khai rõ `algorithms: ["HS256"]`. Khoá đối xứng nên
  jose vốn đã chỉ nhận HS*, nhưng viết ra thì khoá luôn cửa nếu mai có ai đổi sang khoá bất đối
  xứng mà quên rằng phép xác minh đang mở cho mọi thuật toán khoá ấy hỗ trợ.
- Những chỗ đã soi và **KHÔNG** thấy vấn đề, ghi ra để lần sau khỏi soi lại: phiên (cookie
  `httpOnly`+`secure`+`sameSite=lax`), mật khẩu (bcrypt cost 12), linh phù khôi lỗi
  (`timingSafeEqual`, hash SHA-256, fail closed), phong bì cookie game (AES-256-GCM, IV mới mỗi
  lần), IDOR tài khoản game (mọi câu ghi đều kèm `userId` trong bộ lọc), tiêm NoSQL (mọi tham số
  vào Mongo đều bị `String()` ép kiểu nên không lọt được toán tử), tiêm SQL (Drizzle tham số
  hoá), và không có `dangerouslySetInnerHTML` hay `eval` nào trong mã nguồn.
- `verify:chat` thêm mục chặn lược đồ URL; `verify:media` thêm mục nhãn-theo-bytes chạy **thật
  trên OCI**: HTML tự khai là `anh.png` vẫn ra octet-stream + ép tải xuống, PNG thật giữ
  `image/png` và KHÔNG bị ép tải (nếu không thì mọi ảnh trong sảnh biến thành link tải).

## 0.52.1 — thẻ Khung Tag dời sang tab Đàm Đạo, và sổ khung về một nguồn

- **Thẻ「Khung Tag」chuyển từ tab Môn Đồ sang tab Đàm Đạo**, đứng giữa hạn lưu và nút thanh
  tẩy. Khung là chuyện của Phòng Chat nên nó ở cùng chỗ với mọi núm khác của Phòng Chat; thứ
  tự trong tab theo mức nguy hiểm, thứ không có đường lui đứng cuối.
- Đây KHÔNG phải một cú cắt-dán, và chỗ đó là phần đáng kể của bản vá: thẻ ấy đang là **nguồn
  nuôi chip tag** trong hộp Sửa (tab Môn Đồ) qua `onFramesChange`. Hai tab là hai nhánh cây
  khác nhau, nên dời thẻ đi là đứt dây — chip sẽ lặng lẽ đông cứng ở bộ mặc định.
- **Sổ khung nay đi vào bằng PROP từ trang** thay vì mỗi bên tự `fetch`. Trang admin (server
  component) vốn đã đọc `getAppSettings()` để lấy hạn lưu, nên sổ nằm sẵn trong tay — truyền
  xuống cả `TagFrameManager` lẫn `UserTable` là xong. Chọn cách này thay vì cho mỗi bên tự
  fetch vì `AdminTabs` chỉ bật `hidden` chứ không unmount: hai bản sao sẽ LỆCH NHAU thật —
  thêm khung ở tab này, sang tab kia vẫn thấy danh sách cũ nằm nguyên đó.
- Sau mỗi lần ghi thì `router.refresh()`. Route đã `revalidatePath("/admin")` từ đầu nhưng một
  route handler không tự làm client vẽ lại (khác server action), nên lời gọi ấy trước nay
  không có tác dụng gì; giờ nó mới thật sự dùng được.
- **Gỡ `GET /api/admin/tag-frames`** — không còn ai gọi, và một endpoint đọc song song với
  prop của trang là một đường thứ hai tới cùng dữ liệu, thứ chỉ chờ ngày trả lời lệch nhau.
- Nút bị khoá tới khi server vẽ lại XONG (`sending || refreshing`), không chỉ tới khi `fetch`
  xong — giữa hai mốc ấy danh sách trên màn hình vẫn là sổ cũ.
- **`npm run shot` thêm `--click`** để chụp được giao diện có TAB (tab là state client nên URL
  không chở tới đó được): `npm run shot -- --path admin --click "text=Đàm Đạo"`.
- Kiểm trên trình duyệt thật, gồm cả phép thử đắt nhất: thêm một khung ở tab Đàm Đạo thì chip
  bên tab Môn Đồ **tự mọc theo (5 → 6)** rồi gỡ ra là cả hai về lại 5 — đúng cái sẽ hỏng nếu
  chỉ cắt-dán. Sổ sau đó về đúng 5 khung, không sót rác.

## 0.52.0 — thu hồi hai cột vai di sản, và ba phép thử đỏ kinh niên

Nửa sau của 0.48.0: `user_roles` đã cầm sự thật trọn một nhịp deploy, giờ dọn nốt gương.

- **`users.role`, `users.roles` và enum `user_role` đã bị drop** (migration `0014`). Bảng
  `users` không còn cột vai nào — vai là một quan hệ, và chỉ có một chỗ trả lời nó.
- **Thứ tự thu hồi NGƯỢC với thứ tự mở rộng, và nhầm chiều là hỏng thật.** Thêm cột thì migrate
  trước, deploy sau (bản cũ chưa biết cột mới). Bỏ cột thì **deploy trước, migrate sau** — bản
  cũ còn *ghi* vào cột ấy, drop sớm là mọi lượt sửa người văng lỗi cho tới khi deploy xong.
- **`0014` mở đầu bằng một chốt chặn, không xoá thẳng.** Nó đếm số đạo hữu còn vai trong cột
  gương mà chưa có dòng nào trong `user_roles` rồi `RAISE EXCEPTION` nếu còn ai — vì với đúng
  những người ấy, cột sắp bị xoá là bản DUY NHẤT còn giữ vai của họ, và một câu `DROP COLUMN`
  thì không có nhật ký nào cả. Đây chính là khe hẹp mà 0.48.0 đã ghi lại: bản code cũ đổi vai
  trong khoảng giữa migrate và deploy. Đã đo trước khi chạy: 0 người.
- **Đường ĐĂNG NHẬP còn đọc cột di sản, và suýt bị bỏ quên.** `loginAction` đặt claim phiên từ
  `user.role` trong khi đường bái sư ngay cạnh đã soi xuống từ vai thật — hai đường sinh đôi,
  một đường bị bỏ lại. Chỗ tệ nhất để một cột sắp bị drop còn được hỏi tới.
- **Ba phép thử đỏ quanh năm mà không ai biết, nay xanh thật:**
  - `verify:membership` so `PublicUser.role` — cột chưa bao giờ có ở đó, nên phép so luôn là
    `undefined === "user"`, tức nó không gác gì suốt từ lúc vai thành một TẬP HỢP.
  - `smoke` có hai check dò NGUYÊN VĂN `user.role === "admin"` trong mã nguồn. Chúng vẫn kêu
    "thiếu hàng rào" trong khi hàng rào có thật, chỉ là đã đổi tên thành `isAdminUser`. Một
    phép thử dò nguyên văn nguồn phải được sửa cùng nhịp với nguồn, nếu không nó chỉ là tiếng ồn.
- `PublicUser` giờ **cộng** `roles` vào chứ không `Pick` ra từ `UserRow`. Đó là chỗ tsc canh
  giúp: thêm một đường đọc người mà quên phép ghép từ `user_roles` thì không biên dịch được,
  thay vì lặng lẽ trả về một Gia chủ không mang vai nào.
- `db:seed`, `db:reset-password`, `dev:session` cũng thôi đọc/ghi hai cột ấy.

## 0.51.0 — `npm run shot`: tự chụp được trang, và bài vị hết bé tí

- **`npm run shot -- --path chat --out anh.png`** — chụp ảnh một trang của web đang chạy dưới
  máy, kể cả trang sau cửa đăng nhập (ký phiên như `dev:session`, không ai gõ mật khẩu).
  Dùng `playwright-core` + bộ Chromium đã có sẵn trong repo cho quest-engine, nên **không
  thêm một dependency nào**.
  - Vì sao cần: Browser pane của Claude Code chỉ dựng frame khi nó ĐANG HIỂN THỊ. Pane ẩn thì
    `screenshot` hết giờ, ảnh `loading="lazy"` không bao giờ tải, `img.decode()` treo — tức
    mọi lượt kiểm bằng MẮT đều phải nhờ tay người mở pane. Chromium do chính script khởi động
    thì luôn dựng frame, dù không ai nhìn.
  - Chụp ở `deviceScaleFactor: 2` để soi được chữ nhỏ; đợi mọi ảnh `decode()` xong mới bấm
    máy; và **kể ra lỗi console/mạng** của trang — một tấm ảnh đẹp che được rất nhiều thứ hỏng.
  - Nhận cả `--path chat` lẫn `--path /chat`: Git Bash trên Windows tự bẻ đối số bắt đầu bằng
    `/` thành đường dẫn Windows (`/chat` → `C:/Program Files/Git/chat`), và script gỡ lại.
- **Bài vị tăng 44px → 92px, chân dung 56 → 78px, chữ và khoảng thở lớn theo.** Cái sai không
  nhìn ra bằng `getComputedStyle`: tệp khung gốc 920×291 mang một QUẦNG SÁNG chiếm gần nửa
  khung ảnh, nên chiều cao CSS không phải chiều cao cái biển — ở 44px biển chỉ còn ~26px và
  chữ khắc trên nó mờ tịt. Máy báo "44px, đúng như đã khai" và vẫn sai. `margin-block: -16px`
  thu lại phần quầng rỗng để dòng tên không bị đội cao.
- Bỏ dấu ✦ khi người nói đã có bài vị — bản thiết kế không có nó, và bài vị đã nói rõ thứ bậc.

## 0.50.1 — khung son 0.49.0 mới đổi MÀU ÁO, bản này đổi DÁNG KHUNG cho đúng thiết kế

- Đạo hữu đặt bản thiết kế cạnh 0.49.0 và nói thẳng: vẫn giống cũ. Đúng — lần trước chỉ tô
  lại màu trên bố cục cũ. Những thứ làm nên DÁNG của bản thiết kế thì còn thiếu cả, và bản
  này bù từng cái một:
  - **Bốn ngoặc góc** chữ L bằng tám dải gradient trên một element — không ảnh, không thêm DOM.
  - **Ấn ở đỉnh** thành SVG hai nhánh mây ôm một kim châm, thay cho một ký tự ❖ bé xíu; kèm
    viên kim châm nhỏ đậu cuối đường chỉ dưới header như trong hình.
  - **Mốc ngày là chữ trần canh phải** với đường chỉ mảnh chạy từ trái tới — 0.49.0 bọc nó
    trong một viên thuốc có viền, thứ không hề tồn tại trong bản thiết kế.
  - **Bong bóng bỏ viền**: cấu trúc đến từ chênh sáng của khối màu, không phải nét kẻ; và
    **mốc giờ dọn vào TRONG bong bóng, cuối dòng chữ**(「…thật đấy. 00:48」) bằng float phải
    kèm clearfix — câu ngắn thì giờ cùng dòng, câu dài thì nó lặn xuống góc phải đáy.
  - **Nút chữ「Truyền Âm」thành ấn tròn mũi tên**; khay chọn dời sang trái ô nhập (💬), kẹp
    file đứng cạnh nút gửi — đúng đội hình ba nút tròn của bản thiết kế.
  - Chân dung 56px nhỉnh hơn bài vị 44px một bậc, tên người nói mang font hiển thị serif,
    hàng tin thở rộng 18px.
- Đo trên trình duyệt thật (mongod nội bộ, đủ 5 nhân vật của bản thiết kế): 8 dải ngoặc góc,
  ấn SVG có mặt, ngày không viền + kẻ chỉ trái, bong bóng viền trong suốt, giờ float phải và
  ĐỨNG CÙNG DÒNG với câu ngắn, nút gửi 42px tròn — và gửi thật một tin bằng chính ấn mũi tên.

## 0.50.0 — ảnh đại diện động: WebP động và APNG được vào cùng GIF

- **Cả BA loại ảnh động đều giữ được phần động**: GIF, WebP động, APNG. Trước bản này chỉ GIF
  được miễn bước thu nhỏ; WebP động và APNG đi qua `canvas` nên về tới sảnh chỉ còn **khung đầu**
  — mất động mà không một lời báo nào, đúng loại thất bại tệ nhất.
- **Phép quyết định giờ ĐỌC BÊN TRONG TỆP, không tra `file.type`** — và đó là điểm cốt tử: một
  tấm WebP tĩnh và một tấm WebP động mang **đúng cùng một kiểu MIME**, nên `file.type` không bao
  giờ phân biệt nổi hai thứ ấy. `src/lib/media/animatedImage.ts` đi theo cấu trúc container:
  - GIF — ĐẾM số Image Descriptor, đi đúng theo chuỗi block. Quét thô byte `0x2C` là trúng cả dữ
    liệu pixel nén rồi báo động cho một tấm ảnh tĩnh.
  - WebP — cờ ANIM trong chunk `VP8X`, hoặc có chunk `ANIM`/`ANMF`.
  - APNG — có chunk `acTL` **nằm trước** `IDAT` đầu tiên. Đứng sau là APNG hỏng, và trình duyệt
    vẽ tệp ấy thành ảnh tĩnh — nên ta cũng gọi nó là tĩnh, không thì ta giữ nguyên bản một tệp mà
    người dùng vẫn thấy đứng im.
- **KHÔNG dùng `ImageDecoder`** dù API ấy trả lời sẵn `animated`/`frameCount`: Firefox chưa có
  nó, và một API vắng mặt sẽ khiến nhánh miễn trừ im lặng không chạy — người dùng Firefox mất
  phần động mà không hiểu vì sao. Thêm một lý do đo được: Chrome trả `animated: true` cho cả một
  tấm GIF **một khung** (container vốn có khả năng động), nên cờ ấy không dùng làm chuẩn được;
  con số đáng tin là `frameCount`. Đọc container cho cùng câu trả lời ở mọi trình duyệt.
- **Hệ quả tốt ngoài dự tính: GIF TĨNH giờ cũng được thu nhỏ.** Trước đây mọi tệp `.gif` đều đi
  nguyên bản, nên một tấm GIF tĩnh 5MB bị từ chối vì trần 2MB — dù chẳng có phần động nào để giữ.
  Giờ nó đi đường ảnh tĩnh: đo được 35 byte → 554 byte ở cỡ 1×1 (số nhỏ nghe ngược, nhưng ở cỡ
  thật thì đây là đường thu nhỏ), và không còn bị trần 2MB chặn.
- `image/apng` và `.apng` vào **bộ lọc hộp chọn tệp**. Thiếu chúng thì trình duyệt — vốn tra bộ
  lọc theo ĐUÔI — làm mờ luôn tệp `.apng` ngay trong hộp chọn, tức tính năng chết ở bước đầu
  tiên mà không có lời báo nào. Bắt được ca này ở vòng soát lại, không phải khi chạy.
- Tên tệp gửi kèm multipart thu về **một hằng số** không đuôi: route ảnh đại diện không đọc
  `file.name` một lần nào — nó suy đuôi thật từ bytes. Ba cái tên "đúng đuôi" trước đây chỉ tạo
  ảo giác rằng chúng quyết định điều gì.
- Trang Hồ Sơ **bỏ đoạn dẫn** dưới tiêu đề: mục ảnh đại diện và biểu mẫu ngay bên dưới đã tự nói
  hết những gì nó nói.
- `npm run verify:avatar` thêm mục đếm khung, chạy trên **sáu tệp ảnh THẬT** (dựng bằng canvas +
  phẫu thuật container rồi soi lại bằng `ImageDecoder` — cả sáu đều giải mã được), so từng tệp
  với `frameCount` mà trình duyệt đếm. Kèm phép cắt tệp ở **mọi vị trí** để chắc rằng tệp cắt cụt
  không làm hàm ném hay quay vòng.

## 0.49.0 — Phòng Chat khoác khung son, và tag thành BÀI VỊ có hoa văn

- **Sảnh đàm đạo đổi theo bản thiết kế mới**: khung viền vàng kép với ấn triện ở đỉnh, nền
  lam thẫm, mốc ngày canh phải, chân dung mang vòng kim quang, ô nhập thuôn tròn với hai nút
  tròn hai bên. Toàn bộ là CSS — không một ảnh nền nào phải tải thêm.
- **Tag giờ hiện thành KHUNG (bài vị hoa văn) cạnh tên** trong Phòng Chat. Sổ khung sống
  trong app_settings; bytes sống trong tàng khố media dưới tiền tố `tag-frames/` — CỐ Ý đứng
  ngoài `chat/`, vì nút thanh tẩy sảnh quét theo tiền tố và một bộ khung nằm lọt trong đó sẽ
  chết theo lần bấm. `verify:tag-frames` đóng đinh đúng điều này.
- **Luật chọn bài vị** (frameForTags, thuần và có phép thử): tag ĐỨNG TRƯỚC thắng — thứ tự
  tag là thứ admin sắp, không phải chỗ code chọn hộ; các tag còn lại vẫn là huy hiệu chữ;
  không tag nào có khung thì đeo khung MẶC ĐỊNH (bài vị「Đệ tử」— môn đồ thường cũng có bài
  vị, như trong bản thiết kế); sổ trống thì sảnh vẽ y như trước. So khớp bỏ hoa/thường và
  khoảng trắng thừa, nhưng DẤU tiếng Việt là luật cứng —「chuong mon」là một tag khác.
- **Trang Tông Môn có sổ Khung Tag** ngay dưới bảng môn đồ: xem, upload (nhãn + tệp + cờ
  mặc định), gỡ. Upload đi qua route chứ không phải server action — bài vị nặng ~2.8MB,
  vượt trần 1MB của action; cùng lý do với ảnh đại diện. Một nhãn một khung: trùng là 409,
  muốn thay thì gỡ trước — cho hai khung cùng nhãn thì phép so khớp phải chọn hộ, và nó sẽ
  chọn sai với một nửa số người nhìn.
- **Chip tag trong hộp Sửa mọc theo sổ khung**: upload khung「Hộ pháp」xong là chip「Hộ pháp」
  xuất hiện, không cần deploy. Sổ trống hay chưa tải xong thì chip rơi về bộ TAG_PRESETS cũ.
- **`npm run seed:tag-frames -- <thư mục>`** gieo bộ khung gốc (5 bài vị: Chưởng môn, Trưởng
  lão, Thái thượng trưởng lão, Thánh nữ, và Đệ tử làm mặc định) lên OCI rồi đăng ký vào sổ.
  Chạy lại vô hại; đã chạy thật — cả 5 URL công khai trả 200 và giải mã được (920×291…351).
  Không nhét 13MB webp vào `public/`: mỗi deploy sẽ chở ngần ấy cho những bytes không bao
  giờ đổi, trong khi kho media đã có sẵn và khung upload sau này cũng đi đường ấy.
- Sổ khung đi vào ChatRoom từ server render (một lần mỗi lượt tải trang), KHÔNG kẹp theo
  nhịp poll 2.5s — cấu hình đổi vài lần một năm không có cửa đòi ghế trên mọi hồi đáp.
- Kiểm chứng trên trình duyệt thật với mongod nội bộ (DNS SRV của Atlas hỏng ở máy dev):
  đủ 6 nhánh vẽ — 4 bài vị đúng người, không-tag đeo Đệ tử, tag lạ đeo Đệ tử kèm huy hiệu
  chữ — và trọn vòng API: upload 200, trùng nhãn 409, bytes công khai 200, gỡ 200/404, sổ
  không sót rác.

## 0.48.0 — vai và quyền thành bảng thật trong database

- **Ai mang vai nào giờ là một BẢNG (`user_roles`), không còn là cột mảng `users.roles`.** Quan
  hệ "một đạo hữu giữ nhiều vai" vốn là nhiều–nhiều, mà một cột `text[]` thì không nói được
  điều đó với database: không khoá ngoại, nên một mã vai gõ sai nằm im trong dữ liệu mà không
  gì kêu lên; không index, nên "còn mấy Gia chủ" phải quét cả bảng users; và không câu SQL nào
  hỏi được "ai đang mang vai này" mà không mở mảng ra.
- **Thêm ba bảng danh mục**: `roles` (mã, nhãn, thứ tự thang vai), `permissions` (mã, nhãn),
  `role_permissions` (vai nào mở được việc gì). Cùng migration `0013` di dân trọn dữ liệu cũ —
  đã đo trên database thật: 9 đạo hữu, 1 người mang vai, 2 dòng `user_roles`, không sót ai.
- **`permissions.ts` có bảng quyền, thay cho ba cách viết luật nằm ba nơi.** Trước bản này "ai
  được làm gì" rải rác: một danh sách vai bậc trị sự trong `isAdminUser`, một phép `isOwner`
  trong `canEditRoles`, và một phép `isOwner` nữa tận `purgeChatAction` bên actions. Giờ cả ba
  hỏi cùng một hàm `hasPermission`, và nút「Thanh tẩy」ở trang Tông Môn hỏi đúng câu mà hàng rào
  phía server hỏi — trước đó là hai phép kiểm giống nhau chép làm hai chỗ.
- **Ma trận chạy vẫn ở code, cố ý** — `isAdminUser` bị hỏi ở mọi request có phiên, và hàm thuần
  thì `verify:permissions` đóng đinh được từng ô không cần dựng gì. Ba bảng danh mục là bản sao
  để SQL đọc được; `npm run verify:roles` so từng dòng và **đỏ khi lệch**, nên "thêm quyền mà
  quên viết migration" hỏng ngay tại chỗ.
- **Phía bị quản đổi cách hỏi: `bearsAnyRole` thay cho `isAdminUser`.** Hôm nay hai phép ấy
  trùng kết quả (vai nào cũng là vai trị sự) nên không ô nào trong 100 ô actor×target đổi. Nhưng
  chúng trả lời hai câu khác nhau, và ngày có một vai thuần trang trí thì cách viết cũ lặng lẽ
  thả người mang vai ấy xuống hạng "quản được" — đúng loại lỗ hổng mà bậc Gia chủ sinh ra để bịt.
- **Hai lỗ tự tìm ra khi soi lại, không phải do ai báo:**
  - `npm run db:seed` chỉ ghi cột gương, tức một cài đặt MỚI sẽ dựng ra một Gia chủ mà hệ thống
    không nhìn thấy vai — sinh ra đã khoá trái, đúng thứ vai gia-chu tồn tại để phòng. Giờ nó
    ghi cả `user_roles` trong cùng một câu lệnh.
  - `npm run dev:session` cũng đọc cột gương, tức một lượt kiểm giao diện đang kiểm nhầm hệ
    thống.
- **`verify:profile` đỏ quanh năm mà không ai biết**: nó khẳng định `after?.role === "user"`
  trong khi `PublicUser` chưa bao giờ mang cột `role` — tức phép so luôn là `undefined === "user"`.
  Đổi sang hỏi `roles`, và giờ nó xanh thật.
- Cột `users.roles` và `users.role` còn nằm lại **một nhịp deploy** làm gương ghi-một-chiều:
  `db:migrate` chạy trước `vercel deploy`, nên trong khoảng giữa hai lệnh bản code cũ vẫn đang
  phục vụ và vẫn `select users.roles`. Drop sớm là toàn site 500 cho tới khi deploy xong.

## 0.47.1 — Vấn Đáp: đáp án trang viết ngắn hơn danh sách vẫn phải khớp

- **Bài vấn đáp của tài khoản VIP chết đứng ở mọi lượt** suốt hơn một giờ ngày 09/08/2026.
  Trang bày「Tất cả đáp án」, danh sách tham khảo ghi「Tất cả đáp án trên (ĐCT, VĐCK, ĐPTK)」;
  bỏ ghi chú trong ngoặc xong vẫn thừa đúng chữ「trên」, nên phép so khớp-tuyệt-đối trượt. Vì
  đó là **câu số một**, cả bài dừng ngay ở đó — không trả lời được câu nào.
  - Tài khoản thường bốc phải bộ câu khác nên trông vẫn chạy tốt. Bệnh KHÔNG phân biệt hạng,
    nó chỉ trông như vậy.
- **`matchOption` có nấc thứ ba**: một bên chứa trọn bên kia theo RANH GIỚI TỪ. Chỉ chạy sau
  khi hai nấc khớp-tuyệt-đối đều trượt, nên không câu nào đang tra được bị đổi kết quả; và chỉ
  trả lời khi ĐÚNG MỘT lựa chọn khớp — mơ hồ thì vẫn từ chối và dừng bài, vì trả lời sai tiêu
  mất một trong năm lượt của ngày. Ranh giới từ là chỗ giữ an toàn:「an」không chui được vào
 「khong」, và bốn lựa chọn trơ trọi A/B/C/D không khớp bừa vào giữa chữ.
- **Trước đó phải vá một điểm mù mới lần ra được nguyên nhân.** Khi bí đáp án, nhật ký chỉ nói
 「chưa biết đáp án: <câu hỏi>」— bốn lựa chọn trên trang, tức vế còn lại của phép so, không
  được ghi ở đâu cả. Giờ mỗi ngả thất bại tự khai ở mức `warning` (mức tới được `job_events`):
  câu không có trong danh sách / có nhưng không khớp lựa chọn nào — kèm CẢ đáp án công bố lẫn
  các lựa chọn trên trang / danh sách tự mâu thuẫn. Đường tra được thì im lặng như cũ.
  Chính dòng ấy chỉ đích danh chữ「trên」sau đúng một lượt chạy.
- `verify:quiz-reference` đóng đinh cả ba nấc trên nguồn THẬT (255 câu), cộng hai ca
  phải-từ-chối: hai lựa chọn cùng nằm trong đáp án, và lựa chọn một ký tự.

## 0.47.0 — bảng bế quan phủ MỌI trang, và không tắt được

- **Trong lúc bảo trì, môn đồ thường không vào được trang nào.** Mỗi trang trả về bảng「Tông môn
  đang bế quan trùng tu」kèm đồng hồ đếm ngược và lời nhắn của trưởng môn; **không có nút đóng**,
  và cả trang chỉ còn đúng một thứ bấm được là **Xuất Quan**. Trước bản này popup chỉ phủ trang
  Auto và đóng được bằng một nút — đóng rồi là đi lại khắp nơi bình thường.
- **「Ẩn một trang」KHÔNG PHẢI「không cho vào trang ấy」, và đây là chỗ trả giá của bản này.**
  Bản đầu làm theo cách dễ nghĩ nhất: layout gốc không vẽ `children`. Markup ra đúng như mong
  đợi — chỉ có bảng chắn, không một pixel nào của trang. Nhưng Next dựng đoạn trang **song song**
  với layout, nên nội dung `/dashboard` vẫn nằm nguyên trong flight payload: đo được ở **byte
  13945** của hồi đáp, trong khi markup sạch trơn. Tức là dữ liệu của đạo hữu vẫn rời khỏi
  server, và server vẫn làm trọn phần việc của trang cho một người sẽ không thấy gì.
- Nên phép chặn thật nằm ở **`redirect()` trong `requireUser()`** — dòng đầu tiên của mọi trang
  có guard, và nó kết thúc hồi đáp trước khi trang kịp dựng xong. Sau khi đổi, dấu vết nội dung
  Auto biến mất khỏi hồi đáp. `MaintenanceGate` ở layout gốc lo phần còn lại: vẽ bảng cho những
  trang KHÔNG có guard (trang chủ, cửa đăng nhập, trang bái sư) và vẽ dải nhắc cho ai đi qua được.
- **Hai ngoại lệ, và chúng là ĐIỀU KIỆN để chế độ bế quan còn tắt được** — không phải nương tay:
  - **Bậc trị sự đi qua tự do** (kèm dải nhắc mỏng trên đầu trang). Công tắc tắt bảo trì nằm
    TRONG trang Tông Môn của họ; dựng bảng chắn trước mặt họ là khoá trái căn phòng chứa chìa
    khoá của chính nó — đúng loại lỗi mà `permissions.ts` sinh ra để phòng.
  - **Khách chưa đăng nhập cũng đi qua.** Cửa đăng nhập là đường DUY NHẤT để một trưởng môn vừa
    hết phiên quay lại được với công tắc ấy. Khách vốn đã không vào được trang nào của thành
    viên nên chỗ này không mở thêm cửa nào — chỉ giữ cửa vào.
- **Hai đường đã thử và KHÔNG dùng được**, ghi ra để người sau khỏi đi lại:
  - *Proxy gắn đường dẫn vào header rồi layout đọc ra* (để layout tự `redirect()` mà không đẩy
    chính trang bế quan vào vòng lặp): `NextResponse.next({ request: { headers } })` **không**
    chuyển được header tới lượt dựng RSC trong Next 16.2 — đo trên cả `next dev` lẫn `next
    start`, proxy vẫn chạy (chuyển hướng khách khỏi `/dashboard` vẫn đúng) mà header không bao
    giờ tới. Vì thế cửa ở layout không biết mình đang ở đâu, và vì thế nó không tự chuyển hướng.
  - *`router.replace()` khi cửa mở lại*: nó đổi URL và đổi cả tiêu đề tab, mà **bảng chắn vẫn
    nằm nguyên trên màn hình** — Next TÁI DÙNG layout khi điều hướng phía client, chỉ tải lại
    đoạn trang đã đổi. Chỉ `router.refresh()` dựng lại được layout. Cũng chính vì lẽ đó mà
    `/be-quan` phải tự mang bảng chắn trong trang, cho đường vào bằng điều hướng client.
- **Nhịp soát `/api/maintenance` thay đường SSE cũ**: 10 giây khi đang bế quan, 60 giây khi mở,
  và **nghỉ hẳn khi tab bị ẩn** (tab bỏ quên cả ngày là cái tốn nhiều lượt gọi nhất mà không ai
  nhìn kết quả); quay lại tab thì hỏi ngay. Cờ bế quan vì thế rời khỏi payload của Auto — một
  đường push riêng cho đúng trang mà môn đồ không vào được nữa là đường không còn ai đi.
- `MaintenanceOverlay.tsx` của Auto bị xoá, cùng nhánh `maintenance` trong payload SSE và
  context của nó. Đồng hồ đếm ngược giữ nguyên luật cũ: quá hẹn thì nói「sắp xong」và ghim thanh
  ở 100%, tuyệt đối không đếm số âm.
- Giá phải trả, nói thẳng: **một câu hỏi `app_settings` cho mỗi lượt vẽ trang**, dùng chung giữa
  cửa và guard nhờ `cache()` của React. Phép đọc cấu hình đi TRƯỚC và cắt mạch khi cửa đang mở,
  nên đường đi thường ngày không thêm lượt đọc `users` nào.
- `npm run verify:maintenance` thêm mục kiểm phép quyết định thuần cho cả bốn vai, khách chưa
  đăng nhập, và một vai lạ không được nhận vơ quyền trị sự.

## 0.46.0 — thêm Thái thượng trưởng lão và Chưởng môn, cùng bốn tag bấm một cái là xong

- **Hai vai mới, quyền NGANG Trưởng môn**: `thai-thuong-truong-lao` và `chuong-mon`. Ba vai ấy
  giờ khác nhau ở danh xưng chứ không ở quyền — cùng duyệt môn đồ, cùng không đụng được người
  mang vai.
- Hệ quả đáng nói nhất, và nó KHÔNG hiển nhiên: **một Chưởng môn không sửa/xoá được một Chưởng
  môn khác**, cũng không đụng được Trưởng môn. Nghe vô lý cho tới khi nhớ ra vì sao vai Gia chủ
  tồn tại (0.43.0): hai người ngang quyền hạ được nhau thì cả bậc ấy chỉ an toàn tới lúc có
  người đổi ý. Thêm vai mới không phải là lý do để mở lại đúng cái lỗ hổng ấy.
- Vì「ngang admin」đi qua đúng một hàm `isAdminUser`, hai vai mới **thừa hưởng trọn gói mọi thứ
  admin có**: vào được trang Tông Môn, hiện ✦ trong Phòng Chat, và tắt được `capCheck` Mê Cung.
  Cái cuối là một luật GAME chứ không phải UI — ghi ra đây vì nó là thứ dễ quên nhất khi thêm
  một vai.
- **Không có migration nào.** `users.roles` là `text[]`, nên vai mới chỉ là giá trị mới; đây
  cũng là lý do mã vai giữ nguyên tiếng Việt không dấu thay vì đổi `gia-chu` → `owner` như dự
  tính ban đầu. Đổi mã là di dân dữ liệu, và giữa migrate với deploy sẽ có một cửa sổ Gia chủ
  mang mã cũ trong khi code đã đọc mã mới — tức không còn ai đổi được vai nữa. Một bảng mã đẹp
  hơn không đáng cái giá đó.
- **Tag bày sẵn**: Trưởng lão, Thánh nữ, Thái thượng trưởng lão, Chưởng môn — bấm chip là thêm,
  bấm lại là gỡ, và **vẫn gõ tag tuỳ ý như cũ**. Chip chưa chọn tự khoá khi đã đủ 3 tag, thay
  vì cho bấm rồi mới báo lỗi lúc Lưu.
- **Trần độ dài tag 20 → 24.**「Thái thượng trưởng lão」dài **22 ký tự**: dưới trần cũ, tông môn
  không thể lưu nổi cái tag mà chính họ muốn dùng, và lời từ chối thì không nói ra con số nào.
  `verify:permissions` nay soát「mọi tag bày sẵn phải lọt trần」— chính là phép thử sẽ bắt được
  ca này nếu ai đó thêm một tên dài hơn nữa.
- Ô tag chuyển sang cập nhật theo hàm (`setRaw(prev => …)`) và kiểm lại trần NGAY TRONG đó.
  Bắt được bằng phép đo trên trình duyệt thật: ba cú bấm rơi vào cùng một tick React thì cả ba
  cùng đọc một state cũ và chỉ cú cuối sống sót. Thuộc tính `disabled` chỉ chặn ở lượt vẽ.
- **Luật tag dọn sang `validation/tags.ts`, một tệp KHÔNG import gì cả.** Bản đầu để chúng
  trong `validation/user.ts` cho gọn — nhưng tệp ấy import `zod` và dựng schema ở cấp module,
  nên một component `"use client"` nhập một hằng số từ đó là gánh cả zod sang bundle trình
  duyệt. Tách ra là hết.
- Bảng môn đồ **vẽ huy hiệu và ô tick theo dữ liệu** thay vì gõ tay từng vai, nên thêm vai lần
  sau không phải sờ vào bảng nữa. Ba vai bậc trị sự dùng CHUNG màu huy hiệu — cố ý: màu nói về
  hạng quyền, còn chữ đã đủ phân biệt Chưởng môn với Trưởng môn.
- `verify:permissions` quét **trọn 100 ô actor×target** so với một bảng hạng viết tay (cố ý
  không hỏi `isAdminUser`, vì một oracle đi hỏi chính thứ đang bị kiểm thì gật đầu với mọi lỗi
  của nó), và chặn luôn đường「tự hạ xuống Chưởng môn」như một cửa sau để Gia chủ rời ngôi.

## 0.45.0 — mọi đạo hữu đặt được ảnh đại diện

- **Trang Hồ Sơ có mục「Ảnh đại diện」** — chọn một tấm PNG/JPEG/WebP/GIF, và nó hiện ngay cạnh
  tên trong Phòng Chat lẫn trên thanh đầu trang. Bỏ ảnh thì trở về vòng tròn chữ đầu như trước.
  Mở cho MỌI người đã đăng nhập, kể cả người còn trong hàng chờ hay đang bị đình quyền — cùng
  một luật với danh xưng và email ở ngay dưới, vì ảnh là danh tính chứ không phải đặc quyền của
  thành viên đã duyệt.
- **Ảnh được thu nhỏ NGAY TRÊN MÁY người dùng** về hình vuông cạnh 512px trước khi gửi. Một tấm
  từ điện thoại nặng 3–8MB và rộng 4000px, còn vòng tròn nó sẽ nằm trong rộng 34px: gửi nguyên
  bản là trả tiền đường truyền lẫn tiền lưu trữ cho phần không ai từng thấy, và phải nhét một
  thư viện xử lý ảnh vào function — trong khi `canvas` có sẵn trong mọi trình duyệt. Đo được ở
  một lượt kiểm: 800×600 (28,8 KB) → 512×512 WebP (8,1 KB). Cắt VUÔNG vì mọi chỗ hiển thị đều
  là vòng tròn `object-fit: cover`, tức trình duyệt vốn đã cắt giữa đúng thế lúc vẽ.
  - GIF động là ngoại lệ, đi nguyên bản: canvas chỉ vẽ được khung đầu, nên thu nhỏ một GIF động
    là lặng lẽ giết phần động của nó. Đổi lại nó phải tự dưới 2MB.
  - EXIF hướng ảnh được tôn trọng (`imageOrientation: "from-image"`), không thì ảnh dựng đứng
    từ điện thoại vào tới đây là nằm ngang.
- **Kiểu ảnh suy từ BYTES, không từ `file.type` mà client khai.** Bucket media công khai đọc,
  nên nhãn ta ghi lên object chính là nhãn cả thế giới nhận được khi tải nó về — và cái nhãn ấy
  là thứ DUY NHẤT ngăn trình duyệt hiển thị một tệp HTML như trang web trên một tên miền không
  phải của mình. `\x89PNG` thì không khai gian được. Chỉ nhận đúng bốn định dạng; HTML, PDF, BMP
  và cả WAV (`RIFF` nhưng không `WEBP`) đều bị trả về 415.
- **Đổi ảnh xoá ảnh cũ, trong một câu lệnh không có khe hở.** `setAvatar` ghi ảnh mới và trả về
  tên object CŨ bằng phép tự-join `from users prev` — ảnh chụp bảng trước khi ghi. Đọc-rồi-ghi
  thì hai tab cùng đổi ảnh sẽ cùng đọc ra một key cũ, và một trong hai ảnh mới thành object
  không ai trỏ tới, không ai biết để dọn. Thứ tự cũng có chủ ý: bảng trước, bytes sau — ngược
  lại là mọi nơi treo ảnh vỡ, còn theo thứ tự này thì cùng lắm một tệp mồ côi nằm im.
- **Key có hậu tố ngẫu nhiên chứ không phải `avatar/{userId}` cố định**, dù cố định thì khỏi cần
  cột `avatar_key`. Lý do: kho stamp `immutable, max-age=30 ngày` lên mọi object, nên một key
  bất biến nghĩa là trình duyệt còn giữ MẶT CŨ suốt một tháng sau khi đổi.
- **Ảnh KHÔNG bị đóng băng vào tin nhắn**, khác với tên và tag. Cả ba đều là "danh tính lúc
  nói", nhưng đổi ảnh là XOÁ object cũ: một URL đóng băng trong tin cũ sẽ thành ảnh vỡ ngay lần
  đổi đầu tiên, còn một cái tên đóng băng thì chỉ là chuỗi chữ, không hỏng đi được. `/api/chat`
  vì thế trả kèm một bản đồ `userId → URL`; phép tra ấy nằm ở ROUTE chứ không trong chat.ts, để
  tầng MongoDB vẫn không biết gì về Postgres.
- **Trục xuất một đạo hữu giờ quét cả ảnh của họ.** Cấu hình, job và nhật ký đi theo `on delete
  cascade` của schema, nhưng bytes trong OCI thì không có ràng buộc nào biết tới — chúng là thứ
  duy nhất của một thành viên không nằm trong Postgres. Quét theo TIỀN TỐ nên dọn luôn những ảnh
  cũ mà một lần đổi ảnh trước đây có thể đã không xoá được. Quét trượt thì KHÔNG làm lượt trục
  xuất thất bại — người ấy đã rời tông môn thật rồi.
- Vòng tròn danh tính về MỘT bản dùng chung (`components/Avatar.tsx`) cho thanh đầu trang, trang
  Hồ Sơ và sảnh đàm đạo; `initialOf`/`hueOf` thôi nằm riêng trong ChatRoom.tsx. Lớp CSS
  `.chat-avatar` đổi tên thành `.avatar`.
- `npm run verify:avatar` — soi bytes, đặt tên object, vòng đời trong bảng (đặt → đổi → bỏ),
  và vòng đời thật trên kho OCI kể cả phép quét ảnh mồ côi.

## 0.44.3 —「Linh Đài」thành「Auto」

- Nhãn nav, tiêu đề tab và tiêu đề trang của bàn làm việc đổi thành **Auto**.
- Đổi cả những câu văn GỌI TÊN nó, không riêng cái nút: lời chào ở trang đăng nhập
  ("trở lại Auto"), thẻ giới thiệu ngoài trang chủ, lời ở phòng chờ, popup bảo trì, dòng mô
  tả công tắc xét duyệt, và lời nhắc của `db:reset-password`. Đổi mỗi nhãn nav thì phần còn
  lại chỉ người dùng tới một trang không còn tên ấy.
- Giữ nguyên **`"Auto HH3D — Linh Đài Tự Động"`** ở `layout.tsx`: đó là khẩu hiệu của cả
  site chứ không phải tên trang — "Auto Tự Động" thì vô nghĩa. Đây là quyết định có cân
  nhắc, không phải sót.
- CHANGELOG giữ tên cũ như mọi lần: sử sách không viết lại.

## 0.44.2 — chân trang ký tên đạo hữu, không ký tên hoa

- Chân trang đổi từ `© 2026 Bảo Hoa tiên tử` thành **`© 2026 Nam Cung Bình`**. Cái tên cũ vào
  đó từ bản 0.5.x là vì lúc ấy nó đang là chủ đề của cả trang chủ — mưa cánh hoa lấy tên nàng,
  nên chân trang cũng ký theo. Nhưng dòng ấy là dòng **bản quyền**, và bản quyền phải ghi người
  giữ nó, không phải ghi cảm hứng thẩm mỹ của trang.
- Mưa cánh hoa vẫn là **bảo hoa** và trong `page.tsx` / `globals.css` vẫn ghi rõ nguồn gốc cái
  tên ấy — đổi chân trang không phải là xoá xuất xứ của hiệu ứng.

## 0.44.1 — dọn xác hai kho đã đóng

- Kho **Vercel Blob** và **Upstash Redis** đều đã bị xoá khỏi Vercel, nên mọi thứ chỉ còn sống
  vì chúng nay là mã chết: dependency `@vercel/blob` + `@upstash/redis`, và hai script chuyển
  kho `migrateBlobToOci.mts` / `migrateChatToMongo.mts`.
- Giữ lại một script chỉ chạy được với một kho không còn tồn tại là **giữ một cái bẫy**: người
  đọc sau sẽ tưởng còn đường lui, chạy thử, rồi nhận `This store does not exist`.
- `verify:media` bỏ hai nhóm kiểm phép sửa URL — chúng kiểm chính đoạn code vừa xoá. Nhóm còn
  lại (đặt tên, URL công khai, ranh giới cấu hình, vòng đời thật trên OCI) không đổi, và
  `mongodb-memory-server` cũng rời script này vì nó chỉ phục vụ hai nhóm ấy.
- Mục 6 của [deploy/mongodb.md](deploy/mongodb.md) viết lại thành ghi chú lịch sử thay cho
  hướng dẫn chạy một script không còn ở đó.
- Media giờ chỉ còn MỘT nhà: OCI Object Storage (`jarvis-media`). Xem
  [deploy/oracle/README.md](deploy/oracle/README.md).

## 0.44.0 — nút thanh tẩy sảnh đàm đạo: xoá sạch tin VÀ bytes đính kèm, trong một lần bấm

- **Tab Đàm Đạo của trang Tông Môn có thêm thẻ「Thanh Tẩy Sảnh Đàm Đạo」** — xoá toàn bộ tin
  khỏi MongoDB và quét sạch mọi tệp đính kèm khỏi OCI Object Storage. Trước bản này, hạn lưu
  là đường DUY NHẤT để tin biến mất, mà hạn lưu thì tính theo ngày: muốn dọn sạch ngay thì
  phải vào tận Atlas và OCI console mà xoá tay — hai nơi, hai lần đăng nhập, và không có gì
  bảo đảm ai đó nhớ làm nốt nửa thứ hai.
- **Xoá bytes đi theo TIỀN TỐ `chat/`, không theo URL đọc từ tin nhắn.** Hai lý do, và cả hai
  đều từng là lỗ thật:
  - Tệp đã tải lên nhưng người gửi đổi ý không bấm gửi thì KHÔNG tin nào nhắc tới nó — đi
    theo tin nhắn là bỏ chúng nằm lại trả tiền lưu trữ mãi mãi.
  - Tin bị xoá TRƯỚC bytes (cố ý — xem dưới), nên tới lượt quét bytes thì URL đã không còn
    tồn tại để mà đi theo. Tiền tố thì vẫn còn đó, nên một lần quét trượt giữa chừng chỉ cần
    bấm lại là dọn nốt.
- **Thứ tự tin trước, bytes sau là một lựa chọn, không phải tình cờ.** Hỏng nửa chừng là
  chuyện phải tính tới, nên câu hỏi thật là "hỏng nửa nào thì đỡ đau hơn": quét bytes trước
  rồi tin ngã ngựa ⇒ cả sảnh treo đầy ảnh vỡ, ai cũng thấy; xoá tin trước rồi bytes ngã ngựa
  ⇒ vài tệp mồ côi nằm im, không ai thấy, và lần bấm sau dọn nốt.
- **Chỉ Gia chủ mở được cửa này.** Cùng mạch lý lẽ với「thu hồi chỉ của chủ tin」ở 0.43.0: để
  một Trưởng môn xoá trắng lịch sử đàm đạo của cả tông môn thì sảnh chung thành thứ ai cầm
  quyền nấy viết lại. Trưởng môn thường vẫn THẤY thẻ ấy kèm lời giải thích — một cái nút biến
  mất không tự giải thích được chính nó.
- **Phải gõ tay「XOA HET」thì nút mới sáng**, và server soát lại đúng câu ấy. Câu không dấu là
  cố ý: một nút xoá sạch không thể phụ thuộc vào việc bộ gõ tiếng Việt có đang bật hay không.
  Hàng rào này không chống kẻ gian (kẻ gian đã qua được hàng rào vai thì gửi thẳng chuỗi ấy)
  mà chống chính mình lúc bấm nhầm — nhưng nó vẫn phải gác ở server, vì một action xoá sạch
  không nên gọi được bằng một cú POST trống.
- **`npm run verify:chat-purge`** — chạy thật trên một mongod trong tiến trình VÀ trên OCI
  thật. Phép thử quan trọng nhất trong đó: đặt một object NGOÀI tiền tố rồi soát xem nó còn
  nguyên sau lượt quét. Một phép quét rộng hơn ý định sẽ không báo lỗi gì cả — nó chỉ lặng lẽ
  xoá nhiều hơn mức đáng xoá rồi báo thành công.
  - Phép thử ép `MaxKeys=1` để **đường phân trang chạy thật** với ba object thay vì phải dựng
    đủ một nghìn; nhờ vậy biết chắc OCI có trả `NextContinuationToken` dùng được, chứ không
    phải tin rằng nó giống S3.
  - Nó **KHÔNG** chạm vào tiền tố `chat/` của kho đang dùng: tự dựng tiền tố tạm mang dấu thời
    gian rồi quét chính mình. Muốn soi luôn `purgeChatMedia()` thì đặt `CHAT_PURGE_TEST_BUCKET`
    trỏ sang một bucket bỏ đi.
- **Xoá từng object một, KHÔNG dùng `DeleteObjects` (xoá gộp 1000 key).** Lớp tương thích S3
  của OCI không kể lệnh gộp trong danh sách hỗ trợ, còn `DeleteObject` thì đã được
  `verify:media` chạy thật trên kho thật từ 0.41.0. Chậm hơn một chút, đổi lấy việc chắc chắn
  chạy — và tám lệnh chồng nhau lấy lại phần lớn khoảng chênh ấy.

## 0.43.3 —「Nhiệm vụ VIP/Thường」thành「Tài khoản VIP/thường」,「Lư Khai Đàn」thành「Tế đàn auto」

- Hai tab trong Ngọc Giản Cấu Hình đổi nhãn thành **Tài khoản VIP** / **Tài khoản thường** —
  đúng hơn với thứ chúng chia: hai tab ấy chọn theo HẠNG TÀI KHOẢN, không phải theo nhiệm vụ.
- Thẻ điều khiển đổi tiêu đề thành **Tế đàn auto**.
- Đổi luôn mọi chỗ CÒN TRỎ tới tên cũ, không riêng hai dòng trong ảnh: dòng nhật ký của engine
  chỉ người dùng sang "tab Nhiệm vụ Thường", mục hướng dẫn trong HUONG-DAN.md, và các chú
  thích gọi thẻ ấy là "Lư Khai Đàn". Một cái tên đổi nửa vời thì phần còn lại chỉ người đọc
  tới một chỗ không còn tồn tại.
- Dòng nhật ký được viết lại cho khỏi lặp: "…dùng các flow riêng **ở tab cùng tên**" thay vì
  nhắc "Tài khoản thường" hai lần trong một câu.
- **Bản PC không đụng tới**: tab bên ấy vẫn tên「Nhiệm vụ VIP/thường」và các dòng log của nó
  trỏ đúng vào tab của chính nó — sửa một bên sẽ làm bên kia nói sai về giao diện của mình.
  CHANGELOG cũng giữ nguyên tên cũ: sử sách không viết lại.

## 0.43.2 — `dev:session`: xem được trang sau cửa đăng nhập mà không ai gõ mật khẩu

- **`npm run dev:session`** phát một cookie phiên ngắn hạn (30 phút) cho một đạo hữu bất kỳ,
  ký bằng chính `AUTH_SECRET` như `createSession()` — dán vào console trình duyệt là vào được.
  Mọi trang đáng xem đều nằm sau `requireActiveUser()`, nên kiểm chứng bằng mắt luôn vướng
  một bước đăng nhập; đường này gỡ đúng chỗ vướng ấy mà không đụng tới mật khẩu của ai.
- Nó cũng làm được thứ mật khẩu KHÔNG làm nổi: **đóng vai bất kỳ ai mà không cần biết mật
  khẩu của họ**. Muốn kiểm ma trận quyền cho đúng thì phải nhìn cùng một trang bằng mắt Gia
  chủ, mắt Trưởng môn thường và mắt môn đồ — ba người, ba mật khẩu không ai biết.
- Hạn 30 phút là **cố ý**: `AUTH_SECRET` dưới máy chính là secret của production, nên token
  phát ra ở đây dùng được cả trên production. Script không mở thêm cửa nào — ai cầm
  `AUTH_SECRET` thì vốn đã ký được phiên — nhưng nó khiến việc đó tiện, và tiện thì dễ buông
  tay, nên token lỡ lọt ra chỉ sống được ít phút.

## 0.43.1 — script và `next dev` thôi bất đồng về biến môi trường

- **`loadEnv()` đọc CẢ `.env.local` lẫn `.env`**, theo đúng thứ tự ưu tiên của Next (tệp
  trước thắng). Trước đó nó chỉ đọc `.env`, mà `vercel env pull` thì ghi vào `.env.local` —
  nên sau khi kéo biến về, `next dev` thấy đủ kho còn `npm run verify:media` vẫn một mực báo
  「kho chưa khai mở」. Cùng một máy, cùng một lúc, hai câu trả lời trái ngược, và không có gì
  trên màn hình gợi ý vì sao. `MONGODB_URI`, `OCI_*` và `GIPHY_API_KEY` đều chỉ sống ở
  `.env.local` nên cả ba kho cùng dính.
  - Bằng chứng cái bẫy là thật, không phải phòng xa: `verifyRealtimeSse.mts` đã tự vá tay
    bằng một dòng `loadEnv(".env.local")` thừa ra. Nay dọn — sửa ở gốc thì bản vá tay hết việc.
- **`npm run env:pull`** — một lệnh cho việc ấy, thay vì phải nhớ cú pháp `vercel env pull`
  kèm đúng môi trường. Kèm một mục trong README giải thích hai tệp env và vì sao thiếu bước
  này thì hệ thống KHÔNG gãy mà chỉ treo biển「chưa khai mở」 — nghĩa là một máy quên chạy nó
  trông y hệt một máy đã cài đúng.
- **`db:migrate` in ra database nó sắp sửa**, trước khi sửa. Đổi thứ tự nạp env ở trên có
  nghĩa là hai tệp lỡ trỏ hai nơi khác nhau thì cái được chọn không hiện ra ở đâu cả, mà
  migration chạy nhầm database là loại sai lầm không có nút hoàn tác.
  - Bản đầu của chính dòng in ấy **làm rò mật khẩu database** và bị bắt lúc tự soi lại:
    `new URL()` ném TypeError mang nguyên chuỗi kết nối trong thuộc tính `input`, và Node in
    thuộc tính ấy ra khi lỗi không được bắt. Đo thật, thấy mật khẩu trên màn hình. Tệ hơn:
    `neon()` ở ngay dưới cũng viết thẳng `Connection string: <nguyên văn>`. Nên chuỗi hỏng
    giờ bị chặn NGAY tại script với một lời báo không kèm giá trị — đã đo lại: 0 lần rò.

## 0.43.0 — vai Gia chủ, thu hồi chỉ của chủ tin, tag trang trí, và「linh sứ」thành「khôi lỗi」

- **VÁ LỖ HỔNG: thu hồi tin của người khác.** Trước bản này admin thu hồi được tin của BẤT KỲ
  ai — và tệ hơn, có một phép thử bảo chứng điều đó như một tính năng. "Thu hồi" nghĩa là TÔI
  rút lời TÔI; để người khác rút được lời của bạn thì lịch sử đàm đạo thành thứ ai cầm quyền
  nấy viết lại. Giờ quyền sở hữu nằm NGAY TRONG bộ lọc của câu update (`userId: viewer.id`,
  không nhánh, không tham số role) — admin lẫn Gia chủ đều bị từ chối như nhau, và phép thử
  đảo chiều: nó gác việc admin KHÔNG thu hồi được, kèm kiểm tin còn nguyên vẹn sau cú hụt.
- **Vai mới「Gia chủ」(gia-chu) — và lý do nó phải tồn tại**: các Trưởng môn ngang quyền sửa
  role hay trục xuất được LẪN NHAU, nghĩa là admin nào cũng chỉ an toàn cho tới khi một admin
  khác đổi ý. Giờ: chỉ Gia chủ sửa/xoá được người mang vai; Trưởng môn quản môn đồ thường
  thôi — và "không đụng được admin khác" bao trùm CẢ đổi trạng thái lẫn sửa hồ sơ, vì đình
  quyền một admin cũng chính là vô hiệu hoá họ, chỉ là bằng cửa khác. Đổi VAI (kể cả thăng
  môn đồ lên admin) là đặc quyền của riêng Gia chủ.
- **Một người giữ được NHIỀU vai**: cột `role` enum đơn thay bằng mảng `roles` (migration
  0011). Mảng rỗng = môn đồ thường; Gia chủ nghiễm nhiên có mọi quyền Trưởng môn. Cột cũ
  GIỮ LẠI một nhịp deploy (ghi gương, không đọc) — migrate chạy trước deploy, drop ngay là
  bản đang phục vụ 500 trong cửa sổ ấy. Bootstrap: admin LÂU ĐỜI NHẤT nhận gia-chu.
- **Chống khoá cửa**: Gia chủ cuối cùng không xoá được và không tự rời ngôi được — chỉ
  Gia chủ đổi được vai, nên khoảnh khắc người cuối rời ghế là hệ thống VĨNH VIỄN không còn
  ai đổi vai được nữa. Muốn nghỉ thì truyền ngôi trước.
- **Ma trận quyền là MỘT module thuần** ([permissions.ts](src/lib/auth/permissions.ts)) —
  action nào đụng vào người khác cũng phải đọc lại người ấy từ DB rồi hỏi ma trận, không tin
  role nào do form gửi kèm. `npm run verify:permissions` đóng đinh từng ô, chạy không cần DB.
  Nó cứu bản này một lần trước khi phát hành: checkbox gia-chu của chính Gia chủ bị
  `disabled` để khỏi tự bỏ — mà checkbox disabled thì trình duyệt KHÔNG GỬI, nên Gia chủ chỉ
  đổi cái tên hiển thị của mình cũng bị chặn oan vì "tự rời ngôi". Vá bằng một hidden input.
- **Tag trang trí cho đạo hữu**: Trưởng môn/Gia chủ ban tối đa 3 tag × 20 ký tự (tab Môn Đồ);
  tag hiện thành huy hiệu cạnh tên trong Phòng Chat, và ĐÓNG BĂNG vào tin lúc gửi — cùng
  triết lý với tên người gửi: huy hiệu tại thời điểm nói trung thực hơn huy hiệu sau này đổi.
  isAdmin lẫn tags đều đọc từ bản ghi thật phía server, body không tự khai được.
- **「Linh sứ」đổi tên thành「khôi lỗi」** (linh sứ tông môn → khôi lỗi tông môn, linh sứ
  máy nhà/túc trực → khôi lỗi máy nhà/túc trực) ở MỌI chữ hiển thị và tài liệu. Định danh
  máy GIỮ NGUYÊN có chủ ý: URL `/linh-su/*` nằm trong script cài của người dùng và setup.sh
  đã nằm sẵn trên VM, service `auto-hh3d-linh-su` đang chạy, `WORKER_ID=tong-mon-linhsu` đã
  ghi trong sổ điểm danh — đổi chúng là làm gãy các bản cài hiện có để đổi lấy một cái tên
  mà máy móc chẳng bao giờ đọc to. CHANGELOG cũ và migration đã áp cũng giữ nguyên: sử sách
  không viết lại.
- **Xoá nút 🀄 khỏi thanh soạn** — khay ba tab mở từ nút 😊, một nút là đủ vào cả ba.

## 0.42.0 — khay chọn ba tab, và bấm ra ngoài thì nó chịu tắt

- **Bấm ra ngoài đóng khay.** Khay emoji/sticker và khay thả cảm xúc trước đây chỉ tắt được
  bằng cách bấm lại đúng cái nút đã mở nó — mở xong rồi đi làm việc khác là nó nằm đấy che
  mất tin. Nghe `pointerdown` ở `document`, và tha những gì mang `data-chat-popup` (thân khay)
  hoặc `data-chat-popup-trigger` (nút mở). Thêm `Escape`.
  - Dùng **thuộc tính** chứ không phải một rừng `ref`: khay cảm xúc mọc TRONG từng bong bóng
    tin, nên số popup bằng số tin đang hiển thị. Một câu `closest()` không quan tâm có bao
    nhiêu cái; một Map ref thì phải dọn tay mỗi lần danh sách tin đổi.
  - Phải tha cả nút mở, nếu không: bấm nút lúc khay đang mở sẽ bị tay này đóng rồi `onClick`
    mở lại ngay — khay không bao giờ tắt được bằng chính nút đã mở nó.
  - `pointerdown` chứ không phải `click`: một cú kéo bắt đầu ngoài khay sẽ không bao giờ sinh
    ra `click` để mà đóng. Nó cũng bao luôn màn cảm ứng.
- **Khay gộp thành BA TAB — STICKER / EMOJI / GIF** ([ChatPicker.tsx](src/app/chat/ChatPicker.tsx)),
  có mục "Gần đây" nhớ qua các phiên, tiêu đề mục dính trên đầu khi cuộn, và dải danh mục dưới
  đáy để nhảy tới từng mục. Theme không đổi một sắc nào.
  - Khay **nổi lên trên** dòng tin thay vì chen vào dòng chảy như trước: mở bảng cũ là cả sảnh
    nhảy một nấc và chỗ đang đọc trôi mất.
  - Neo theo **mép trên của thanh soạn** (`bottom: calc(100% + 6px)`) chứ không theo một con số
    pixel — ô nhập cao dần tới 120px khi xuống dòng, và một khoảng cách cố định sẽ để khay
    trườn lên đè chính nó.
- **Tab GIF tìm thật qua GIPHY.** Khoá API **chỉ sống ở server**: client hỏi qua
  `/api/chat/gif`, không bao giờ thấy khoá — đó là toàn bộ lý do có route đứng giữa thay vì
  gọi thẳng. Chưa đặt `GIPHY_API_KEY` thì tab treo biển "chưa khai mở", emoji và sticker vẫn
  chạy đủ. Gõ tìm có chờ 300ms; GIF gửi đi bằng đường **đính kèm** nên bong bóng vẽ nó bằng
  đúng nhánh `image/*` đã có sẵn, không thêm hình dạng tin nào để mọi chỗ khác phải học.
  - Bản đầu viết cho **Tenor**, đổi sang GIPHY trước khi phát hành vì Tenor thôi phát khoá
    miễn phí. Hợp đồng của service (`gifSearchReady`, `searchGifs`, kiểu `Gif`) giữ nguyên
    từng chữ nên route và khay chọn không đổi một dòng — đúng cái giá của việc nhốt nhà cung
    cấp vào sau một service thay vì gọi thẳng từ component.
  - **"Powered By GIPHY" là BẮT BUỘC** theo điều khoản của họ, không phải trang trí. Nó hiện
    dưới đáy tab GIF mọi lúc API được dùng.
- **GIF ở lại CDN của GIPHY, KHÔNG chép về tàng khố media**: vừa tốn dung lượng trong hạn
  Always Free vốn đã hẹp, vừa chẳng bền hơn bản gốc.
- **`npm run verify:gif` — 7 nhóm**, không tiêu một lượt hạn mức nào (dữ liệu mẫu, cộng một
  `fetch` thay tạm để soi cách gọi). Nó gác đúng chỗ dữ liệu của bên thứ ba đi vào hệ thống:
  - **Tài liệu GIPHY khai `width`/`height`/`size` là number, API thật trả CHUỖI.** Phép thử
    đóng cả hai dạng lại, để lần sau ai "dọn cho gọn" thì nó kêu ngay thay vì để mọi kích cỡ
    lặng lẽ thành NaN.
  - Rendition `preview` của GIPHY là **MP4**; nhận nhầm nó là ảnh thì bong bóng ra một ô vỡ.
  - **Mọi trần của `attachmentSchema` được vá TỪ ĐÂY** — tên rỗng có đường lui, tên dài cắt
    còn 200, URL quá 2048 bị loại, bản gửi quá 64MB lùi xuống bản nhỏ hơn. Chỗ cuối là một
    lỗi thật bắt được lúc tự soi lại: để nguyên thì một GIF quá khổ làm cả TIN bị từ chối
    400, mà người gửi chỉ thấy "có trắc trở".
  - `q` của GIPHY chặn **50 ký tự** — cắt ở service, không để API trả lỗi vì người ta dán cả
    câu vào ô tìm.
  - GIPHY trả **HTTP 200 kèm `meta.status` hỏng** (hay gặp: 403 khoá sai). Không soi chỗ ấy
    thì lỗi khoá hiện ra thành "không có GIF nào khớp" — một lời nói dối êm ái dẫn người đi
    sửa nhầm chỗ.
- **Khung sảnh rộng thêm 25%** — `max-w-3xl` (48rem) → `max-w-[60rem]`.

## 0.41.1 —「Nghị Sự Đường」đổi tên thành「Phòng Chat」

- **Đổi ở MỌI chỗ hiển thị, không chỉ nút được chỉ**: thanh điều hướng, tiêu đề tab trình
  duyệt (`metadata.title`), tiêu đề trang, và mục cấu hình bên Tông Môn. Đổi mỗi cái nút thì
  bấm「Phòng Chat」lại rơi vào một trang đề「Nghị Sự Đường」— nửa vời còn khó hiểu hơn tên cũ.
- Hai tài liệu người dùng đọc ([HUONG-DAN.md](HUONG-DAN.md), [deploy/mongodb.md](deploy/mongodb.md))
  đổi theo. CHANGELOG thì **không** — các mục cũ là lịch sử, và 0.25.1 kể đúng chuyện sảnh này
  từng mang tên「Tụ Nghĩa Sảnh」; sửa lại thành tên hôm nay là bôi xoá chính cái vết ấy.

## 0.41.0 — file đính kèm dọn nhà sang OCI Object Storage

- **Kho media chuyển từ Vercel Blob sang OCI Object Storage** (bucket `jarvis-media`,
  eu-frankfurt-1). Lý do trần tục: tông môn **đã** có tài khoản OCI nuôi linh sứ, và dung
  lượng ở đó nằm trong hạn Always Free — trong khi Vercel Blob tính tiền riêng theo GB lưu và
  GB tải. Gộp về một nhà cũng bớt được một nhà cung cấp phải canh hạn mức.
- **Nói qua lớp tương thích S3, không qua SDK riêng của OCI.** `@aws-sdk/client-s3` đã được cả
  thế giới soi từng đường ký request; cái giá phải trả chỉ là một biến endpoint, rẻ hơn nhiều
  so với tự ký theo chuẩn riêng của OCI (RSA-SHA256 trên chuỗi header) chỉ để tải một tấm ảnh.
- **GHI qua endpoint S3, ĐỌC bằng URL gốc của OCI** trên bucket `ObjectReadWithoutList` — ai có
  URL thì đọc được, không ai liệt kê được bucket. Cố ý **không** dùng Pre-Authenticated Request:
  PAR có hạn, mà URL thì nằm trong database vĩnh viễn — một hạn dùng âm thầm hết là cả album
  ảnh cũ chết theo.
- **Hai cái bẫy của lớp tương thích S3**, cả hai đều làm mọi lần tải lên chết mà lời báo lỗi
  không chỉ về đúng chỗ:
  1. OCI chỉ hiểu địa chỉ **path-style**, không hiểu virtual-host style mà SDK mặc định dùng.
  2. Từ v3.729 SDK **tự gắn** `x-amz-checksum-crc32` vào mọi PutObject, mà OCI **từ chối** header
     ấy. Phải tắt bằng `requestChecksumCalculation: "WHEN_REQUIRED"`.
- **Trần dung lượng là quota cấp tenancy, không phải thuộc tính của bucket** — bucket OCI co
  giãn, không có dung lượng để đặt. Chính sách `jarvis-object-storage-always-free` đặt trần
  **19 GiB**, dưới hạn Always Free 20 GiB. Cố ý đặt ở **tenancy** chứ không ở compartment con:
  hạn 20 GiB là hạn của cả tenancy, nên quota bó trong compartment con không thật sự chặn được.
- **`npm run verify:media` — 6 nhóm**, trong đó vòng đời thật chạy trên bucket thật (tải lên →
  tải về bằng HTTPS công khai, không mang chữ ký → so từng byte → xoá). Thiếu `OCI_*` thì phần
  ấy bị bỏ qua và bản kê **nói rõ là đã bỏ qua** — một phép thử im lặng không chạy mà trông như
  đã xanh là cách nhanh nhất để tin vào một kho chưa từng được chạm tới.
- **Một lỗi của chính bản này bị phép thử bắt**: đường lui cho tên file rác từng áp lên cả
  chuỗi *sau khi đã ghép đuôi*, nên `"???.png"` rửa xong thành `_.png` — chuỗi ấy CÓ chữ (trong
  đuôi "png") nên đường lui không kích hoạt và tên file rút còn đúng một dấu gạch dưới. Đường
  lui phải áp lên phần tên **sau khi tách đuôi**.
- **Chuyển kho**: [scripts/migrateBlobToOci.mts](scripts/migrateBlobToOci.mts) chép bytes giữ
  nguyên tên object rồi mới sửa URL trong `chat_messages` — không bao giờ trỏ tin vào một object
  chưa tồn tại. Chỉ đọc từ Vercel Blob, không xoá gì bên đó. Thực tế chuyển 3 object (1.17MB),
  và **0 tin nào trỏ tới chúng** — chúng là file mồ côi từ lần thử tính năng hôm 07/08.
- Cách dựng và vận hành: [deploy/oracle/README.md](deploy/oracle/README.md), nay gom cả truy cập
  tài khoản OCI, phát hành linh sứ tông môn, lẫn tàng khố media vào một chỗ.

## 0.40.0 — tin đàm đạo dọn nhà sang MongoDB

- **Kho tin chuyển từ Upstash Redis sang MongoDB.** Hợp đồng công khai của `chat.ts` giữ
  nguyên từng chữ, nên `/api/chat` và `/api/cron` không đổi một dòng nào.
- **Mô hình document xoá được HAI thứ chắp vá mà key-value bắt phải có** — đây mới là lý do
  đổi, không phải đổi cho khác:
  1. Cảm xúc từng sống trong một HASH riêng `chat:react:{id}`, field ghép bằng một **dấu
     phân cách tự chế** `U+0001` (vì ':' và '-' đều cắt sai: userId là UUID, emoji thì đủ
     trò ZWJ). Giờ chúng là mảng con ngay trong tin, `$pull`/`$addToSet` nguyên tử.
  2. Mục lục thời gian từng là một ZSET song song `chat:index` — mỗi lần ghi hay xoá phải
     nhớ đụng vào **hai** chỗ. Giờ chỉ còn một index trên `createdAt`.
  Kết quả đo được: xoá một tin là xoá một document (cảm xúc chết theo, không còn key thứ hai
  để quên), và một trang tin là **một câu find** thay cho pipeline 2N lệnh.
- **Sửa và thu hồi thành nguyên tử.** Bản Redis phải đọc-rồi-ghi, để hở một khe giữa hai
  lượt đi; giờ quyền sở hữu nằm TRONG bộ lọc của câu update — hoặc trúng đúng tin của mình,
  hoặc không trúng gì.
- **Hạn lưu CỐ Ý không dùng TTL index của Mongo**: số ngày là thứ tông chủ đổi lúc chạy, mà
  `expireAfterSeconds` nằm trong định nghĩa index — đổi nó phải `collMod`. Một câu xoá theo
  khoảng đọc thẳng cấu hình hiện hành, đổi số là ăn ngay.
- **`chat_typing` không thể phình**: `_id` = userId nên số dòng bị chặn trên bởi số thành
  viên. Nhờ vậy bỏ luôn lượt dọn rác mà bản Redis phải chạy kèm MỖI nhịp poll 2,5 giây của
  MỖI người; TTL 60s làm lưới cuối.
- **Ranh giới lỗi giữ nguyên và được nói rõ**: *thiếu cấu hình* là「chưa khai mở」(503, sảnh
  treo biển tử tế); *có cấu hình mà kết nối hỏng* thì để lỗi nổ kèm nguyên văn — báo「chưa
  khai mở」cho một kho đang hỏng là dán nhãn sai lên sự cố và giấu mất manh mối duy nhất.
- **Một lỗi thiết kế của chính bản này bị bắt bằng cách trả giá 2 lần chạy 600 giây**: pool
  Mongo cache toàn cục (đúng cho web) khiến MỌI script treo mãi không thoát, và stdout ghi
  ra file thì đệm lại nên nhìn như treo từ dòng đầu. Thêm `closeChatStore()` cho tiến trình
  có điểm kết thúc; web function không bao giờ gọi.
- **`npm run verify:chat` — 11 nhóm phép thử chạy trên một mongod THẬT** (bật trong tiến
  trình, không cần Atlas, không đụng production): gửi/đọc, chặn tin rỗng và tin quá dài, đếm
  cảm xúc theo người và bấm-lại-là-rút, sửa chỉ chủ nhân, trích đoạn trả lời theo nội dung
  mới nhất, thu hồi giữ vết + lột cảm xúc, trưởng môn thu hồi tin người khác, "đang gõ"
  không kể chính mình và mỗi người một dòng, phân trang 50 tin không chồng không hụt, quét
  hạn lưu đúng số, và index tự dựng. Trước bản này `chat.ts` **không có lấy một phép thử
  nào** — đổi cả kho lưu trữ mà không chạy thật thì không có gì để tin.
- **Đã chuyển dữ liệu thật:** `scripts/migrateChatToMongo.mts` chỉ đọc Redis (kho cũ nguyên
  vẹn làm bản lui), upsert theo `_id` nên chạy lại bao nhiêu lần cũng một kết quả — chạy lần
  hai cho đúng `0 tin mới / 3 giữ nguyên`. Ba tin ấy đều là bia mộ đã thu hồi từ 02/08.
- Hướng dẫn dựng kho: [deploy/mongodb.md](deploy/mongodb.md).

---

## 0.39.3 — công tắc xét duyệt lên chung hàng với nút thu nhận

- **Tab Môn Đồ có một thanh công cụ**: công tắc「Xét duyệt thành viên mới」bên trái, nút
  「+ Thu nhận đạo hữu mới」bên phải, ngang hàng nhau. Trước đây công tắc là một thẻ riêng
  chiếm trọn bề ngang, nằm chồng lên trên cái nút.
- **Công tắc dựng lại thành cụm điều khiển, không còn là thẻ có tiêu đề** — một thẻ mang h2
  thì không thể ngang hàng với một cái nút. Tiêu đề「Môn Quy — Cổng Bái Sư」và dòng dẫn nhập
  bỏ đi vì TRÙNG NGHĨA chứ không phải vì thiếu chỗ: nhãn ô tick đã nói đúng việc nó làm, còn
  dòng trạng thái ngay dưới nói cụ thể hơn cả dòng dẫn nhập — nó kể tình trạng đang có thật.
  Dòng trạng thái và cảnh báo hàng chờ giữ nguyên, không mất chữ nào.
- **Panel thu nhận khi mở ra chiếm trọn dòng riêng** (`w-full`): lúc gập nó chỉ là một cái
  nút nên nằm chung hàng là vừa, nhưng lúc mở ra là cả một biểu mẫu — không có ràng buộc ấy
  thì nó bị bóp cạnh công tắc.
- Đo trên trình duyệt ở hai trạng thái (đang bật / đang tắt còn 3 người chờ): **lệch tâm dọc
  0px** giữa ô tick, nút「Lưu Môn Quy」và nút「+ Thu nhận đạo hữu mới」; mở panel thì thẻ rộng
  đúng bằng cả hàng và tụt xuống dòng dưới; ở 375px thanh công cụ tự xuống dòng và không góp
  một pixel nào vào cuộn ngang (phần cuộn ấy vẫn đúng bằng bề rộng tranh nền — tính năng pan
  của 0.33.2).
- **Bắt được một lỗ hổng trong cách tôi tự kiểm**: sau khi xoá route thử, `.next/dev/types`
  còn tham chiếu nó nên `next build` hỏng ở bước type-check — mà những lượt trước tôi đọc kết
  quả build bằng `grep` nên một lần hỏng như thế có thể lọt. Lần này dọn `.next` rồi chạy lại
  và đọc ĐÚNG mã thoát: tsc 0, build 0. (Các bản deploy trước không bị ảnh hưởng: chúng dựng
  từ `git archive` ra thư mục trắng, không có `.next` cũ.)

---

## 0.39.2 — trả lại nguyên văn ba thẻ giới thiệu

- **Hoàn nguyên bản viết lại ở 0.39.1.** Tông chủ muốn giữ nguyên giọng cũ; việc cần làm chỉ
  là bỏ dòng「Chỉ dành cho thành viên Lạc Vân Tông」, không phải sửa văn phong. Bản 0.39.1 đi
  quá phạm vi được giao, và mục này giữ lại để lần sau không ai lặp lại.
- Ba tiêu đề và ba đoạn thân về đúng nguyên văn — lấy thẳng từ commit `8a03905` bằng
  `git show` chứ không gõ tay: văn bản có dấu tiếng Việt và gạch ngang dài, gõ lại là mở
  đường cho một sai khác không ai nhìn ra.
- **Giữ lại đúng hai thứ của 0.39.1**: dòng badge đã xoá, và nhánh render `badge` cũng xoá
  theo — không thẻ nào còn mang badge thì nhánh ấy là mã chết. Diff so với `8a03905` được
  đối chiếu và đúng bằng hai khối ấy, không sót một chữ nào của văn bản cũ.
- Đo lại trên trình duyệt: ba tiêu đề gốc trở lại, ba thẻ cùng cao 158px, mỗi thẻ một đoạn,
  không còn chữ「Lạc Vân Tông」ở bất kỳ đâu trong `src/`.

---

## 0.39.1 — ba thẻ giới thiệu thôi giọng dịch máy

- **Viết lại ba thẻ ở trang chủ.** Bản cũ đọc ra「máy viết」vì bốn tật, và bản mới tránh
  đúng bốn tật ấy: tiêu đề ghép bốn chữ Hán-Việt cho sang (「Tông Môn Nghiêm Cẩn」— không ai
  đặt tên mục như vậy); cụm「ngôn ngữ nhân tộc」dịch sát từ *human language* mà tiếng Việt
  không có; cả ba thẻ dùng chung một nhịp câu dài nối bằng dấu gạch ngang; và động từ tiếng
  Anh chen giữa câu (「Mọi lượt chạy log bằng…」).
- **Giữ nguyên chất tu tiên.** Linh Đài, khai đàn, đạo hữu, huyền tinh là tiếng nói của
  chính sản phẩm, không phải thứ trang trí bỏ đi được. Thứ bỏ đi chỉ là giọng dịch máy.
- **Thẻ giữa thôi hứa「phải được duyệt mới vào」.** Từ 0.33.0 trưởng môn tắt được bước xét
  duyệt, nên một lời hứa cứng ở trang chủ sẽ sai đúng vào ngày họ tắt nó — cùng loại lỗi mà
  trang bái sư đã phải sửa ở 0.33.0. Câu mới đúng ở cả hai chiều.
- Xoá「Chỉ dành cho thành viên Lạc Vân Tông」, và xoá luôn nhánh render `badge` — không còn
  thẻ nào mang badge thì nhánh ấy là mã chết.
- Xoá dòng mô tả dưới hai ô lời nhắn Mê Cung ở Linh Đài.
- Đo lại trên trình duyệt: ba thẻ cùng cao 181px (grid stretch nên bỏ badge không làm thẻ
  giữa hụt xuống), mỗi thẻ đúng một đoạn, không còn vệt vàng của badge; mobile 375px nội
  dung không tràn — phần cuộn ngang vẫn đúng bằng bề rộng tranh nền, tức tính năng pan của
  0.33.2 chứ không phải hồi quy.

---

## 0.39.0 — Mê Cung biết nhắn vào Trò Chuyện Đội (schema 51)

- **Hai lời nhắn cấu hình được cho Mê Cung**, đọc từ recording 08/08 (`me-cung-20260808-104700`,
  kèm ghi chú của tông chủ ngay trong video:「cần thêm config send/chat」): một câu lúc mở
  phòng, một câu khi trận mở màn. Rỗng = không nhắn. Áp cho cả hai twin.
- **Không có màn mở/đóng panel nào để hỏng.** Recording cho thấy người thật phải bấm nút
  tròn mở「Trò Chuyện Đội」rồi gõ — nhưng DOM cho thấy `#mc-chat-input` nằm sẵn trong trang
  dù panel đóng, và `sendChatMsg()` là hàm toàn cục của chính site (onclick của nút gửi).
  Automation đặt giá trị bằng native setter + sự kiện `input`, rồi gọi thẳng hàm ấy.
- **Trận chỉ nhắn MỘT lần cho cả lượt ghé** — đúng như recording, không phải mỗi trận một
  câu: cờ `window.__jvzChatFightSent` chặn các vòng sau, và navigate của lượt ghé kế nạp
  trang mới nên cờ tự sạch. Widget chưa sẵn sàng thì KHÔNG đặt cờ — trận sau còn được thử.
  Cả hai bước đều `optional`: chat là phụ trợ, lỡ hụt không được phép hỏng lượt Mê Cung.
- **`sanitizeChatMessage` ở biên config, và nó không phải trang trí.** Lời nhắn được nhúng
  vào MỘT LITERAL trong nguồn bước `evaluateJavaScript` bằng phép thay chuỗi trần, nên nháy
  đơn/kép, backslash, backtick, ký tự điều khiển đều là đường thoát khỏi literal — nhẹ thì
  vỡ script mất lời nhắn, nặng thì lời nhắn TRỞ THÀNH script. Loại tại một nơi thay vì
  escape rải rác; trần 200 ký tự đúng `maxlength` của ô nhập trên site.
- **Hồ sơ bump schema 50 → 51**; đồng bộ với desktop 1.50.0 (bên đó hồ sơ đã lưu bị thay ở
  lần mở đầu tiên — cần bật lại nhiệm vụ và chọn lại tuỳ chọn).
- **Smoke 216 → 224.** Sanitize được ghim (nháy các loại biến mất, cắt đúng 200), cả hai
  twin cùng nhận lời nhắn, và bốn ca chạy THẬT trên fixture giả widget — chạy đúng bước
  trong hồ sơ chứ không chép script vào test (chép là hai bản lệch nhau ngày ai đó sửa một
  bên): gửi nguyên vẹn tới `sendChatMsg`; rỗng thì im lặng; bước trận chạy 3 lần chỉ gửi 1
  tin; widget vắng mặt thì lặng lẽ bỏ qua, lượt vẫn thuận.

---

## 0.38.0 — Hàng Đợi nói rõ người khác đang làm nhiệm vụ nào

- **Tên nhiệm vụ đang chạy giờ hiện trên MỌI dòng của Hàng Đợi Công Việc**, không riêng dòng
  của mình. Trước đây dòng người khác chỉ có「9/11 nhiệm vụ」.
- **Đây là một ranh giới riêng tư được DỊCH CÓ CHỦ Ý, không phải một chỗ rò rỉ** — và nó
  được ghi lại đúng như vậy trong `queue.ts`. Luật cũ để tên nhiệm vụ bên phía「KHÔNG BAO
  GIỜ」với lập luận: con số trả lời đúng câu hỏi trang này sinh ra để trả lời (ghế linh sứ
  kia sắp trống chưa) mà không hé lộ ai bật nhiệm vụ nào. Lập luận ấy vẫn đúng về logic; thứ
  đổi là điều tông môn MUỐN thấy. Người sau đọc mã nguồn sẽ thấy cả hai vế.
- **Cái được lộ hẹp hơn「cấu hình nhiệm vụ」** — thứ vẫn nằm bên phía không bao giờ: đây là
  các nhiệm vụ đang chạy NGAY LÚC NÀY của vòng hiện tại, không phải danh sách đã bật trong
  ngọc giản, và nó biến mất ngay khi vòng chạy xong. Những ranh giới KHÔNG đổi phía vẫn
  nguyên: tên chủ nhân còn che 2/3, tên tài khoản game và id linh sứ riêng vẫn chỉ mình thấy.
- **Sửa đúng một nơi, vì phép cắt vốn đặt ở chỗ hẹp nhất.** `readProgress` là cửa duy nhất
  mọi đường đọc hàng đợi đi qua, nên giao diện không phải đổi một dòng logic nào — chỉ đổi
  mấy chú thích đang mô tả luật cũ.
- **Tham số `mine` bị bỏ hẳn** khỏi `readProgress` thay vì để lại và luôn truyền `true`: một
  tham số riêng tư không còn ai đọc là cái bẫy mời người sau tin rằng vẫn còn phép cắt.
- **Thêm trần ở đường đọc** (12 tên, mỗi tên ≤60 ký tự). Zod của /api/worker vẫn là lớp canh
  thật ở đường ghi; trần này có vì từ hôm nay chuỗi ấy đi thẳng lên màn hình của CẢ tông môn,
  nên một dòng jsonb méo mó (bản cũ để lại, hay sửa tay) làm hỏng trang của tất cả chứ không
  của riêng ai. Hai con số rộng gấp nhiều lần dữ liệu thật (tối đa 8 tab, tên dài nhất ~30
  ký tự) nên không bao giờ chạm vào một hàng đợi lành lặn.
- **Smoke 215 → 216**, và ba phép ghim luật cũ được viết lại thành ghim luật mới, cộng hai
  phép mới cho trần đọc. Đã dựng thật giao diện trên một route tạm với dòng của người khác:
  hiện「Mê Cung · Vấn Đáp」cho dòng đang chạy,「đang chuẩn bị…」cho dòng vừa mở trình duyệt,
  và tên chủ nhân vẫn che. Route tạm đã xoá trước khi commit.
- Không đụng engine → **không cần cài lại linh sứ**; `queue.ts` không nằm trong gói linh sứ.

---

## 0.37.0 — trang chưa dựng xong thì tải lại và chạy lại, tối đa 3 lượt

- **Nhiệm vụ gục vì「Trang chưa dựng xong sau Ns」giờ được chạy lại từ đầu, tối đa 3 lượt.**
  Trước đây một lần trang vẽ hụt là mất trọn nhiệm vụ ấy cho cả vòng chạy.
- **Chạy lại CẢ nhiệm vụ, không chỉ bước hỏng — và đây là quyết định đáng kể nhất.** Nghe thì
  「tải lại trang rồi thử lại bước ấy」có vẻ đúng nghĩa đen hơn, nhưng nó SAI với chính ca đã
  báo: Hỷ Sự Đường trượt `#blessing-default-options`, mà phần tử đó nằm trong MODAL vừa được
  bước liền trước mở ra. Tải lại trang là modal biến mất, nên thử lại đúng bước ấy sẽ hỏng
  chắc chắn ba lần liền và tốn thêm ba lần thời gian chờ. Kiểm tra hồ sơ cho thấy **mọi**
  nhiệm vụ customSteps đều mở màn bằng `navigate` tới trang của chính nó, nên「chạy lại nhiệm
  vụ」ĐÃ LÀ「tải lại trang」— cộng thêm việc dựng lại đủ trạng thái mà bước hỏng cần.
- **Chỉ `waitForSelector`, KHÔNG phải `waitForCondition`.** Hai thứ nghe giống nhau nhưng hỏi
  hai câu khác nhau: một cái hỏi「trang vẽ xong chưa」(thử lại vô hại), cái kia hỏi「chuyện đó
  xảy ra chưa」— và bước bằng-chứng-đòn-đánh của Hoang Vực chính là loại thứ hai. Chạy lại nó
  nghĩa là đánh boss thêm lần nữa, đốt một lượt trong ngày của đạo hữu.
- **Rủi ro làm lại tác dụng phụ đã được ĐO, không phỏng đoán.** Rà toàn hồ sơ tìm những
  `waitForSelector` bắt buộc đứng sau một bước gây tác dụng phụ: chỉ có **đúng một** nhiệm vụ
  — Hỷ Sự Đường, chính cái đã báo lỗi — và nó có sẵn hai chốt `stopIf`(「không có tiệc cưới
  nào」/「đã chúc phúc hết」) cùng một `until`, cộng trạng thái site giữ phía server. Không
  nhiệm vụ nào khác có thể làm lại một hành động.
- **Nhận diện bằng cờ trên `state`, không dò chữ trong thông điệp lỗi.** `repeat` bọc lỗi
  thành「repeat vòng 3: …」nên phép so chuỗi sẽ phải đoán qua nhiều lớp và sẽ chết lặng ngày
  ai đó sửa lời văn; `state` là cùng một object đi xuyên mọi tầng repeat.
- Bước tuỳ chọn trượt **không** châm ngòi chạy lại; **Thu Đàn** vẫn xuyên thẳng qua vòng thử
  lại (một vòng lặp nuốt tín hiệu dừng là cách biến nút Thu Đàn thành nút gợi ý); mỗi lượt
  dựng `state` MỚI để kết quả cuối không kể chuyện của một lượt đã chết.
- Mỗi lần thử lại ghi một dòng **info** — đó là thứ giải thích vì sao một nhiệm vụ tốn gấp
  đôi, gấp ba thời gian.
- **Smoke 211 → 215**, với máy chủ giả mọc thêm một trang「chậm dựng」đếm số lượt tải THẬT.
  Hai ca đối chứng đều được chứng minh có răng: gỡ ngòi thử lại thì hai phép đầu hỏng, còn
  nới sang cả `waitForCondition` thì đúng phép canh Hoang Vực hỏng.

---

## 0.36.1 — bớt chữ trên các thẻ cấu hình

- Bỏ năm đoạn văn giải thích dài trên giao diện: dòng dẫn nhập của Bế Quan Trùng Tu, Tên Miền
  Game và Nghị Sự Đường; hộp cảnh báo cookie trong Tên Miền Game; và dòng mô tả dưới ô「Chạy
  song song các nhiệm vụ」ở Linh Đài. Các thẻ cấu hình giờ giữ đúng phần thao tác.
- **Giữ lại các dòng gợi ý ngắn gắn với ô nhập** (1–365 ngày, cách gõ tên miền, ý nghĩa mốc
  đếm ngược) — chúng trả lời câu hỏi「gõ gì vào đây」, khác hẳn văn giải thích nền tảng.
- Lời nhắc「đổi tên miền là mọi cookie đã lưu chết theo」vẫn còn nguyên ở hai chỗ nó thật sự
  cần: thông báo sau khi lưu, và dòng lỗi chính vòng chạy nói ra khi phiên không dùng được.
- Sửa kèm hai chỗ mà việc xoá chữ làm hỏng bố cục, và cả hai đều được ĐO chứ không đoán:
  tiêu đề ba thẻ lên `mb-5` để không còn khoảng mồ côi (đo được: cả ba cách nhau đúng 20px
  như nhau), và nhãn「Chạy song song」chuyển sang canh giữa vì `items-start` + `mt-0.5` vốn
  sinh ra để giữ ô tick thẳng hàng với DÒNG ĐẦU của một nhãn nhiều dòng — không còn dòng nào
  để canh thì nó thành lệch (đo lại sau khi sửa: lệch tâm 0px).

---

## 0.36.0 — cổng sẵn sàng thôi nói dối, và tên miền game thành cấu hình chạy được

Sự cố 07/08: chín nhiệm vụ liên tiếp báo `Trang chưa dựng xong sau 25s`, mỗi vòng bốn phút
đỏ rực, nửa tiếng một lần, và nhật ký không một lần nhắc tới nguyên nhân. Truy ra hai tầng.

- **Nguyên nhân ngoài đời: site dời tên miền.** `hoathinh3d.am` 301 sang `hoathinh3d.one`.
  Cookie gắn chặt vào tên miền nên KHÔNG đi theo cú nhảy — tên miền mới nhìn linh sứ như
  khách lạ. Đo được: các vòng chạy sạch tới 11:22, hỏng từ ~11:25, và bản 0.35.0 đã sống
  yên 15 tiếng trước đó nên không phải thủ phạm.
- **Nguyên nhân trong nhà, và là cái đáng xấu hổ: cổng sẵn sàng tuyên bố một điều nó chưa
  hề chứng minh.** `readinessProbe` trả `loggedIn: null` khi trang không phát tín hiệu về
  PHÍA NÀO — không dấu đã-đăng-nhập, cũng không form đăng nhập. Gặp `null`, cổng ghi một
  dòng debug (chỉ vào journal, người dùng không thấy) rồi vẫn phát ra dòng XANH
  「Đã vào được trang game — phiên đăng nhập còn hiệu lực」và thả cả vòng vào chín nhiệm vụ.
  Đúng cái mà chú thích của chính hàm ấy nói nó sinh ra để ngăn.
- **Và có tới HAI nhân chứng bị bỏ qua.** Ngay sau cổng, vòng chạy ghé hub poll `.nv-quest`
  20 giây để dò hạng tài khoản. Hub không dựng → vòng lặp hết giờ trong im lặng: nó vừa bỏ
  ra 20 giây CHỨNG MINH hub không dựng, rồi không nói với ai.
- **Cách chữa: nói thật, rồi để nhân chứng tốt hơn phân xử.** `ensureReady` trả thêm
  `loginConfirmed` và chỉ nói câu kia khi đã chứng minh được. Hai nhân chứng cùng câm thì
  DỪNG vòng với thông điệp gọi đúng tên. Phải là PHÉP HỘI, không phải phép tuyển: hub không
  dựng mà phiên vẫn xác nhận được thì đó là site trở chứng, và nhiệm vụ có trang riêng vẫn
  chạy ngon — cắt vòng lúc ấy là phá hoại. Cố ý KHÔNG cứng rắn hoá `null` thành lỗi, vì mấy
  cái dấu kia chỉ là suy đoán: hôm nào site đổi markup của người ĐANG đăng nhập, một phán
  quyết cứng sẽ chặn đứng automation của những tài khoản hoàn toàn lành.
- **Cổng còn tự nhận ra cú 301.** `session.navigate` trả về nơi THẬT SỰ dừng chân, và lệch
  origin nghĩa là site đã dời — thông điệp gọi tên cả hai đầu. Một đêm truy vết thành một
  dòng nhật ký.
- **Tên miền game thành cấu hình chạy được — tab Bảo Trì của trang Tông Môn.** Trước bản này
  mỗi cú dời TLD bắt cả tông môn chờ một lần deploy để sửa ba ký tự. Giờ trưởng môn gõ tên
  miền mới, /api/worker ghép nó vào từng lần phát việc, và mọi linh sứ — VM tông môn lẫn máy
  nhà từng đạo hữu — dùng ngay ở vòng kế: không deploy, không sửa env, không cài lại. Ghép ở
  cửa phát việc chứ không đông lạnh trong snapshot, vì job có thể đã nằm trong hàng chờ từ
  trước khi trưởng môn đổi.
- **Ô nhập nhận mọi cách gõ** (`hoathinh3d.one`, `https://hoathinh3d.one/`, có cả đường dẫn)
  và chuẩn hoá về đúng một origin; giá trị hỏng bị từ chối kèm lý do, giá trị rác trong
  database rơi về hằng số trong mã nguồn thay vì để cả tông môn trỏ vào chuỗi rỗng.
- **Soát cookie lúc dán cũng theo tên miền đang sống.** `parseCookieString` LOẠI cookie
  không thuộc tên miền đang nhắm tới, nên đối chiếu với tên miền cũ nghĩa là chuỗi mới dán
  đúng bị vứt sạch rồi người dán nhận đúng câu「không đọc được」cho một chuỗi hợp lệ.
- **Cảnh báo về cookie nằm TRÊN nút bấm**, không nằm trong thông báo sau khi lưu: hậu quả
  cần đọc trước khi bấm, vì sau đó thì mọi tài khoản đã mất phiên rồi.
- **Smoke 211, và hai ca đối chứng đã được chứng minh có răng.** Máy chủ giả mọc thêm một
  「trang câm」và một「tên miền cũ 301」: khôi phục hành vi cũ thì ca trang-câm hỏng cả 5 phép
  và tái hiện nguyên văn ảnh chụp sự cố; gỡ `gameBaseUrl` khỏi thứ tự ưu tiên thì ca tên
  miền hỏng đúng chỗ. Bắt được một phép thử xanh-vì-lý-do-sai trong lúc viết: nó truyền cả
  `baseUrl` lẫn `config.gameBaseUrl`, mà tham số truyền thẳng luôn thắng — nên nó xanh kể cả
  khi trường kia bị bỏ qua sạch.

---

## 0.35.0 — song song chỉ dành cho hub; trang riêng có cổng nhường đường toàn cục

- **Luật mới của tông chủ, sau đêm 07/08:** chạy song song chỉ dành cho các nhiệm vụ ngắn
  trên `/nhiem-vu-hang-ngay`. Nhiệm vụ có TRANG RIÊNG (Hoang Vực, Mê Cung, Luyện Đan…) chỉ
  được phép có tối đa MỘT nhiệm vụ khác chạy cùng lúc — **kể cả nhiệm vụ của đạo hữu khác**
  trên cùng linh sứ. Mục đích: đảm bảo tài nguyên cho các trận dài, phức tạp; 0.34.1 nới
  ngân sách là thuốc giảm đau, bản này là thuốc chữa.
- **`questGate.mjs` — một bộ đếm cho cả tiến trình linh sứ**, xuyên mọi đàn và mọi đạo hữu
  nó phục vụ. State mức module là chủ ý: worker chạy nhiều đàn trong cùng tiến trình Node,
  nên "toàn cục trên cái máy này" chính là phạm vi tài nguyên (CPU) mà luật muốn bảo vệ.
  Hai linh sứ trên hai máy khác nhau không cần biết nhau.
- **Hai nhiệm vụ trang riêng KHÔNG bao giờ cặp với nhau**, dù "mỗi cái chỉ thấy 1 cái khác"
  nghe như thoả luật — cặp Mê Cung + Hoang Vực chính là sự cố sinh ra luật này, và hai con
  quái vật chia nhau hai nhân CPU thì chẳng con nào được đảm bảo gì. Trang riêng cầm cổng
  MỘT MÌNH, với đúng một nhiệm vụ hub làm bạn đồng hành (tổng ≤ 2).
- **Công bằng có chủ ý ở hai chiều.** Trang riêng đứng đợi thì hub mới không được chen
  ngang (không có luật này, dòng hub bất tận của các đàn khác bỏ đói trận đánh lớn vĩnh
  viễn); nhưng trang riêng ĐÃ cầm cổng thì hub sau được vượt lên lấp chỗ đồng hành trống —
  chỗ ấy để không thì không ai được gì, và trang riêng kế tiếp không mất lượt.
- **Chờ huỷ được:** Thu Đàn giữa lúc xếp hàng rút lui qua nhịp poll 500ms, không kẹt sau
  một trận Mê Cung 35 phút của người khác chỉ để nói "tôi dừng đây".
- **Nhánh tuần tự cũng đi qua cổng** — tuần tự trong đàn này không có nghĩa là một mình
  trên máy: các đàn khác của cùng linh sứ vẫn chạy cạnh bên.
- **Kế hoạch chạy xếp trang riêng ra cuối** (tường thuật vẫn theo thứ tự hồ sơ): một lane
  của pool bị waiter chiếm là một lane không chạy được nhiệm vụ hub nào — tệ nhất là cả ba
  lane cùng xếp hàng trong khi đống hub phía sau hoàn toàn có thể chạy ngay.
- **Lỗi bắt được trong lúc viết test:** bản nháp đầu chỉ drain cổng khi có người buông —
  một hub tới lúc chỗ đồng hành còn trống phải đợi nhịp poll 500ms vô cớ. Test 20ms vạch
  trần; giờ acquire tự drain ngay trong cùng nhịp.
- **Smoke 189 → 202:** dựng lại đúng hình sự cố (Mê Cung giữ cổng, Hoang Vực xếp hàng, hub
  lấp một chỗ, buông là trang riêng vào trước), phân loại đọc từ hồ sơ thật (twin thường
  của Điểm Danh sống trên `/diem-danh` nên NÓ là trang riêng dù bản VIP là hub), và một
  observer gắn vào vòng chạy Chromium thật xác nhận hai nhiệm vụ trang riêng nối đuôi dù
  vòng bật song song.

---

## 0.34.1 — ngân sách bằng chứng đòn đánh chịu được tab bị bỏ đói CPU

- **45s được cân cho nhầm đêm.** Bản ghi 06/08 đo chuỗi thật trên MỘT tab rảnh: POST trả lời
  ngay, hoạt ảnh ~11s, đồng hồ thay nút ở ~12s — và 45s (~4×) được tin là đủ cho ba tab trên
  VM hai nhân. Nhật ký 07/08 01:03:55 phủ định điều đó: Hoang Vực chạy song song cạnh một
  trận Mê Cung「Đủ đội」, hoạt ảnh của tab bị bỏ đói CPU chưa chạy xong ở giây 45, và một đòn
  đánh THẬT SỰ TRÚNG bị báo thành `Hết 45s chờ: #battle-button hidden`. Tuần tự không bao
  giờ hỏng — khác biệt chưa từng nằm ở flow, chỉ nằm ở việc ai đang ăn CPU bên cạnh.
- **Bước bằng chứng giờ chờ tới 120s** — 10× mốc 12s đo được, vẫn xa dưới cooldown 450s. Đòn
  trúng là thoả điều kiện NGAY lúc nút biến mất, nên sự hào phóng này miễn phí trên mọi trận
  thắng; chỉ một trận thật sự hỏng mới phải trả trọn. Không đổi schema: cùng bước, cùng nhân
  chứng, một con số.
- **Một kịch bản cho cả hai chế độ vẫn là luật** (nguyên tắc từ 0.32.0): tuần tự với song
  song chỉ khác nhau ở tốc độ trang vẽ — đúng thứ cửa sổ có hạn sinh ra để hấp thụ. Cửa sổ
  chỉ đơn giản là quá nhỏ, nên KHÔNG rẽ nhánh timeout theo chế độ chạy: còn hai con số là
  còn ngày chúng lệch nhau.
- Smoke thêm chốt sàn `>= 120s` cho bước bằng chứng của cả hai twin — teo con số này lại là
  mở cửa cho đúng đêm lỗi ấy quay về. **189 thuận, 0 nghịch.**

---

## 0.34.0 — bế quan trùng tu: dừng cả tông môn mà không chém một đàn nào giữa vòng

- **Tab Bảo Trì trong trang Tông Môn.** Trưởng môn khai bảo trì với một ước lượng số phút
  và một lời nhắn tuỳ ý; đang bảo trì thì dời hạn chót được (startedAt đứng yên — nó là chân
  trái của thanh tiến độ, đổi giữa chừng là thanh nhảy ngược trước mắt người xem), và có nút
  mở cửa lại. Kèm bảng drain: bao nhiêu đàn đang chạy nốt, bao nhiêu nằm chờ —「đang chạy」
  về 0 là deploy an toàn.
- **"Dừng tất cả job" bằng cách đóng ĐÚNG MỘT cánh cửa.** Giao thức linh sứ có năm op; bảo
  trì chỉ khoá `claim`. Bốn op còn lại mở nguyên nên vòng đang chạy dở về đích đàng hoàng,
  kể xong câu chuyện của nó, rồi `completeWorkerCycle` tái xếp job vào hàng — nơi claim sẽ
  không phát ra nữa. Không cần giết ai cả: chỉ cần thôi phát việc mới. Mở cửa lại là mọi đàn
  tự chạy tiếp từ vòng kế, không ai phải bấm lại Khai Đàn. Linh sứ vẫn điểm danh trong lúc
  chờ — sổ trực mà báo「vắng」giữa lúc trùng tu là dashboard tự bịa thêm một sự cố.
- **Khai Đàn từ chối ngay ở tầng service**, trước mọi phép kiểm khác — form nào, đường gọi
  nào cũng đập vào cùng cánh cửa, kể cả cái tab mở từ hôm qua chưa từng thấy popup.
- **Popup trên Linh Đài, hai đường tới cùng một chỗ.** Ai đang mở trang nhận qua frame SSE —
  admin gạt công tắc là `notifyDashboard("*")` đẩy tới mọi stream trong giây kế; ai mới vào
  nhận từ SSR qua `initialMaintenance`. Cả hai đổ về một context nên popup không cần biết
  mình được báo bằng đường nào. Chữ ký frame của stream PHẢI học thêm trường maintenance —
  thiếu nó thì gạt công tắc không đẩy frame nào, và popup chỉ hiện khi một job tình cờ đổi
  trạng thái, tức đúng lúc hàng chờ lặng gió thì nó câm.
- **Đồng hồ đếm ngược + thanh tiến độ, và tuyệt đối không đếm số âm.** Đếm ngược trỏ vào
  hạn chót; thanh tiến độ nội suy giữa hai mốc. Quá hẹn thì nói「sắp xong」và ghim 100% —
  một cái đồng hồ chạy lùi qua 0 rồi tiếp tục lùi là cách nhanh nhất để người xem kết luận
  cả trang đã hỏng. Popup đóng được (còn ai muốn đọc nhật ký đàn đang chạy nốt), nhưng đóng
  rồi vẫn còn dải mỏng ghim trên đỉnh — trạng thái trùng tu không được biến mất khỏi mắt.
  Đợt trùng tu MỚI (startedAt đổi) thì popup tự bật lại.
- **Một giá trị rác không được đánh chìm cả document.** `getAppSettings` khi parse trượt là
  trả default cho cả document — nghĩa là một trường maintenance hỏng (ai đó sửa tay JSONB)
  sẽ kéo `membership.requireApproval` về BẬT lại sau lưng trưởng môn. Mọi trường maintenance
  vì thế mang `.catch()`: trường hỏng về default một mình, hàng xóm không suy suyển.
- **`npm run verify:maintenance`** chạy trên database thật: document cũ mặc định TẮT (deploy
  không tự đóng cửa tông môn), bật là feed mang cờ + hạn chót và Khai Đàn khoá đúng lý do,
  gia hạn giữ nguyên startedAt, tắt là mọi cửa mở lại. In giá trị gốc trước khi chạm, khôi
  phục trong finally, đọc lại xác nhận.
- Không migration (nhánh mới trong JSONB `app_settings`), không đổi engine — linh sứ đang
  cài không cần đụng tới: cửa claim đóng phía server, worker cũ chỉ thấy「chưa có việc」.

---

## 0.33.3 — fallback vh được cứu khỏi tay minifier

- Bản 0.33.2 hứa「có fallback `100vh` cho trình duyệt cũ」— và trong MÃ NGUỒN thì đúng là
  có: hai dòng cùng property, `100vh` trước làm lưới đỡ, `100lvh` sau đè lên. Nhưng đối
  chiếu CSS production sau deploy: minifier của Next gộp cặp đôi ấy lại và **chỉ giữ dòng
  sau**. Fallback tồn tại trong repo, không tồn tại trên trang — trình duyệt chưa biết lvh
  (Chrome <108, iOS <15.4) thấy `height` vô hiệu, phần tử cao 0, mất hẳn tranh nền mobile.
- Chuyển fallback vào khối `@supports not (height: 100lvh)` — thứ minifier không dám gộp.
  Đã soi CSS đã build: cả `height:100lvh` lẫn khối @supports với `177.683vh` cùng có mặt.
- Bài học ghi lại cho lần sau: fallback kiểu「hai dòng cùng property」phải được kiểm ở tầng
  ĐÃ BUILD, không phải tầng mã nguồn — chỗ đứng của nó chính là chỗ minifier ra tay.

---

## 0.33.2 — mobile được vuốt ngang để ngắm trọn tấm tranh nền

- **`cover` trên điện thoại là một cái máy chém.** Ảnh nền gốc 1672×941; màn 375px phủ theo
  chiều cao chỉ còn thấy 375/1443 ≈ **26% bề ngang** tấm tranh — Nam Cung Uyển dưới trăng mà
  người xem mobile chưa từng thấy mặt trăng. Yêu cầu của tông chủ: mobile phải ngắm được TRỌN
  bức tranh, bằng cuộn ngang lẫn dọc.
- **Đổi `fixed` thành `sticky` đúng tỉ lệ ảnh, chỉ dưới 768px.** `fixed` bị đóng đinh vào
  khung nhìn nên cuộn kiểu gì cũng không nhúc nhích; `sticky` với `top: 0` chỉ ghim chiều
  DỌC — cuộn xuống đọc nội dung thì tranh đứng yên như cũ, còn chiều ngang không ghim nên
  vuốt sang là tranh trôi theo canvas. App vẫn nằm nguyên bên trái đúng bề rộng màn hình;
  phần tranh thừa thò sang phải chờ được ngắm. Đo thật: pan 600px thì header trôi −600 và
  tranh lộ vùng mới, cuộn dọc 400px thì tranh vẫn ghim ở 0.
- **Cái bẫy thật sự không nằm trong CSS mà nằm ở viewport.** Dựng xong phần sticky, đo trong
  emulation mobile: `visualViewport.scale = 0.26` — trình duyệt điện thoại gặp trang tràn
  ngang là tự thu nhỏ cho vừa ("overview mode"), người dùng nhận một cái app kiến tí hon
  thay vì một bức tranh pan được, dù CSS đúng từng dòng. Vá bằng `minimumScale: 1` trong
  viewport export của layout: phần tràn trở thành CUỘN chứ không thành zoom-out. Phóng to để
  đọc chữ vẫn tự do — chỉ khoá chiều thu nhỏ.
- **Hai lối thoát có chủ ý:** điện thoại xoay ngang (khung nhìn rộng hơn ảnh tính theo chiều
  cao) thì `min-width: 100%` trả về cover quen thuộc, không mở cuộn ngang chỉ để lộ một dải
  màu lót — đo ở 667×375: không tràn. Desktop từ 768px giữ nguyên `fixed`, không đổi một
  pixel — đo ở 1280×800: vẫn `fixed`, không tràn ngang.
- Chi tiết đơn vị: bề rộng tranh tính bằng `100lvh` chứ không `100dvh`, vì dvh co giãn theo
  thanh địa chỉ mobile — mỗi lần nó trồi sụt là cả tấm ảnh đổi cỡ giữa lúc đang cuộn. Có
  fallback `100vh` cho trình duyệt cũ.

---

## 0.33.1 — cụm menu thôi nhảy ngang khi đổi tab

- **Thanh trên cùng đứng yên một chỗ trên mọi trang.** Bề rộng của nó từng là THAM SỐ do
  trang truyền vào: năm trang (trang chủ, Tông Môn, Nghị Sự Đường, phòng chờ, Hồ Sơ) nhận mặc
  định `max-w-5xl` = 1024px, còn Linh Đài với Hàng Đợi truyền `max-w-[100rem]` = 1600px. Đo
  trên màn 1920: mép phải cụm menu nằm ở **1441** trên trang chủ và **1729** trên Linh Đài —
  lệch **288 pixel mỗi bên**, và mắt bắt được ngay vì đó là thứ duy nhất có mặt ở cả hai
  trang. Giờ nó là hằng số.
- **Chốt ở bản RỘNG (1600px), không phải bản hẹp** — và đây là chỗ dễ chọn sai. Bề rộng nội
  dung thì vẫn nên khác nhau giữa các trang (một form Hồ Sơ kéo ngang 1600px là vô lý), nhưng
  phần vỏ thì không. Chốt vỏ ở 1024px sẽ khiến chính Linh Đài và Hàng Đợi — hai trang hay lui
  tới nhất và cũng là hai trang có nội dung rộng 1600px — mang một thanh trên cùng thụt vào
  so với hàng thẻ bên dưới, đúng cái lỗi mà tham số kia sinh ra để vá hồi 05/08. Chốt ở bản
  rộng thì hai trang ấy vẫn thẳng hàng, còn các trang hẹp chỉ đơn giản là có vỏ rộng hơn ruột
  — chuyện bình thường của mọi thanh điều hướng.
- **Bỏ hẳn tham số chứ không chỉ đổi giá trị mặc định.** Còn cái núm thì còn đường lệch trở
  lại ở trang tiếp theo ai đó thêm vào; bỏ nó đi thì TypeScript chặn ngay tại chỗ gọi.
- **`SHELL_WIDTH` gom về một bản duy nhất.** Linh Đài và Hàng Đợi trước đây mỗi trang tự khai
  một hằng cùng tên cùng giá trị — hai bản sao của cùng một con số là cách êm ái nhất để
  chúng lệch nhau về sau.
- Đo lại trên trình duyệt thật ở 1920px (vỏ 1024 → 1600, mép menu 1441 → 1729) và ở 375px
  (vỏ vẫn co giãn tràn khung, không sinh cuộn ngang) — bản vá chỉ chạm màn rộng, đúng nơi có
  lỗi.

---

## 0.33.0 — Cổng bái sư có công tắc, và mặc định luôn nghiêng về phía đóng

- **Trưởng môn tắt được bước xét duyệt.** Tab Môn Đồ của trang Tông Môn có thêm một công
  tắc: bật thì người mới bái sư dừng ở phòng chờ như xưa, tắt thì họ được thu nhận ngay lúc
  dâng thiếp và vào thẳng Linh Đài. Công tắc nằm ngay TRÊN cái hàng chờ mà nó cai quản, chứ
  không tách thành một tab cấu hình riêng — gạt xong là thấy hậu quả trong cùng một màn hình.
- **Mặc định là BẬT, và đó là phần đáng kể nhất của thay đổi này.** Mọi document cấu hình đã
  ghi trước bản này đều không có nhánh `membership`, nên giá trị default chính là thứ áp lên
  tất cả chúng ngay khoảnh khắc deploy xong. Default `false` nghĩa là cổng tông môn tự mở
  toang mà không một ai bấm gì. Một công tắc canh cửa chỉ được phép nghiêng về phía đóng khi
  chưa ai nói gì.
- **Trạng thái người mới sinh ra do tầng service quyết, không do người gọi truyền vào.**
  `register()` tự đọc môn quy thay vì nhận `status` qua đối số. Lý do rất cụ thể: form bái sư
  là thứ ngoài Internet chạm tới được, và hễ trạng thái khởi sinh đi vào bằng tham số thì sớm
  muộn cũng có một đường gọi chuyền thẳng dữ liệu form xuống — lúc ấy kẻ gõ cửa tự phong cho
  mình `active` bằng đúng một field thừa.
- **Đích đến sau khi bái sư đọc trạng thái THẬT vừa ghi xuống**, không đoán lại theo công
  tắc: giữa lúc `register()` đọc môn quy và lúc chuyển trang, trưởng môn có thể vừa gạt nó.
- **Tắt cổng KHÔNG với tay ngược về quá khứ** — ai đã đứng sẵn trong hàng chờ vẫn đứng đó.
  Đó là chủ ý (mở cổng là luật cho người tới sau, không phải một lệnh duyệt hàng loạt ngầm),
  nhưng im lặng về nó thì hàng chờ thành cái hố: không còn ai nghĩ tới việc phải dọn. Nên form
  đếm và nói thẳng「còn N đạo hữu trong hàng chờ」ngay khi tick tắt — **trước** lúc bấm lưu.
- **Trang bái sư thôi hứa cứng.** Phụ đề của nó là lời hứa đầu tiên tông môn nói với người
  lạ; hứa có bước xét duyệt trong khi cổng đang mở toang thì lời hứa ấy sai, và người ta phát
  hiện đúng lúc vừa bấm Bái Sư. Giờ nó đọc môn quy thật.
- **Và chính chỗ đó suýt hỏng theo kiểu chỉ bản build mới lộ ra.** `/register` là trang DUY
  NHẤT trong cả control plane được prerender tĩnh — vì nó là trang duy nhất không đọc gì cả.
  Cho nó đọc cấu hình mà không khai `force-dynamic` thì `next build` đọc công tắc đúng một
  lần rồi đóng băng câu trả lời vào HTML: gạt công tắc xong, trang bái sư vẫn hứa hẹn quy
  trình cũ cho tới lần deploy kế tiếp. Kèm theo đó, `next build` bắt đầu cần một database chỉ
  để dịch xong một trang — đúng thứ mà `src/lib/db/client.ts` cố tình tránh. Đã kiểm chứng
  bằng cách build với `DATABASE_URL` trỏ vào hư vô: build vẫn xanh.
- **`npm run verify:membership`** đo cả hai chiều công tắc trên database thật, và chốt luôn
  cái default: document rỗng cũng như document cũ (chỉ có `chat`) đều phải ra `requireApproval
  = true`. Script động vào cấu hình toàn hệ thống thật nên nó in giá trị gốc ra trước khi
  chạm, khôi phục trong `finally`, rồi ĐỌC LẠI để xác nhận — khôi phục hụt là loại thất bại
  phải hét lên, vì hậu quả của nó là cổng tông môn nằm sai chiều trong im lặng.

---

## 0.32.0 — Hoang Vực viết lại từ bản ghi 06/08 21:00, và mỗi hạng có nhịp riêng

- **Vỏ trang boss KHÔNG trung lập — nó mời gọi, và đó chính là con bug.** Lấy thẳng từ DOM của
  bản ghi: `#battle-button` được server giao ra đang **MỞ**, còn `#countdown-timer` giao ra
  `display:none` và **RỖNG**. Sự thật đến sau bằng XHR, và nó chỉ biết **LẤY ĐI** lời mời. Nên
  một trang chưa vẽ xong **trông y hệt** trang nói「đánh được」— mọi đêm Hoang Vực thất bại trên
  linh sứ tông môn đều là một lượt ghé rơi vào giữa cooldown, đọc phải cái vỏ lạc quan ấy, rồi
  lao vào một trận mà server sẽ từ chối. Bản 0.30.0 dạy engine rằng một **sự vắng mặt** có thể
  là「chưa vẽ tới」; đây là đúng bài học đó lật ngược dấu — ở đây **sự có mặt của lời mời** mới
  là lời nói dối. Flow giờ cho XHR trạng thái một cửa sổ có hạn trước khi tin lời mời.
- **「Hết lượt」và「đang chờ」thôi dùng chung một câu.** Trang giữ sẵn một nhân chứng mà script cũ
  bỏ qua: `.remaining-attacks` do **server render**, đúng ngay từ byte đầu tiên. Số 0 ở đó nghĩa
  là hết ngày — và nó được hỏi **TRƯỚC** cửa sổ chờ, vì một tài khoản hết lượt không bao giờ mọc
  ra đồng hồ, hỏi sau thì mỗi lượt ghé còn lại trong ngày đều phải trả trọn cửa sổ. Đo trên
  trang thật: phép dừng giờ trả lời trong **0,8 giây** với đúng chữ「đã hết 5 lượt hôm nay」thay
  vì đốt 12 giây để đoán.
- **Mỗi hạng một nhịp, đúng như luật của site.** Trang boss tự in:「Tấn công boss mỗi 15 phút 1
  lần」— đó là nhịp của tài khoản **thường**. Bản ghi quay trên tài khoản **VIP** đo được nửa còn
  lại: hồi đáp của đòn đánh mang mốc đánh kế cách **451 giây**, trang đếm ngược từ「7 phút 20
  giây」. `fallbackCooldownSeconds` giờ là **450 (VIP) / 900 (thường)**; con số 420 dùng chung
  trước đây sai cho cả hai, và nó bắt tài khoản thường quay lại gần gấp đôi số lần họ có thể đánh.
- **Bằng chứng đòn đánh được nới 30s → 45s.** Bản ghi bấm giờ cả chuỗi thật: POST trả lời ngay,
  nhưng hoạt ảnh sát thương chạy ~11 giây và đồng hồ chỉ thay chỗ cái nút ở ~12 giây — trên
  đường truyền nhà, một tab. Ba tab trên VM hai nhân mới là thứ ngân sách này sinh ra để chịu.
- Hai hạng chạy **cùng một kịch bản**, và không có gì rẽ nhánh theo chế độ chạy: tuần tự với
  song song chỉ khác nhau ở việc trang vẽ nhanh hay chậm — đúng thứ mà cửa sổ có hạn kia hấp thụ.
- **Fixture được dựng lại cho trung thực, và đó là phần khiến phép thử có răng.** Nó giao đúng
  cái vỏ mời gọi (nút mở, đồng hồ rỗng và ẩn) với XHR tới muộn; quan trọng hơn, server giả giờ
  **từ chối theo sự thật của chính nó** chứ không theo thứ trang đã kịp vẽ — gác theo DOM thì
  một flow bấm bừa vào vỏ trang lại được tha bổng đúng vào khoảnh khắc nó sai nhất. Ca đối chứng
  vĩnh viễn chạy flow không-có-đệm trên chính cái bẫy ấy: nó bấm vào cooldown và bị từ chối.
- Kiểm chứng: smoke **187/187**; trên **site thật**, phép dừng hết-lượt trả lời trong 0,8 giây
  đúng lý do, và một lượt chạy trước đó đã đánh thật rồi đọc lại đồng hồ 436 giây. TypeScript và
  production build sạch. Hồ sơ lên **schema 50**, cùng nhịp desktop 1.47.0.

## 0.31.0 — cổng Điều Hòa chờ vùng đếm được, không chờ nút mở khoá

- **Lò nổ lần nữa (19:01 ngày 06/08), đúng một vòng sau bản vá 0.30.0 — và nhật ký kể lại
  từng giây.** Bản 0.30.0 đổi cổng chờ lần-Điều-Hòa-đầu từ chuỗi「68%」(sống đúng một giây)
  sang `enabled #ldBtnTune`, với giả định site khoá nút tới khi lửa ≤ 68%. Đọc
  `luyen-dan.min.js` trên trang thật thì giả định ấy sai: khoá nút chỉ là
  `stability ≥ 99.99 || cooldown || request đang bay` — **nút mở từ 99.98%**. Vòng giữ lửa
  vì thế bấm sáu cú ở ~99-85%, server nhận đủ sáu request và không đếm cú nào (Vt() chỉ tính
  một cú vào 3 lần sống sót khi % ≤ 68), sáu vòng cạn trong ~46 giây, mẻ đan chết ở 0/3 —
  khớp nhật ký production đến từng giây.
- **Cổng mới là dấu hiệu「bấm bây giờ thì được đếm」của chính trang**: `#ldStabilityWrap`
  mang class `is-tune-weak` đúng khi pha bất ổn đang chạy + chưa đủ 3 lần + lửa ≤ 68% — cùng
  phép thử ba vế mà trang dùng cho nhãn của nó. Cú hai và ba vẫn đi theo nhịp 6.5s như bản
  ghi (video gốc cho thấy chúng được đếm ở ~89%; cổng chỉ gác cú đầu).
- **Ngân sách vòng phủ trọn pha bất ổn** (maxSeconds 240 → 300): tốc độ tụt nhân với áp suất
  server đặt (0.5-1.5), riêng đường xuống 68% đã có thể mất ~64-190 giây.
- **Fixture lần trước chính là đồng phạm, và nó bị xử trước tiên.** Nó mô hình nút
  khoá-tới-68 — khớp với bản vá thay vì khớp với site — nên smoke 0.30.0 xanh trong khi
  production nổ. Fixture giờ mô hình đúng cơ chế đo được: nút mở từ 99.98%, bộ đếm `wasted`
  cho những cú bấm ngoài vùng đếm được, và tốc độ tụt đủ chậm để sáu cú bấm mù kết thúc
  TRƯỚC khi lửa chạm 68 — giữ nguyên bất đẳng thức của sự cố thật. Một ca đối chứng vĩnh
  viễn chạy chính flow 0.30.0 trên fixture ấy: đỏ (failed, đếm 0, hụt 6). Flow mới: 3/3,
  không hụt phát nào — smoke **187/187**.
- Hồ sơ lên **schema 49**, cùng nhịp desktop 1.46.0.

## 0.30.0 — trang chưa kịp vẽ không phải là trang nói không

Hai lỗi được báo cùng lúc, và cùng chỉ xuất hiện khi **bật chạy song song các nhiệm vụ**:
Hoang Vực không hoạt động lần nào, còn Luyện Đan Đường thỉnh thoảng không điều hòa nên nổ
đan lô. Hoá ra là **một nguyên nhân**: trang game vẽ làm hai đợt — vỏ do server dựng, ruột do
một XHR trạng thái vẽ 2–4 giây sau — và engine đang đọc「chưa vẽ tới」y hệt「trang trả lời
KHÔNG」. Chạy song song không tạo ra lỗi; nó chỉ kéo dài đúng cái khe hở ấy cho tới khi lỗi
lộ ra. Cả hai đều **báo thành công** trong lúc chạy hụt, nên không ai biết cho tới khi ngồi
đếm số lượt.

- **`stopIf` thôi kết luận từ một mẫu duy nhất của sự VẮNG MẶT.** `hidden` nghĩa là「không
  phần tử nào khớp mà đang hiện」— và một selector CHƯA CÓ MẶT trong DOM cũng thoả mãn nguyên
  văn câu đó. Giữa hai đợt vẽ thì mọi nút của trang đều「hidden」. Với Hoang Vực, mẫu ấy rơi
  vào khoảng trống và nhiệm vụ dừng ở「chưa đánh được (đang chờ lượt hoặc đã hết 5 lượt hôm
  nay)」— mức alreadyDone, không một dòng lỗi — mỗi vòng, suốt cả ngày, trong khi「Lượt đánh
  còn lại」không hề nhúc nhích khỏi 5.
- **Phép phân biệt là SỰ CÓ MẶT TRONG DOM, không phải sự hiển thị — và chính điều đó giữ cho
  bản vá gần như miễn phí.** Nút còn trong DOM mà mang `display:none` là trang ĐÃ trả lời
  (đang cooldown, hết lượt): lượt dừng đi thẳng, không tốn một mili giây. Chỉ khi selector
  không khớp gì cả engine mới nán lại 8 giây xem nó có hiện ra không — hiện ra thì lượt dừng
  bị huỷ và nhiệm vụ đi tiếp, không hiện thì lượt dừng vốn là thật.
- **Luyện Đan Đường chờ site MỞ KHOÁ nút Điều Hòa, thay vì chờ kim lửa chỉ đúng「68%」.** Chuỗi
  cũ không mơ hồ, nhưng nó chỉ sống được khoảng một giây: lửa tụt ~0,33%/giây nên「68%」hiện ra
  một lần rồi thành「67%」và không bao giờ quay lại. Tới muộn một nhịp là cái chờ 110 giây không
  bao giờ về — dài hơn cả ngòi nổ của mẻ đan — và lò nổ với **0/3 lần giữ lửa**. Ngưỡng là một
  TRẠNG THÁI, và site giữ sẵn trạng thái ấy: nó khoá nút cho tới khi % ≤ 68. Áp cho **cả hai
  hạng** (VIP và Thường dùng chung script).
- **Vì sao chỉ hỏng khi song song**: ba tab cùng dựng trang thì mỗi bước chậm đi một nhịp, đủ
  để mẫu của `stopIf` rơi trước đợt vẽ thứ hai, và đủ để script tới lò sau khoảnh khắc「68%」.
  Bản desktop chạy tuần tự nên thoát nạn — nhưng cùng hai bản vá đã được port sang đó (1.45.0),
  vì engine và hồ sơ là tri thức dùng chung, để lệch là hẹn ngày gặp lại.
- Hồ sơ lên **schema 48**, đồng bộ với desktop 1.45.0 cùng đợt.
- Kiểm chứng: smoke **183/183** trên Chromium thật. Bảy ca mới dựng lại ĐÚNG hai sự cố bằng
  fixture vẽ hai đợt và một kim lửa tụt thật: gỡ bản vá ra thì Hoang Vực trả alreadyDone với
  lượt đánh nguyên vẹn và lò nổ ở 0/3, lắp vào thì lượt boss 5 → 4 và lò đạt 3/3 — Đan Lô an
  toàn. Có cả ca giữ cho đường dừng hợp lệ không bị chậm đi (đang cooldown vẫn dừng tức thì).

> **Phải cài đè linh sứ thì bản vá mới có hiệu lực** — engine và hồ sơ nằm trong gói linh sứ,
> deploy web chỉ phát hành gói mới chứ không đụng được vào tiến trình đang chạy ở máy khác.

## 0.29.0 — Hoang Vực phải chứng minh đòn đánh, và ngọc giản đi trước engine thì phải kêu lên

Hai lỗi được báo cùng lúc, và hoá ra chỉ có một thứ chung: **sự im lặng**. Cả hai đều chạy
hụt mà vẫn báo bình thường, nên không ai biết cho tới khi ngồi đếm số lượt.

- **Hoang Vực báo「xong」cho những trận chưa từng đánh.** Nhật ký đêm 06/08:「Hoang Vực: xong」
  cứ 7 phút một lần — đúng bằng `fallbackCooldownSeconds` 420 giây, tức KHÔNG lần nào đọc được
  đồng hồ — trong khi「Lượt đánh còn lại」đứng nguyên ở 5 suốt đêm. Nguyên nhân: sau cú bấm Tấn
  Công, **mọi bước còn lại đều `optional`** (bảng tổng kết, nút đóng, đường về) nên một cú bấm
  bị trang nuốt cho ra kết quả y hệt một trận đánh thật.
- **Giờ có một bước BẮT BUỘC ngay sau cú bấm: chờ nút KHIÊU CHIẾN biến mất.** Chọn nhân chứng
  ấy vì nó trả lời cho CẢ HAI kết cục — đòn trúng thì vào cooldown ~7 phút, đòn cuối ngày thì
  hết lượt, site đều ẩn nút; đó cũng chính là sự thật mà `stopIf` của quest này vẫn dựa vào từ
  đầu. Đo trên trang thật: lúc cooldown nút mang `display:none`, nên phép kiểm `hidden` đọc
  đúng kể cả khi màn đánh còn phủ lên trên. Áp cho cả hai hạng (bản thường dùng chung script).
- **Ngọc giản bật một nhiệm vụ mà engine không biết → nay nói thẳng ra.** Đây là lỗi Hỷ Sự
  Đường: đạo hữu bật nó, ngọc giản lưu `hySuDuong: true`, snapshot của job mang nguyên giá trị
  ấy sang linh sứ — nhưng linh sứ đang chạy **gói cũ**, `SIMPLE_QUESTS` của nó chưa có khoá đó,
  nên nhiệm vụ biến mất không để lại dấu vết. Nhật ký chỉ liệt kê 7 nhiệm vụ và không nói vì
  sao thiếu cái thứ 8; phải lần ngược snapshot trong database mới tìm ra. Lớp dịch giờ đối
  chiếu khoá đang bật với những khoá nó biết, và kêu lên:「linh sứ đang chạy gói cũ. Cài đè
  linh sứ để nhận nhiệm vụ mới.」Một dòng ấy thay cho cả cuộc truy vết.
- Hồ sơ lên **schema 47**, xuất từ bản desktop 1.44.0 cùng đợt.
- Kiểm chứng: smoke **176/176** trên Chromium thật. Trong đó ca ăn tiền dựng lại ĐÚNG sự cố —
  một trang boss mà nút Tấn Công nhận cú bấm rồi không làm gì: trước bản vá nó cho「xong」, giờ
  nó `failed` và gọi đúng tên nhân chứng `#battle-button`; còn đòn đánh thật vẫn `completed` và
  đọc được đồng hồ 7 phút 19 giây. Thêm một lượt chạy trên **site thật** xác nhận script đã sửa
  vẫn đánh được: lượt 4 → 3, cooldown 437 giây. TypeScript và production build sạch.

> **Phải cài đè linh sứ thì hai bản vá này mới có hiệu lực** — engine và hồ sơ nằm trong gói
> linh sứ, deploy web chỉ phát hành gói mới chứ không đụng được vào tiến trình đang chạy ở máy
> khác. Chính điều đó là lý do Hỷ Sự Đường không chạy từ đầu.

## 0.28.0 — Mê Cung trên ghế chung luôn dừng khi đã đủ huyền tinh

- **「Dừng khi đã đủ huyền tinh trong ngày」của Mê Cung bị khoá BẬT với đạo hữu thường.**
  Mê Cung là nhiệm vụ duy nhất giữ một phiên trình duyệt hàng chục phút, mà linh sứ tông môn
  chỉ có vài ghế và cả tông môn dùng chung. Bỏ tick ấy nghĩa là đánh hết lượt — một đàn có
  thể ngồi trong Mê Cung gần trọn ngày, và vài đàn như vậy là những người còn lại xếp hàng
  cả ngày mà không hiểu vì sao mãi không tới lượt. **Tông chủ được miễn**: người vận hành
  cái VM ấy phải có đường tự quyết định dùng nó thế nào.
- **Bấm vào ô đã khoá thì hiện hộp cảnh báo, rồi ô tự tick lại.** Cố ý KHÔNG dùng thuộc tính
  `disabled`: một ô bị khoá cứng nuốt luôn cú bấm, không còn sự kiện nào để mà giải thích, và
  người dùng chỉ thấy một ô không nhúc nhích — bấm lại, lại hụt, rồi kết luận trang hỏng. Ô
  này nhận cú bấm, từ chối nó, rồi NÓI vì sao.
- **Luật nằm ở ba lớp, vì mỗi lớp bịt đúng chỗ hai lớp kia không với tới.** Giao diện chỉ là
  phép lịch sự — một POST dựng tay chẳng đi qua form lần nào. Đường **lưu** ngọc giản ép lại
  theo vai của chính người gọi, và **nói ra** khi nó đã ghi đè (im lặng sửa một lựa chọn
  người ta vừa bấm là cách nhanh nhất để họ tin ngọc giản không nghe lời mình). Nhưng đường
  lưu chỉ chạm được những người còn bấm nút: **document đã nằm sẵn trong database với
  `capCheck: false` từ trước luật này** thì không đường ghi nào với tới. Nên lớp thứ ba nằm ở
  **cửa phát việc** — chỗ duy nhất mọi vòng chạy đều đi qua.
- **Lớp thứ ba gác theo SCOPE của linh sứ, vì luật nói về CÁI MÁY chứ không về con người.**
  Linh sứ riêng chạy trên máy của chính đạo hữu: họ tiêu tài nguyên của mình và không ai phải
  xếp hàng sau lưng, nên ghế riêng không chịu luật của ghế chung. Chi phí: thêm đúng một phép
  đọc theo khoá chính cho mỗi lần PHÁT ĐƯỢC việc — không phải mỗi nhịp hỏi việc. Không tra ra
  chủ nhân thì coi như người thường: luật siết, không nới.
- Kiểm chứng: smoke **164/164**, trong đó mười ca mới ghim luật thuần (tông chủ được miễn,
  người thường bị ép, không đụng vào lựa chọn nào khác, không sửa vật gốc, và trả về CHÍNH
  vật cũ khi không phải sửa — mẹo so tham chiếu mà đường lưu dựa vào để biết có nên báo hay
  không) cùng ba chốt trên NGUỒN rằng cả hai cửa ghi/chạy đều áp luật và linh sứ riêng thì
  không; TypeScript và production build sạch.

## 0.27.0 — Hàng đợi nói rõ mỗi tài khoản đang làm nhiệm vụ gì

- **Mỗi dòng hàng đợi giờ kể tên nhiệm vụ đang chạy**, kèm bộ đếm「3/8 nhiệm vụ」. Trước đây
  một đàn chạy bốn mươi phút chỉ hiện đúng hai chữ「Đang chạy」— không phân biệt được nó
  đang cày Mê Cung hay đã treo từ lâu. Chạy song song thì hiện ĐỦ các nhiệm vụ đang trong
  tay (mặc định tới 3 tab), vì kể một cái là nói dối về hai cái còn lại.
- **Thứ này trước đây không tồn tại dưới dạng dữ liệu.** Tiến trình một vòng chỉ sống trong
  văn xuôi của nhật ký (「Mê Cung: xong」), và dựng giao diện bằng cách dò chuỗi trong log
  của chính mình là buộc một cột trên màn hình vào cách hành văn của một dòng log — mà bản
  0.25.2 vừa viết lại đúng mấy dòng ấy. Nên linh sứ khai thẳng: cột `cycle_progress`
  (migration 0010) và một trường mới **đi kèm nhịp tim sẵn có, không thêm một request nào**.
- **Linh sứ đời cũ không vỡ, chỉ im.** Trường mới là tuỳ chọn: linh sứ chưa cài lại vẫn chạy
  y như trước, dòng của nó chỉ thiếu phần tên nhiệm vụ. **Muốn thấy tên thì cài đè linh sứ**
  (engine nằm trong gói) — linh sứ tông môn đã được cài trong đợt này.
- **Vắng trường KHÁC HẲN gửi rỗng.** Vắng = "linh sứ đời cũ, giữ nguyên cột"; rỗng = "đang
  giữa hai nhiệm vụ". Lẫn hai cái là biến mỗi nhịp tim của linh sứ cũ thành một lệnh xoá lặp
  lại mỗi 5 giây.
- **Trigger có mệnh đề `WHEN`, và đó là toàn bộ giá trị của nó.** Trigger `AFTER UPDATE OF
  <cột>` của Postgres nổ khi cột được NHẮC TỚI trong `SET`, không phải khi giá trị đổi —
  thiếu WHEN thì mỗi nhịp tim của mỗi đàn đánh thức MỌI trang hàng đợi đang mở để vẽ lại
  đúng cái vừa vẽ. Đo được trên database thật: 5 lần gửi lại y nguyên tiến độ → **0 tín
  hiệu**; đổi thật → 1; dọn về null → 1 (phải là `IS DISTINCT FROM`, `<>` gặp NULL trả NULL
  và sẽ im lặng đúng hai lúc cần vẽ lại nhất).
- **Ranh giới riêng tư dịch một nấc, có chủ ý.** Dòng của mình: đủ tên nhiệm vụ. Dòng người
  khác: **chỉ con số**, không bao giờ có tên — tên nhiệm vụ là cấu hình nhiệm vụ, thứ nằm
  bên phía「không bao giờ」từ ngày trang này ra đời. Con số được phép qua vì nó trả lời đúng
  câu hỏi trang sinh ra để trả lời: cái ghế linh sứ tông môn kia sắp trống chưa.
- Tiến độ được **dọn ở cả ba cửa** — nhận việc, xong vòng, và lúc reaper kết liễu một đàn
  mất nhịp tim — nếu không thì một đàn đang nghỉ hiện lên là「đang nghỉ — Mê Cung」suốt cả
  cooldown.
- Kiểm chứng: smoke **154/154** trên Chromium thật, trong đó bảy ca mới lái `runCycle` THẬT
  qua cả hai nhánh song song và tuần tự rồi soi chuỗi tiến độ nó phát ra (bộ đếm không lùi,
  không tên nào mắc kẹt lại, nhánh tuần tự không bao giờ cầm hai nhiệm vụ một lúc);
  `verify:continuous` trên database thật ghim vòng đời cột (ghi được, linh sứ cũ không bị
  xoá trắng, dọn đúng ở claim/complete) và **dựng hai đạo hữu để chứng minh tên nhiệm vụ của
  người khác không lọt ra ở bất kỳ đâu trong ảnh chụp**; TypeScript và production build sạch.

## 0.26.0 — Hỷ Sự Đường: đi chúc phúc các tiệc cưới (tab Thường)

- **Nhiệm vụ mới ở tab Thường: Hỷ Sự Đường** — viết từ recording 05/08 trên site thật
  (`hy-su-duong-20260805-223044`). Nút Hỷ Sự Đường bên `/tien-duyen` mở modal「Đại Điển
  Đang Diễn Ra」; mỗi vòng vào phòng đầu tiên còn「Chưa chúc」, chọn NGẪU NHIÊN một lời
  chúc mặc định (đúng ghi chú của người ghi hình), gửi qua hộp xác nhận rồi mở lại danh
  sách — tới khi hết phòng chưa chúc. Không giới hạn lượt trong ngày: chính lời chúc là
  thứ rút dần điều kiện dừng của vòng lặp.
- **Vào phòng bằng điều hướng, không bấm link.**「Vào Chúc Ngay」mang `target=_blank` —
  bấm nó là flow lạc sang tab thứ hai — nên script đọc href của hàng rồi `location.assign`
  ngay trong tab. Phòng Đạo Lữ (`/phong-cuoi`, dạng trang đã có recording) đi trước phòng
  Hồng Nhan (`/hong-nhan`, chưa ghi hình được): trang chưa kiểm chứng chỉ có thể làm hỏng
  lượt SAU KHI mọi phòng đã kiểm chứng được chúc xong — và hỏng thì kêu to, đó là cách
  trang ấy kiếm được recording của riêng nó.
- **Ghi nhận = nút gửi biến mất khỏi DOM** (state event trong recording: server nhận là nút
  bị gỡ hẳn; gửi bị từ chối thì nút ở lại). Mỗi lời chúc tốn 30 Tiên Ngọc, nhận 120 Tu Vi —
  nên bước chờ ấy bắt buộc, quest tắt sẵn, và giá nói rõ ngay trên form (luật của Luyện
  Đan Đường).
- **Bao lì xì nhặt kiểu cơ hội**: trang phòng cưới có style `.lixi-envelope` nhưng chưa
  recording nào bắt được lúc phát, nên cú bấm là optional + guard Visible — đoán sai
  markup thì bước tự bỏ qua, flow chính không suy suyển.
- Hồ sơ lên **schema 46**, xuất từ bản desktop 1.43.0 cùng đợt — hai sản phẩm vẫn đọc
  chung một tri thức site. Form thêm đúng một công tắc ở tab Thường; tab VIP không thấy
  nó, vì hồ sơ không có twin VIP — một ô tick ở đó là lời hứa suông.
- Ghim bằng smoke trên Chromium thật trước sảnh cưới replica (server nhớ phòng đã chúc
  đúng như site thật): chúc đủ ba phòng theo thứ tự ưu tiên, lời chúc ngẫu nhiên không rơi
  vào ô trống, lì xì nhặt đúng một phòng đang phát, và hai lý do dừng phân biệt rõ —
  「đã chúc phúc hết các tiệc đang mở」khác「không có tiệc cưới nào đang diễn ra」—
  **138/138**.

## 0.25.2 — nhật ký tu luyện thôi nói tiếng của script

- **「stopIf khớp — đã tế lễ hôm nay」giờ chỉ còn「đã tế lễ hôm nay」.** Lý do dừng vẫn hiện
  ở mức info — đó là câu trả lời người ta mở nhật ký lên để tìm — nhưng nói TRẦN: "stopIf"
  là tên một loại bước trong script, ngôn ngữ của người viết flow chứ không phải của người
  đọc nhật ký (ảnh người dùng gửi 05/08 là bằng chứng nó gây khó hiểu).
- **「repeat kết thúc sau 6 vòng — trần số vòng (6)」rút khỏi nhật ký người dùng**, xuống
  kênh debug của máy đang chạy. Câu chuyện người đọc cần đã nằm ở lời kể của chính quest
  (「Giữ lửa 1/3」…) và dòng kết quả cuối lượt (「Luyện Đan Đường: xong」); chi tiết vòng
  lặp là chẩn đoán, không phải tường thuật.
- Bản desktop sửa cùng cặp dòng trong cùng ngày (1.42.1) — hai sản phẩm là một tool, nhật
  ký không được phép lệch giọng.
- Ghim bằng smoke: kênh info sau một lượt chạy thật không được chứa "stopIf", "repeat" hay
  "until", và lý do dừng phải hiện trần — **130/130**. Linh sứ cần cài đè để nhận (engine
  nằm trong gói); linh sứ tông môn đã được cài trong đợt phát hành này.

## 0.25.1 — hàng đợi chuyển sang trực tiếp; Tụ Nghĩa Sảnh đổi tên thành Nghị Sự Đường

- **Hàng đợi sống bằng SSE thay vì hỏi lại mỗi 5 giây.** Nhịp poll cũ có chạy — đo được màn
  hình tự đổi sau đúng 5,0 giây, không cần F5 — nhưng năm giây là năm giây, và trang này tồn
  tại để người ta đứng nhìn hàng chờ nhích. Kênh mới đo được **0,4 giây**.
- **Route riêng `/api/queue/stream`, không dùng lại kênh của Linh Đài.** Kênh kia chỉ vẽ lại
  khi tín hiệu mang đúng userId của người nghe; hàng đợi thì đàn của bất kỳ ai đổi cũng làm
  thứ tự của mọi người đổi theo. Nới cái lọc ấy ra là biến một kênh riêng tư thành kênh chung
  — một lỗi lọc sai ở đó sẽ rò dữ liệu người khác. Hai route tách bạch: kênh cũ giữ nguyên
  luật riêng tư, kênh mới tự dựng payload **đã che tên** cho từng người nghe.
- **Hai nguồn đánh thức, vì hàng đợi đổi theo hai cách.** NOTIFY của Postgres lo phần job
  sinh ra / đổi trạng thái / đổi giờ chạy. Nhưng một đàn đang nghỉ tự vào hàng khi
  `next_run_at` trôi qua — **không có thay đổi nào trong database để mà báo** — nên stream
  còn hẹn sẵn một cái đồng hồ đúng mốc ấy. Thiếu nhánh này thì số thứ tự đứng im cho tới khi
  tình cờ có ai đó làm việc khác. Kiểm chứng: một đàn hẹn hết cooldown sau 6 giây đã **tự**
  nhảy vào hàng với số thứ tự 1, không ai đụng database và không F5.
- Chủ đề `event` bị bỏ qua có chủ ý: mỗi dòng nhật ký của mọi linh sứ đều phát một tín hiệu,
  mà nhật ký không hề xuất hiện trên trang này — nghe nó là tự bắt mình đọc lại database hàng
  chục lần mỗi vòng chạy để rồi không vẽ gì khác.
- **Huy hiệu「Trực tiếp」chỉ nói về kênh SSE**, không nói về việc dữ liệu có tới hay không.
  Lưới an toàn (hỏi lại 30 giây khi kênh sống, 2 giây khi đứt) cố ý KHÔNG bật cờ ấy — kênh đã
  đứt mà màn hình vẫn khoe "trực tiếp" là một lời nói dối nhỏ, đúng vào thứ người dùng dựa
  vào để tin con số.
- **Đổi tên「Tụ Nghĩa Sảnh」→「Nghị Sự Đường」** ở thanh điều hướng, tiêu đề trang, tiêu đề
  phòng, mục cài đặt bên Tông Môn và trong hướng dẫn. Các entry CHANGELOG cũ giữ nguyên tên
  cũ: chúng là lịch sử, sửa lại là làm sai bản ghi.
- Câu giải thích luật hàng đợi rút gọn theo yêu cầu (bỏ vế nói về che tên — phần ấy đã tự
  hiển nhiên trên bảng).
- Kiểm chứng trên Chromium thật: 9 phép thử mới (câu chữ đúng từng chữ, câu cũ đã mất, thanh
  điều hướng đổi tên, huy hiệu trực tiếp, chuyển trạng thái do đồng hồ, số thứ tự) + 14 phép
  thử riêng tư hai-đạo-hữu chạy lại trên bản SSE + smoke **129/129**; TypeScript và production
  build xanh.

## 0.25.0 — Hàng Đợi Công Việc: cả tông môn nhìn chung một hàng chờ

- **Trang mới `/hang-doi`**, có lối vào ngay trên thanh trên cùng. Nó trả lời đúng một câu
  hỏi mà Linh Đài không trả lời được: *đàn của tôi đứng thứ mấy, và vì sao chưa tới lượt?*
  Trước đây mỗi người chỉ thấy đàn của chính mình, nên một lượt chờ lâu trông y hệt một lượt
  hỏng.
- **Số thứ tự là thứ tự THẬT.** Truy vấn sắp xếp đúng như câu `claimNextJob` của linh sứ
  (`next_run_at`, rồi `created_at`), nên con số trên màn hình chính là thứ tự sẽ được nhặt
  việc, không phải một cách sắp xếp riêng của giao diện. Ba trạng thái được tách bạch thay vì
  gộp làm một: **đang chạy** (đã ra khỏi hàng), **chờ tới lượt** (đã tới giờ, đang xếp hàng),
  **đang nghỉ** (chưa hết cooldown nên chưa vào hàng) — gộp lại là nói dối về độ dài hàng chờ.
- **Tên đạo hữu khác được che 2/3**, giữ lại đầu tên đủ để chủ nhân tự nhận ra mình. Phép che
  đếm theo code point (tên có dấu hoặc emoji cắt theo đơn vị UTF-16 sẽ ra ký tự lỗi) và luôn
  che **ít nhất** hai phần ba — tên ngắn dưới ba ký tự bị che sạch, vì lộ một trong hai chữ
  cái đã là quá nửa và lời hứa phải đúng với mọi cái tên.
- **Ranh giới riêng tư được ghim bằng kiểm chứng, không bằng lời hứa.** Của người khác chỉ
  hiện: tên đã che, trạng thái, thời điểm chạy kế, số vòng, và linh sứ thuộc hạng nào
  (tông môn / riêng). KHÔNG BAO GIỜ: tên tài khoản game, cookie, cấu hình, id linh sứ riêng —
  ba thứ đầu là bí mật, thứ tư là danh tính một cái máy cụ thể. Bài kiểm dựng hai đạo hữu tạm
  rồi soát cả payload API lẫn HTML đã render, vì rò rỉ có thể nằm trong payload dù màn hình
  không vẽ ra.
- **Không dùng lại kênh SSE của Linh Đài**: kênh ấy lọc theo đúng một người, biến nó thành
  kênh chung là mở đường cho một lỗi lọc sai làm rò dữ liệu người khác. Trang này có endpoint
  đọc riêng, tự che tên ngay trong service, và hỏi lại mỗi 5 giây — ngừng hỏi khi tab bị ẩn.
- Kiểm chứng: 14 phép thử end-to-end trên Chromium thật với hai đạo hữu tạm (xoá cascade sau
  khi xong) + 6 assert cho phép che tên trong smoke (**129/129**); TypeScript + production
  build xanh.

## 0.24.2 — mỗi khu nhiệm vụ có ô「Chọn tất cả」

- **Hai khu nhiệm vụ một-công-tắc** (Nhiệm vụ ngày ở tab VIP, Nhiệm vụ tài khoản thường ở
  tab Thường) có thêm một dòng đầu khu: ô「Chọn tất cả」bên trái, bộ đếm「N/M đang bật」bên
  phải. Bật mười nhiệm vụ giờ là một cú bấm thay vì mười.
- **Ô tổng chỉ đụng nhiệm vụ của CHÍNH khu nó.** Hai lưới dùng chung một state — bảy mục của
  tab Thường là tập con của mười mục tab VIP — nên một ô tổng quét cả bảng sẽ lặng lẽ bật Bí
  Cảnh và Phúc Lợi VIP cho người chỉ định bật đủ nhiệm vụ tài khoản thường. Đã ghim bằng
  kiểm chứng: bấm ô tổng tab Thường xong, tab VIP còn đúng ba mục riêng của VIP.
- **Ba trạng thái chứ không phải hai**: bật hết → tick, tắt hết → trống, bật một phần →
  gạch ngang (`indeterminate`). Thiếu trạng thái thứ ba thì "đang bật 9/10" trông y hệt
  "chưa bật gì".
- Ô tổng **không mang `name`**, đúng luật đã đặt từ 0.20.0: nguồn FormData duy nhất vẫn là
  các hidden input, nên không có đường nào để màn hình nói một đằng mà thứ được lưu một nẻo.
- Kiểm chứng end-to-end trên Chromium thật với một đạo hữu tạm (xoá cascade sau khi xong):
  14 phép thử đi hết đường bấm-chuột → hidden input → server action → JSONB, gồm cả vòng
  "bấm khi đang dở thì bật hết, bấm khi đã đủ thì tắt hết" và phép đọc lại database xác nhận
  lưu đúng ba mục đang hiện trên màn hình. TypeScript + production build + smoke 123/123 xanh.

## 0.24.1 — chạy song song có trần: tám trang cùng dựng làm các tab thua cuộc đua CPU

- **Triệu chứng**: tài khoản thường「Donald Trump」rải lỗi `Selector không bao giờ xuất hiện`
  gần như mỗi vòng — 18 dòng lỗi trong 10 vòng — nhưng KHÔNG cố định ở nhiệm vụ nào: Luyện
  Đan `#ld-app` 7 lần, Tế Lễ `#te-le-button` 4, Vấn Đáp 3, Vòng Quay 3, và một lần trượt cả
  `.nv-quest` của chính hub. Cùng khoảng thời gian đó tài khoản VIP chạy 10 nhiệm vụ, **0
  lỗi trong 9 vòng**.
- **Nguyên nhân**: nhịp song song ở 0.22.0 mở **một tab cho MỖI nhiệm vụ, không giới hạn**.
  Tài khoản thường bật 8 nhiệm vụ, và 8 nhiệm vụ ấy là **8 trang khác nhau** cùng dựng một
  lúc trên VM 2 nhân; tab nào thua cuộc đua CPU thì hết 25 giây chờ mà trang chưa dựng xong,
  và engine gọi đó là "selector không xuất hiện". Tài khoản VIP thoát nạn chỉ vì 7 trong 10
  nhiệm vụ của nó bấm nút ngay trên hub — bảy tab cùng mở MỘT trang đã nằm trong cache, gần
  như miễn phí. Đo tại chỗ trên VM lúc hai vòng chồng nhau: **load average 3.20 trên 2
  nhân**, tức hàng đợi CPU dài gấp rưỡi số nhân. Bằng chứng chốt lại: vòng 11:34 hỏng ở
  Hoang Vực + Tế Lễ — hai nhiệm vụ hoàn toàn khác — đúng vào giây tài khoản VIP mở thêm 10
  tab. Không phải hạng tài khoản, không phải trang nào hỏng, không phải tính năng chưa mở.
- **Cách chữa**: một vòng chỉ mở tối đa **3 tab cùng lúc**, tab xong thì nhường chỗ ngay cho
  nhiệm vụ kế trong hàng đợi. Vẫn giữ gần trọn cái lợi của song song (vòng dài bằng đợt chậm
  nhất, không phải tổng cộng dồn) mà mỗi trang đủ CPU để dựng. Con số 3 rút từ chính bằng
  chứng: tài khoản VIP sống khoẻ với ~4 trang khác nhau một lúc. Người vận hành máy khoẻ hơn
  nới bằng `WORKER_QUEST_TABS` (kẹp 1–8). Lưu ý nhân với `WORKER_MAX_JOBS`: 5 đàn × 3 tab là
  trần 15 tab, nên máy yếu thì hạ một trong hai.
- **Thông điệp lỗi nói đúng chuyện**: `Trang chưa dựng xong sau 25s — không thấy #ld-app`
  thay cho `Selector không bao giờ xuất hiện`. Câu cũ đọc như thể trang thiếu hẳn phần đó,
  và nó khiến một tab đói CPU trông y hệt một tính năng chưa mở — hai chuyện cần cách chữa
  khác nhau.
- Kiểm chứng: 6 assert mới cho bộ điều phối (không bao giờ vượt trần, không sót nhiệm vụ,
  giữ đúng thứ tự kết quả dù chạy xen kẽ, trần lớn hơn số việc, trần 1 = tuần tự, danh sách
  rỗng không treo) — smoke **123/123**; TypeScript + production build xanh.

## 0.24.0 — Luyện Đan Đường: tab VIP và tab Thường thôi nhìn chung một bộ tuỳ chọn

- **Lỗi được sửa**: từ 0.23.0, Luyện Đan Đường chạy được cho cả hai hạng nhưng chỉ mang MỘT
  bộ tuỳ chọn đứng ngoài hai tab — khắc ngọc giản từ tab VIP là lặng lẽ đè loại đan, mức
  phân giải và cả công tắc bật/tắt của tab Thường, và ngược lại. Ai muốn đội VIP luyện
  Cực Phẩm còn đội thường chỉ luyện Hạ Phẩm là không có cách nào.
- **Tách đôi cấu hình**: config mọc thêm `quests.luyenDanThuong` cạnh `quests.luyenDan`;
  mỗi tab một fieldset với bộ field mang tên riêng (`luyenDan*` / `luyenDanThuong*`), và lớp
  dịch áp mỗi bản cho đúng twin của hồ sơ theo `requiresVip`. Mê Cung vẫn là một bộ chung —
  không ai kêu về nó, và hai bản Mê Cung chỉ khác nhau ở hạng là chuyện hồ sơ đã lo.
- **Di trú không ai mất gì**: document cũ chưa có `luyenDanThuong` được GIEO bản thường từ
  bản chung ngay lúc đọc — nếu để Zod tự điền default thì mọi tài khoản thường đang luyện
  đan bỗng tắt ngầm sau deploy, không một dòng lỗi. Luật gieo đứng ở CẢ HAI cửa JSONB thô
  gặp Zod: đường đọc của trang cấu hình, và op claim của /api/worker — nơi snapshot vừa
  được claimNextJob/completeWorkerCycle chép thô từ user_configs bằng SQL, không hề đi qua
  đường đọc kia (soát chéo lúc review mới lộ ra cửa thứ hai). Snapshot đóng băng trước
  deploy còn thêm lưới dưới cùng trong lớp dịch: thiếu hẳn bản thường thì rơi về bộ chung
  cũ, đúng hành vi lúc snapshot được khắc.
- Smoke test thêm 8 ca ghim ranh giới mới: hai twin nhận đúng bộ của hạng mình, công tắc
  không kéo nhau, snapshot cũ rơi về bộ chung, luật gieo khi đọc document cũ/mới, và chốt
  giữ op claim phải gieo trước khi parse.
- Linh sứ máy nhà chưa cài đè bundle mới vẫn chạy an toàn: engine cũ chỉ biết bộ chung nên
  áp nó cho cả hai twin — đúng hành vi trước tách, tự hết khi cài đè.

## 0.23.1 — Linh Đài rộng ra 1600px, và thanh trên cùng thôi lệch tâm

- **Khung Linh Đài lên 1600px** (từ 1152px). Đo trên màn 1920: mỗi cột từ 566/514px lên
  796/724px, ô nhiệm vụ trong lưới hai cột từ ~245px lên 340px — mọi dòng gợi ý trước đây
  gãy ba dòng giờ nằm gọn một-hai dòng. Vẫn có TRẦN chứ không thả tự do: một biểu mẫu kéo
  ngang hết màn 2560px thì mắt phải quét quá xa, và dòng chữ dài ra là khó đọc hơn.
- **Thanh trên cùng canh đúng mép thẻ.** Trước đây header rộng 1024px đứng trên nội dung
  1152px, tức ấn môn phái thụt vào 64px so với hàng thẻ bên dưới — nay trang tự khai bề
  rộng khung của mình cho header qua một prop, và cả hai dùng chung một hằng số nên không
  thể lệch nhau nữa. Đo mép trái ấn so với mép trái thẻ: **0px** ở 1280/1600/1920.
- **Thoáng hơn ở bên trong, không chỉ rộng hơn ở bên ngoài**: khoảng cách hai cột 24 → 32px,
  ruột thẻ 24 → 32px, và khung nhật ký cao 320 → 416px (bên phải vốn kết thúc sớm hơn cột
  trái rất nhiều, nên chỗ trống ấy trả về cho phần đáng đọc nhất).
- Mọi thay đổi chỉ chạm màn **rộng hơn 1152px**; điện thoại và tablet không đổi một pixel.
  Prop mới của header mặc định giữ nguyên `max-w-5xl` nên năm trang còn lại không xê dịch —
  đã đo lại `/`, `/profile`, `/chat` (header vẫn đúng 1024px) và kiểm không tràn ngang ở
  390/768/1024/1280/1920.

## 0.23.0 — tab Thường đủ bộ: Tế Lễ và Thí Luyện có flow thật, Mê Cung và Luyện Đan mở cho cả hai hạng

- **Đồng bộ profile schema 45 từ PC** (desktop 1.41.0), sinh bằng lệnh export như mọi lần —
  không chép selector tay.
- **Tế Lễ Tông Môn (thường)** — recording 05/08 trên tài khoản thường thật: hàng hub dẫn tới
  trang thành viên tông môn (`/danh-sach-thanh-vien-tong-mon?nv_embed=1`), bấm `#te-le-button`,
  xác nhận hộp SweetAlert2 「dùng 10 Tinh Thạch tế lễ cho Tông Môn?」bằng `.swal2-confirm`
  (không bao giờ đụng Hủy), rồi CHỜ nút đổi thành 「Đã Tế Lễ」+ disabled — tế lễ TỐN Tinh
  Thạch nên lễ bị từ chối phải kêu to, không nhận vơ là xong. So nguyên cụm 「đã tế lễ」theo
  bài học bỏ-dấu của Điểm Danh.
- **Thí Luyện Tông Môn (thường)** — recording 05/08: dạng Phúc Lợi Đường trên trang đơn giản
  hơn (`/thi-luyen-tong-mon-hh3d/?nv_embed=1`) — cùng cổng `#countdown-timer` (00:00 = sẵn
  sàng, mở xong nhảy 29:59), một điều khiển duy nhất là chính cái rương `#chestImage`
  (ForceClick vì nó glow). Mỗi lượt ghé lấy một trong 3 lượt/ngày rồi báo cooldown ~30 phút;
  「hết ngày」đọc từ hàng hub mất link — tín hiệu đã chứng minh ở Phúc Lợi Đường.
- **Mê Cung và Luyện Đan Đường có twin thường** (`me-cung-thuong`, `luyen-dan-duong-thuong`)
  — cùng cách Hoang Vực/Vấn Đáp đã làm: hub thường dẫn thẳng vào hai trang này (「Vào Ngay」,
  recording 05/08), script đã kiểm chứng phục vụ cả hai hạng nguyên văn. Lớp dịch
  `profileForConfig` áp công tắc VÀ MỌI option cho cả cặp twin — trước đây nó chỉ áp cho bản
  tìm thấy đầu tiên, nghĩa là tài khoản thường sẽ chạy Mê Cung với option mặc định trong khi
  người dùng đã gõ ngưỡng trục xuất 250.000.
- **Hai fieldset Mê Cung / Luyện Đan rời khỏi tab VIP**, đứng thành khối chung hiện ở mọi
  tab: chúng giờ thuộc cả hai hạng, và nhét vào cả hai tab là nhân đôi input cùng name —
  đúng cái bẫy FormData mà comment đầu ConfigForm đã cấm từ 0.20.0. Tab Thường lên 7 mục
  một-công-tắc (thêm Thí Luyện + Tế Lễ).
- Kiểm chứng: smoke Chromium thật chạy nguyên hai flow mới trên DOM dựng theo recording
  (kể cả lần ghé thứ hai của Tế Lễ phải dừng ở 「đã tế lễ hôm nay」và tuyệt đối không đụng
  nút Hủy), bốn cặp twin được so bằng chứng cứ cấu trúc từng cặp; TypeScript + production
  build là cổng phát hành như thường lệ.

## 0.22.1 — nhật ký thôi bị bóp thành sợi chỉ dọc

- **Mỗi dòng nhật ký lại đọc được.** `.log-line` là lưới đúng HAI ô — giờ, rồi nội dung —
  nhưng bản 0.22.0 thêm nhãn tài khoản thành phần tử con thứ BA. Con thứ ba rơi xuống hàng
  dưới, vào ô giờ rộng 4.4rem, nên lời kể bị ép thành một cột chữ dựng đứng một-hai từ mỗi
  dòng (ảnh người dùng gửi 05/08). Nhãn giờ nằm CÙNG một ô với lời kể, lưới trở lại đúng
  hai con như thiết kế ban đầu.
- **Chuỗi dài không chỗ ngắt không đẩy được khung log tràn ngang nữa**: cột nội dung đổi
  sang `minmax(0, 1fr)` kèm `overflow-wrap: anywhere` — một id linh sứ hay URL dài vốn đặt
  sàn min-content cho cột, và sàn ấy thắng cả bề rộng khung.
  Đo bằng Chromium thật trước/sau: ô nội dung từ 70px (khác hàng với giờ) lên 192px (cùng
  hàng), năm kịch bản — có nhãn, không nhãn, nhãn 60 ký tự, URL không dấu cách — đều không
  tràn.
- **Bỏ những câu đối chiếu với bản PC trong giao diện và hướng dẫn.** Người dùng web không
  cần biết bản desktop làm gì để hiểu một ô tick: gợi ý Vấn Đáp nói thẳng là tra danh sách
  đáp án cộng đồng; công tắc chạy song song nói "bỏ tick để làm lần lượt từng nhiệm vụ";
  lời báo lỗi cookie chỉ đúng tên tiện ích Cookie-Editor thay vì "ứng dụng desktop". Lý do
  kỹ thuật trong comment và tài liệu dành cho người phát triển vẫn giữ nguyên — đó là nơi
  đối chiếu hai bản còn có ích.

## 0.22.0 — nhiều tài khoản chạy cùng lúc; nhiệm vụ trong một vòng chạy song song

Bản này đưa web lên ngang bản desktop ở đúng chỗ desktop mạnh nhất: **nhiều tài khoản**. Và
đi xa hơn desktop một bước: các nhiệm vụ trong một vòng có thể chạy **song song**, mỗi nhiệm
vụ một tab.

- **Tài khoản game tách khỏi cấu hình, thành bảng riêng `game_accounts` (migration 0009).**
  Cho tới nay cookie sống lẫn trong `user_configs`, nghĩa là mỗi người đúng một tài khoản.
  Bảng riêng vì ba lẽ: một người nuôi nhiều tài khoản và bật/tắt từng cái độc lập; hạng
  VIP/thường là thuộc tính CỦA COOKIE chứ không phải của người (hai tài khoản cùng chủ có
  thể khác hạng); và job phải biết nó chạy cho tài khoản nào để linh sứ chọn đúng hồ sơ
  Chromium lẫn server vá đúng verdict hạng. Migration tự chuyển cookie đang có thành
  「Tài khoản 1」— phong bì mã hoá đi nguyên vẹn, verdict hạng đã chứng minh đi theo, job
  đang sống được nối vào tài khoản mới, và cookie rời hẳn `user_configs` (một bí mật không
  được phép có hai nhà).
- **Ngọc Giản Cấu Hình có mục quản lý tài khoản:** thêm tài khoản mới (tên gợi nhớ + cookie),
  thay cookie từng tài khoản (verdict hạng bị xoá để linh sứ dò lại), đổi tên, bật/tắt, xoá.
  Tắt một tài khoản đang chạy là đàn của RIÊNG nó được thu — các tài khoản khác không bị vạ
  lây; xoá bị từ chối khi đàn còn sống, để không bỏ một linh sứ bơ vơ với job đã biến mất.
  Hai tài khoản cùng chủ mang cùng một cookie bị chặn ngay lúc lưu: cùng cookie là cùng một
  hồ sơ Chromium (fingerprint băm theo cookie) — hai job đồng thời sẽ giành nhau một profile,
  và cùng một nhân vật bị chạy nhiệm vụ hai lần.
- **Khai Đàn lập một đàn cho MỖI tài khoản đang bật; Thu Đàn thu cả đội.** Mỗi tài khoản một
  job sống dai với cooldown riêng — tài khoản A đang ngủ chờ Phúc Lợi không bắt tài khoản B
  chờ theo. Snapshot của từng job = cấu hình nhiệm vụ chung GHÉP cookie/hạng của đúng tài
  khoản nó phục vụ, ghép lại ở mỗi lần claim để sửa-giữa-chừng vẫn có hiệu lực ở vòng kế.
  Bấm Khai Đàn khi một phần đội đang chạy chỉ bổ sung những tài khoản còn đứng ngoài.
- **Linh sứ chạy nhiều đàn cùng lúc.** Một tiến trình worker giờ cầm tối đa
  `WORKER_MAX_JOBS` job đồng thời (mặc định 2, kẹp 1–8 — mỗi job là một Chromium riêng nên
  trần này là trần RAM). Ghế còn trống thì hỏi việc tiếp ngay, không ngủ giữa hai lần claim.
  Nhịp tim gặp 404/403 (job bị xoá dưới chân, ví dụ tài khoản vừa bị xoá) được hiểu là lệnh
  dừng ở điểm an toàn kế — không ôm browser chạy nốt một vòng không ai nhận.
  **Linh sứ đã cài cần cài đè một lần** để nhận khả năng này; linh sứ cũ vẫn chạy đúng nhưng
  tuần tự từng tài khoản một.
- **Các nhiệm vụ trong một vòng chạy song song, mỗi nhiệm vụ một tab riêng** trong cùng phiên
  đăng nhập — vòng dài bằng nhiệm vụ chậm nhất thay vì tổng cộng dồn, đáng giá nhất khi Mê
  Cung (~35 phút) đứng chung hàng với các nhiệm vụ một phút. Tường thuật vẫn đọc được: log
  của mỗi tab mang tên nhiệm vụ, phần kết quả kể theo đúng thứ tự cũ. Có công tắc「Chạy song
  song các nhiệm vụ」trong Ngọc Giản (mặc định bật) để lui về tuần tự như bản PC nếu site
  trở chứng với nhiều tab; lượt chạy có ngân sách lát (`budgetMs`) luôn đi tuần tự vì "hết
  giờ thì dừng giữa danh sách" chỉ có nghĩa khi danh sách đi từng bước.
- **Lư Khai Đàn hiện trạng thái TỪNG tài khoản** — mỗi tài khoản một dòng chấm màu + trạng
  thái + linh sứ phụ trách. Nhật ký gộp chung, từng dòng mang nhãn「tài khoản」khi đội có
  hơn một người. Hai tab Nhiệm vụ VIP/Thường **không khoá nữa** (đội hình có thể lẫn cả hai
  hạng); mỗi tài khoản vẫn chỉ chạy đúng bộ thuộc hạng của nó, và phần chú thích cho biết
  đội hình hiện tại mấy VIP, mấy thường, mấy chưa dò.
- **Nhật ký chỉ tải phần ĐUÔI và tự đứng ở dòng mới nhất.** Lượt tải đầu lấy 200 dòng mới
  nhất (trước đây là 200 dòng CỔ nhất của một job đã chạy cả tuần — mở trang là đọc chuyện
  tuần trước); khung log mở ra là đứng sẵn ở đáy và bám theo dòng mới, chỉ ngừng bám khi
  người đọc chủ động kéo lên xem lại. Câu mô tả「Khai Đàn một lần, linh sứ tự canh
  cooldown…」rút khỏi mặt Lư — hành vi ấy giờ tự kể qua dòng trạng thái từng tài khoản.
- **Một đợt review đối kháng (5 chiều × phản biện độc lập) chốt thêm một lớp thép** trước
  khi phát hành:
  - Index duy nhất một-phần `jobs_one_active_per_account` — MỖI tài khoản tối đa MỘT đàn
    sống, luật nằm ở database chứ không chỉ ở startJob (vốn là check-then-insert qua nhiều
    round-trip: hai lượt Khai Đàn đồng thời từ hai tab cùng thấy tài khoản rảnh rồi cùng
    insert — hai Chromium sẽ giành một hồ sơ và một nhân vật bị chạy nhiệm vụ đôi). INSERT
    dùng `ON CONFLICT DO NOTHING`, kẻ đến sau lặng lẽ thua.
  - Snapshot drizzle 0009 được SINH bằng chính drizzle-kit rồi mới ghép phần backfill viết
    tay — thiếu snapshot thì lần `db:generate` kế tiếp diff với snapshot 0008 và sinh lại
    nguyên bộ DDL trùng, nổ `relation already exists` giữa chuỗi migration.
  - Nhịp tim linh sứ coi MỌI trạng thái không phải `running` là lệnh dừng — job bị reaper
    kết liễu (`failed`) không còn được ôm chạy nốt cả vòng không ai nhận.
  - Level `"warn"` của engine được cả linh sứ lẫn API dịch về `"warning"` — trước đó mọi
    dòng cảnh báo bị 400 và nuốt lặng lẽ, kể cả với linh sứ đã cài (sửa phía API nên bản cũ
    không phải cài lại vẫn hết mất log).
  - Vòng kết thúc của tài khoản đã tắt chuyển thẳng `stopped` thay vì re-queue thành zombie
    "chờ linh sứ" vĩnh viễn; claim cũng bỏ qua đàn của tài khoản đã tắt (đóng khe đua của
    toggle); reaper chỉ kết liễu job còn `running/stopping`, không giết nhầm job vừa
    re-queue khoẻ mạnh.
  - Nhật ký đọc lùi 50 id dưới con trỏ để vớt dòng commit muộn (hai job ghi đồng thời có
    thể commit ngược thứ tự id); stream chỉ phát frame khi có dòng id thật sự mới nên nhịp
    tim không thành frame thừa. Dọn nhật ký xoá màn hình TRƯỚC khi chờ server để không quét
    oan dòng vừa đến.
  - AccountManager đứng NGOÀI `<form>` cấu hình — React 19 reset uncontrolled input sau mỗi
    form action, một cú Khắc Ngọc Giản không được phép xoá trắng chuỗi cookie đang gõ dở.
    Form cấu hình thêm `noValidate`: input số invalid nằm trong tab đang ẩn từng chặn submit
    mà không hiện nổi một lời; giờ Zod ở server là trọng tài và nó biết nói lỗi ra lời.
  - Cảnh báo "không đọc được danh sách đáp án" của Vấn Đáp tính theo TỪNG job (WeakSet theo
    log) thay vì một lần cho cả tiến trình — job đầu không còn "tiêu" mất cảnh báo của các
    tài khoản sau; nguồn hỏng được nghỉ 60 giây thay vì mỗi câu hỏi lại ôm một timeout 20s.
- **Triển khai:** chạy `npm run db:migrate` TRƯỚC khi deploy bản mới (code mới đọc bảng
  `game_accounts`; migrate xong thì code cũ vẫn chạy được thêm một nhịp vì chỉ mất cookie
  trong config khi ĐỌC — nhưng đừng nấn ná, và đừng rollback code sau khi đã migrate vì bản
  cũ sẽ không thấy cookie nữa).
- Kiểm chứng: TypeScript sạch, production build thành công, smoke Chromium thật **103/103**
  (smoke lái engine trực tiếp nên không đổi số); hai script verify realtime đã cập nhật theo
  payload `jobs[]`/`accounts[]`. Nhịp chạy song song và đa tài khoản chưa có lượt chạy thật
  trên site — cần một lượt Khai Đàn thật để xác nhận, như mọi flow mới trước nay.

---

## 0.21.0 — hạng tài khoản khóa đúng tab; tài khoản thường có thêm Hoang Vực và Vấn Đáp

- **Đồng bộ profile schema 44 từ PC.** Hoang Vực và Vấn Đáp ở tab Thường là bản sao nguyên
  flow trang riêng đã kiểm chứng của VIP, chỉ đổi id `*-thuong` và `requiresVip=false`.
  Engine tiếp tục coi hai tab là hai kế hoạch loại trừ nhau, nên không có chuyện VIP chạy
  thêm bản thường rồi nhận thưởng trùng.
- **Tab đổi theo cookie thật, ngay trong lúc trang đang mở.** Worker dò hạng trên hub, gửi
  verdict có xác thực về API; server vá đúng trường `accountTier` trong JSONB và phát tín hiệu
  SSE. Linh Đài tự chuyển sang tab hợp lệ rồi disable tab đối nghịch, không cần F5.
- **Đổi hoặc xoá cookie xoá luôn verdict cũ.** Hai tab mở lại cho tới khi worker chứng minh
  hạng của cookie mới; việc vá verdict là một câu UPDATE JSONB nguyên tử nên không thể ghi đè
  lựa chọn quest người dùng vừa lưu cùng thời điểm.
- **Probe chập chờn không làm account thường chạy nhầm VIP.** Worker giữ verdict đã chứng minh
  từ vòng trước; cookie chưa từng được dò mới dùng mặc định tương thích VIP.
- Kiểm chứng: TypeScript sạch, production build thành công, smoke Chromium thật **103/103**.

## 0.20.1 — cookie account mới thắng dứt khoát profile VIP cũ

- **Không còn một `browser-profile` dùng chung cho cả tông môn.** Mỗi cặp user + chuỗi cookie
  đã lưu có một hồ sơ Chromium riêng, với tên thư mục chỉ chứa SHA-256 rút gọn. Job của người
  trước không thể để lại phiên đăng nhập cho người sau; cùng một người đổi VIP → thường sẽ đi
  vào profile sạch và tiêm đúng cookie mới.
- **Phiên được site tự refresh vẫn sống bền.** Các vòng dùng cùng chuỗi cookie tiếp tục tái dùng
  đúng profile; chỉ khi người dùng chủ động lưu chuỗi khác fingerprint mới đổi. Không quay lại
  lỗi lấy chuỗi dán-tay cũ đè lên phiên đã được site gia hạn sau mỗi vòng.
- **Snapshot được làm mới ngay lúc worker claim job đang chờ.** Cookie hoặc nhiệm vụ sửa trong
  thời gian `queued` có hiệu lực ở vòng kế, không phải chạy thừa thêm một vòng bằng ngọc giản cũ.
- **Phong bì mã hoá không còn bị nhét qua trần 8.000 ký tự của plaintext.** Base64 làm cookie
  JSON dài nở thêm; schema at-rest riêng nhận tối đa 40.000 ký tự rồi worker mới giải mã và
  soát lại bằng schema plaintext. Không còn cảnh nút báo lưu thành công nhưng lần đọc sau cả
  config rơi về mặc định rỗng.

---

## 0.20.0 — tài khoản thường có ba flow thật; mỗi đạo hữu có email và tự sửa hồ sơ

- **Đồng bộ nguyên profile schema 43 từ PC**, không chép selector bằng tay. Ba flow ghi trên
  tài khoản thường ngày 02/08 chạy thẳng ở trang riêng vì hub của hạng này không có các nút
  nhanh cũ: Điểm Danh dùng `/diem-danh` + `#checkInButton`; Phúc Lợi Đường mở bốn rương theo
  thứ tự và đọc `#countdown-timer` 30 phút; Vòng Quay Phúc Vận dùng `#spinButton`,
  `#userTurns` và tự đóng màn chúc mừng đang che nút.
- **Một công tắc web bật cả cặp flow VIP/Thường, nhưng engine chỉ chọn đúng một hạng.** Vì ba
  nhiệm vụ trùng mục tiêu nhưng khác toàn bộ selector, VIP không chạy lặp flow thường và tài
  khoản thường không chạm nút VIP. Lượt quay thứ tư chỉ xuất hiện sau khi đủ điều kiện ngày;
  job sống dai sẽ quay lại ở vòng sau thay vì giữ browser ngồi chờ.
- **Tab “Nhiệm vụ Thường” không còn là placeholder rỗng.** Nó hiện đúng ba checkbox Điểm
  Danh, Phúc Lợi Đường và Vòng Quay Phúc Vận. Ba công tắc dùng chung state với bản VIP nên
  đổi ở tab nào cũng đồng bộ; FormData chỉ có một input chuẩn cho mỗi key, không thể lưu hai
  giá trị trái nhau vì hai bản checkbox.
- **Email được thêm bằng migration 0008, unique và chuẩn hoá chữ thường.** Cột nullable chỉ để
  giữ nguyên 9 tài khoản cũ; đăng ký mới và tài khoản do admin tạo đều bắt buộc email hợp lệ.
  Không backfill email giả, không làm mất hay khoá tài khoản hiện hữu.
- **Trang Hồ Sơ cho từng người dùng** sửa đúng danh xưng + email của chính mình; đạo hiệu,
  quyền và trạng thái không nằm trong payload cập nhật. Admin cũng thấy/tìm/sửa email trong
  Tông Môn. Email trùng bị database lẫn service chặn, kể cả hai request đến cùng lúc.
- Kiểm chứng: smoke Chromium thật **96/96**, trong đó sáu assert mới chạy nguyên ba flow trên
  DOM giống recording; integration Neon xác nhận legacy `NULL`, đăng ký mới, chuẩn hoá,
  unique, cập nhật nguyên tử và quyền tự sửa. TypeScript + production build đều là cổng phát
  hành.

## 0.19.0 — Linh Đài nhận trạng thái trực tiếp, không chờ hai nhịp poll cộng dồn

- **Gỡ đúng hai nút thắt đã đo được:** nhật ký/job trước đây chỉ được hỏi lại mỗi 3 giây khi
  chạy (12 giây khi nghỉ), sổ linh sứ mỗi 12 giây, còn worker đang bận chỉ heartbeat mỗi 20
  giây. Những cửa sổ ấy cộng dồn làm một trạng thái thật đã có trên server nhưng màn hình vẫn
  đứng yên đủ lâu để người dùng tưởng linh sứ treo.
- **Postgres giờ phát chuông trong chính transaction ghi dữ liệu.** Migration 0007 đặt trigger
  trên lifecycle job, event mới và sổ worker; payload `NOTIFY` chỉ có user/topic, không mang
  cookie hay nội dung log. `/api/dashboard/stream` giữ một `LISTEN` session unpooled rồi đẩy
  snapshot qua SSE tới đúng user ngay khi chuông reo — không quay vòng query database.
- **Một EventSource nuôi cả Lư Khai Đàn lẫn mục Linh Sứ.** Cursor là id `job_events`; reconnect
  dùng `Last-Event-ID`, backlog trên 200 dòng tự chảy tiếp, event trùng được gộp, dọn log reset
  đồng thời ở các tab. Dấu **● Trực tiếp** cho biết kênh đang sống; khi kênh rớt, browser tự
  reconnect và feed một-lần 2 giây làm lưới an toàn, khi ổn chỉ soát lại mỗi 30 giây.
- **Không đánh đổi hiệu năng React để lấy tốc độ.** Job/log và presence có context riêng, nên
  một dòng nhật ký mới không bắt cả panel cài đặt linh sứ render lại. Heartbeat dời `lastSeen`
  nhưng nếu trạng thái vẫn “đang trực” thì server chỉ hẹn lại giờ hết hạn, không gửi frame rác.
- **Thu Đàn nhanh hơn trên gói worker mới:** heartbeat mặc định từ 20 giây xuống 5 giây, có thể
  chỉnh bằng `WORKER_HEARTBEAT_MS`. Realtime trên trang có hiệu lực ngay sau deploy; linh sứ
  cũ vẫn chạy, nhưng nên cài đè v0.19.0 một lần để nhận nhịp dừng 5 giây.
- Kiểm chứng trên Neon thật: trigger `job/event/presence/reset` tới listener trong **56–155ms**;
  qua trọn session cookie → Next route → SSE client, event tới sau **168ms** và reset sau
  **223ms**. Có thêm verifier riêng cho cả tầng DB (`verify:realtime`) và HTTP stream
  (`verify:realtime:sse`).

## 0.18.0 — Vấn Đáp web dùng cùng danh sách tham khảo với PC, không hỏi Gemini

- **Flow trước đây chỉ có tay mà không có đầu.** Hồ sơ web đã biết mở
  `/van-dap-tong-mon`, đọc `#question`, bấm đáp án bằng input thật và nhìn lại marker
  `.correct`; nhưng `runCycle` tạo engine mà không tiêm `quiz`. Gặp câu đầu, nó luôn tự thú
  “bản web chưa có kho đáp án” rồi dừng — dòng UI “Tự trả lời câu đã biết” vì thế chưa đúng.
- **Port nguyên tầng `QuizReferenceDirectory` của PC.** Worker tải toàn bộ bảng tại
  `https://hh3d.phucthienlang.vn/user_search.php`, cache trong tiến trình 12 giờ và dùng chung
  cho mọi vòng/account trên máy. Không gọi endpoint tìm kiếm theo từng câu; câu hỏi đang hiện
  không bị gửi đi đâu.
- **Khớp theo text, không theo số/vị trí.** Parser bỏ `3.` / `3)`, giải HTML entity, bỏ thẻ,
  gộp khoảng trắng và fold dấu tiếng Việt. Đáp án chỉ được dùng khi khớp nguyên vẹn đúng một
  trong các lựa chọn đang hiện; thứ tự bị site xáo không có ý nghĩa. Ghi chú cuối `(…)` được
  thử bỏ như PC. Nếu nguồn tự mâu thuẫn hoặc đáp án không nằm trên màn hình thì không bấm.
- **Không có Gemini đúng theo phạm vi yêu cầu.** Câu không có trong danh sách kết thúc quest
  an toàn để giữ các lượt còn lại cho người dùng. Refresh nguồn hỏng vẫn dùng bản cache cũ;
  lần đầu tải hỏng chỉ cảnh báo, không làm sập cả vòng automation.
- URL có thể đổi bằng `QUIZ_DIRECTORY_URL` trên máy nuôi worker; để trống dùng cùng mặc định
  với PC. Linh sứ đã cài trước v0.18.0 cần **cài lại một lần để cập nhật engine** — cài đè giữ
  nguyên linh phù và `WORKER_ID`.
- Kiểm chứng: smoke **90/90**, gồm Chromium thật xác nhận đáp án đi qua click Playwright và
  câu lạ không bấm đại; nguồn cộng đồng thật trả HTTP 200, parser đọc đúng **255 câu duy nhất**
  và resolver khớp lại được đáp án theo text.

## 0.17.0 — Khai Đàn là một lời hứa sống dai, không phải vé đi đúng một vòng

- **Hết một vòng không còn biến job thành `done`.** Đó là lý do ảnh thực địa hiện “Đi hết
  một vòng — 10 nhiệm vụ thuận lợi”, rồi nút lập tức trở lại **Khai Đàn**: worker gọi
  `complete(done)`, server hiểu chữ “complete” là kết thúc cả ý định. Giờ `done`/`failed`
  chỉ kết thúc một vòng và cùng job được đưa về `queued`; chỉ **Thu Đàn** mới thành terminal.
- **Thức dậy theo cooldown, không quay nóng.** Engine gửi cooldown dương sớm nhất của cả
  vòng, dùng cùng luật với `CooldownPlanner` bên PC: không đồng hồ thì 5 phút; vòng chỉ có
  lỗi thì 30 phút; sàn 30 giây, trần 24 giờ, jitter 0–25 giây. Cột `next_run_at` giữ lịch
  trong Postgres nên Vercel không phải nuôi timer và worker có thể đóng browser lúc nghỉ.
- **Tương thích ngay với linh sứ đã cài.** Worker cũ không biết trường `nextDelaySeconds`
  vẫn gửi `complete` như trước; server tự dùng fallback rồi tái xếp job. Không bắt người dùng
  gỡ/cài lại chỉ để nhận hành vi nhiều vòng. Gói cài mới gửi đồng hồ thật để chạy sát hơn.
- **Thu Đàn không lọt qua khe giữa hai vòng.** Stop và complete đều chuyển trạng thái bằng
  UPDATE nguyên tử: bấm đúng lúc `running → queued` vẫn kết thúc job, không có vòng kế âm thầm
  sống lại. Cấu hình được làm mới ở ranh giới an toàn nên chỉnh giữa vòng chỉ áp dụng từ vòng
  sau, không đổi một cú click đang bay.
- **Hai linh sứ không thể cùng ôm một vòng.** Lệnh claim dùng `FOR UPDATE SKIP LOCKED`; nếu hai
  worker hỏi việc đúng một nhịp thì chỉ một người nhận job, người kia bỏ qua thay vì chạy trùng.
- **Hàng chờ không còn bị reaper giết sau hai phút.** Với job sống dai, `queued` có thể là đang
  ngủ tới `next_run_at` hoặc chờ linh sứ bận làm Mê Cung cho người khác; cả hai đều là trạng
  thái lành. Không có linh sứ thì cảnh báo đã được ghi ngay lúc Khai Đàn, còn ý định tiếp tục
  chờ cho tới khi có người nhận hoặc chủ nhân Thu Đàn.
- **Job sống quanh năm nhưng log không phình quanh năm:** mỗi ranh giới vòng giữ 1.000 dòng
  gần nhất. Dashboard hiện rõ “Đang nghỉ — vòng N lúc …”, nói thẳng “chỉ Thu Đàn mới dừng”,
  và khử trùng theo event id nếu poll định kỳ chạm đúng poll sau một thao tác.
- Kiểm chứng: smoke **75/75**; integration trên database thật xác nhận lịch cooldown, refresh
  cấu hình, khóa đua hai worker, fallback `done→queued (~5m)` / `failed→queued (~30m)` và mọi
  đường Thu Đàn đều đúng; build Next.js production xanh.

## 0.16.0 — cài lại một lần là mọc thêm một cái tên, và sổ điểm danh thì không biết quên

- **Mục Linh Sứ hiện hai linh sứ trên một cái máy.** `desktop-lq9der0-wujq` chấm xanh,
  `desktop-lq9der0-439u` chấm xám "28 phút trước" — cùng một máy, hai lần cài. Không có gì
  hỏng: cổng Khai Đàn dùng `anyWorkerOnlineFor` với cửa sổ 30 giây nên cái xác không giả
  được "có người trực", và việc giành job phân xử bằng scope của token chứ không bằng dòng
  trong sổ. Nhưng màn hình ấy **nói dối bằng hình ảnh**, đúng điều mà chính comment trong
  `install.ps1` đã sợ: *"người dùng nhìn vào tưởng mình đang nuôi cả một đàn."*
- **Hậu tố của WORKER_ID thôi ngẫu nhiên, chuyển thành hàm của cái máy.** Băm SHA-256 từ
  `MachineGuid` + tên tài khoản Windows (Linux/macOS: `machine-id`/`IOPlatformUUID` + uid),
  lấy 6 ký tự hex. Cài lại bao nhiêu lần cũng ra đúng một tên.

  Bản cũ *có* logic giữ ID — đọc lại từ `.env` — nhưng nó chỉ cứu được đường **cài đè**.
  `uninstall` xoá cả thư mục nên `.env` chết theo, và **gỡ-rồi-cài-lại lại đúng là đường ta
  bảo người dùng đi khi cần dọn dẹp**. Nghĩa là quy trình dọn dẹp chính thức là đường duy
  nhất chắc chắn đẻ ra bia mộ. Không phải ai viết sai; khe hở nằm ở chỗ hai tệp gặp nhau.

  Tên tài khoản có mặt trong hạt giống vì thư mục cài là `%LOCALAPPDATA%`/`$HOME` của từng
  người: hai tài khoản trên cùng một máy là hai linh sứ thật, phải mang hai tên khác nhau.
  Đọc registry hỏng thì lùi về ngẫu nhiên — một cái xác trong sổ vẫn hơn một bản cài không
  chạy. Đã đo trên máy thật: ba lần chạy liên tiếp ra cùng `desktop-lq9der0-775e84`.
- **Nút ✕ gỡ tên khỏi danh sách**, cho những cái xác đã sinh ra rồi — và cho máy đã bán, bản
  cài đã bỏ. Chỉ hiện ở dòng đã vắng: linh sứ đang trực mà gỡ thì nó ghi tên lại sau năm
  giây, và một cái nút không giữ được lời hứa còn tệ hơn không có nút. `forgetWorker` chốt
  hai lớp — `userId` trong mệnh đề where, và `lastSeen` phải cũ hơn cửa sổ 30 giây.
- Tên đã bấm gỡ giữ ở một state riêng chứ không cắt thẳng khỏi `presence`: nhịp poll 12 giây
  ghi đè cả object bằng dữ liệu máy chủ, nên một phép cắt tại chỗ sẽ bị nhịp poll kế tiếp
  dựng dòng ấy dậy trong lúc lệnh xoá còn đang bay.

## 0.15.2 — hồ sơ trình duyệt ôm một cái xác cookie, và Luyện Đan chết ở #ld-app

- **Luyện Đan Đường hỏng với "Selector không bao giờ xuất hiện: #ld-app".** Trang lò thì
  không sao — vào thẳng bằng cookie đã lưu là `#ld-app` hiện tức thì. Thủ phạm nằm ở hai
  dòng nhật ký debug của linh sứ, đứng cạnh nhau và mâu thuẫn nhau:

  ```
  [debug] Hồ sơ đã có phiên đăng nhập — giữ nguyên, không tiêm cookie.
  [debug] Không xác nhận được trạng thái đăng nhập — vẫn đi tiếp.
  ```

  Hồ sơ Chromium bền giữ cookie phiên do site tự làm mới, nên lúc mở ta cố ý KHÔNG đè chuỗi
  người dùng dán lên trên — đè là tự tay đăng xuất một phiên đang lành. Nhưng phép kiểm ấy
  chỉ hỏi *"có cookie đăng nhập không"*, không hỏi *"nó còn sống không"*. Một cookie đã chết
  vẫn thoả mãn câu hỏi đó, nên linh sứ ôm cái xác đi tiếp và trang lò render ở dạng chưa
  đăng nhập. Lỗi nổi lên ở tên một selector vô tội, mười bước sau nguyên nhân thật.
- **Sửa: đừng tin, hãy thử.** `ensureReady` giờ hỏi thẳng trang; nếu hồ sơ không đăng nhập
  được thì xoá cookie cũ, tiêm lại chuỗi đã lưu, rồi thử lần nữa. Dùng hồ sơ khi nó còn
  chạy, quay về chuỗi người dùng dán khi nó chết — không cần đoán, vì trang vừa trả lời rồi.
  Đã dựng lại đúng cảnh hỏng (nhét một cookie chết vào hồ sơ bền) và xem nó tự chữa.
- **Chốt phủ sóng engine.** Hồ sơ được SINH RA từ bản desktop, nên một loại bước hay loại
  điều kiện mới có thể theo lệnh `export` trôi sang mà không ai đụng vào mã web — và cả hai
  chỗ đều nuốt cái lạ trong im lặng (`conditionProbe` rơi vào `default: return false`, tức
  một `when` không bao giờ nổ). Smoke giờ đối chiếu mọi loại hồ sơ dùng với thứ engine
  hiện thực. Hôm nay: 10 loại bước, 6 loại điều kiện, đủ cả.
- Đã soát 10 nhiệm vụ ngày: mỗi ô tick nối đúng một quest trong hồ sơ, không ô nào trơ.

## 0.15.1 — chữ chìm vào ảnh nền, và một lời hứa đúng nửa vời

- **Chữ trong mục Linh Sứ không đọc nổi.** Panel ấy tự pha nền `bg-ink-800/40` thay vì dùng
  `.card` như hai thẻ kia, nên ảnh nền trang xuyên thẳng qua. Đo được: tương phản **1.27:1**
  — tức gần như vô hình trên những mảng sáng. Sửa bằng cách cho nó dùng chung `.card`.
  Chỉnh màu chữ theo nền thì CSS không làm nổi (không có cách nào biết cái gì đang nằm
  dưới); cho thẻ một cái nền đủ đục mới là câu trả lời đúng.
- Rồi đo tiếp thì `.card` cũ (0.86) cũng chỉ đạt 4.23:1 — dưới chuẩn AA cho chữ nhỏ. Nâng
  lên 0.93/0.96 **và** làm `--color-mist` sáng thêm một nấc (`#8f89b3` → `#9b96be`). Kết
  quả **4.96:1**, tính theo trường hợp tệ nhất là nền trắng tinh nằm dưới. Chọn sửa cả màu
  chữ thay vì chỉ làm thẻ đục thêm, vì nó cứu cả những dòng nằm NGOÀI thẻ.
- **"Tắt trình duyệt vẫn chạy" là lời hứa đúng một nửa.** Thật, nhưng bỏ lửng ở đó thì
  người ta suy ra "tắt máy chắc cũng thế" — sai, nếu linh sứ đang nằm trên chính máy họ.
  Giờ nói đủ: tắt máy thì linh sứ tông môn không sao, linh sứ máy nhà dừng theo. Cùng một
  đính chính ở mục Linh Sứ và trong HUONG-DAN.md (cả câu mở đầu lẫn mục hỏi đáp).

## 0.15.0 — chữ trên Linh Đài nói tiếng người, và có hướng dẫn cho người mới

- **Viết lại toàn bộ chữ hướng dẫn trên Linh Đài.** Giữ nguyên tên riêng có hồn (Linh Đài,
  Khai Đàn, Ngọc Giản, Linh Sứ) — đó là bản sắc sản phẩm — nhưng phần GIẢI THÍCH thì nói
  thẳng. Bỏ những câu gạch-ngang nối dài kiểu "được niêm phong trước khi cất vào tàng khố
  và chỉ được mở đúng khoảnh khắc linh sứ nhận việc"; thay bằng "lưu xong sẽ được mã hoá và
  không bao giờ hiện lại trên màn hình". Dòng đầu trang giờ nói ngay ba bước phải làm, vì
  người mới mở trang cần biết việc của mình chứ không cần một câu chào hay ho.
- Ba thông báo lỗi lúc Khai Đàn cũng viết lại: mỗi câu nói rõ **phải bấm gì tiếp theo**,
  thay vì chỉ tuyên bố cái sai.
- **Cảnh báo linh sứ vừa bị khai tử.** Phát linh phù mới thì linh sứ đang chạy ngừng nhận
  việc, nhưng nó không chết hẳn — cứ quay vô ích và trên màn hình chỉ lặng lẽ thành "vắng".
  Hộp xác nhận cảnh báo TRƯỚC khi bấm là chưa đủ; giờ có thêm một dòng đỏ hiện NGAY LÚC
  người ta nhìn thấy hậu quả, kèm việc cần làm. Đúng chuyện đã xảy ra ngày 02/08.
- **Thêm [HUONG-DAN.md](HUONG-DAN.md)** — hướng dẫn cho người chơi, không phải cho người
  vận hành: lấy cookie thế nào (kèm cả đường Cookie-Editor), mỗi tuỳ chọn nghĩa là gì, khi
  nào mới phải quan tâm tới "linh sứ", bảng tra lỗi thường gặp, và mấy câu hỏi nhanh.

## 0.14.1 — bật chín nhiệm vụ vẫn bị dội "chưa bật nhiệm vụ nào"

- **Chốt khai đàn chỉ đếm hai nhiệm vụ trong số mười hai.** Nó ra đời khi hồ sơ chỉ có Mê
  Cung và Luyện Đan; mười nhiệm vụ ngày thêm vào ở v0.9.0 mà không ai nhớ tới nó. Hệ quả:
  một đạo hữu tick đủ chín nhiệm vụ ngày vẫn bị dội lại "Chưa bật nhiệm vụ nào — chọn ít
  nhất một nhiệm vụ để khai đàn", mâu thuẫn thẳng với những ô đang sáng trước mắt họ.
  Không có lỗi nào trong log, vì đứng từ phía máy thì mọi thứ diễn ra đúng như đã viết.
  Giờ chốt duyệt `Object.values(quests)` — nhiệm vụ thứ mười ba tự được tính.
- Phát hiện khi rà sổ đăng ký chứ không phải từ báo lỗi: bảy người thật đã vào, và người
  DUY NHẤT lưu cấu hình lại rơi đúng vào cái bẫy này. Một lỗi không ai kêu là một lỗi khiến
  người ta lặng lẽ bỏ đi.

## 0.14.0 — tải bộ cài rồi bấm đúp, cột trái thôi bị bóp, và linh sứ bận thôi bị coi là vắng

- **Linh sứ ĐANG BẬN bị báo "vắng mặt".** Sổ điểm danh chỉ ghi ở `claim`, mà một linh sứ
  đang chạy job thì thôi không claim nữa — nên nó tụt khỏi sổ sau 30 giây. Đo được lúc
  linh sứ thật đang giữa một phiên Mê Cung: sống, 4 tiến trình, đang đánh ải, mà dashboard
  báo vắng; và vì `startJob` đọc cùng cái sổ ấy, lượt kế tiếp sẽ nhận cảnh báo sai "chưa
  thấy linh sứ nào điểm danh". Giờ **nhịp tim 20 giây cũng là điểm danh** — bằng chứng sống
  chính xác hơn, và nó vốn đã có sẵn. `workerId` lấy từ chính dòng job chứ không bắt worker
  khai thêm, nên những linh sứ đã cài từ trước không phải cập nhật gì.

- **Không bắt ai gõ lệnh nữa.** Bấm "Tạo bộ cài" → tải về `cai-linh-su.cmd` → bấm đúp.
  Tệp được dựng NGAY TRONG TRÌNH DUYỆT bằng Blob: linh phù vốn đã nằm ở client (action vừa
  trả về), nên không cần thêm endpoint, và bí mật không bao giờ đi qua một URL để rồi nằm
  lại trong log máy chủ. Cách dán lệnh vẫn còn, thu vào sau một dòng "hoặc cài bằng dòng
  lệnh" cho máy chủ/SSH.
- **Nói trước cái đúng cho hầu hết mọi người.** Khi linh sứ tông môn đang trực, mục Linh Sứ
  mở đầu bằng "đạo hữu không cần cài gì cả" — phần cài đặt chỉ là lối rẽ. Đặt ngược lại là
  bắt mọi người tưởng phải cài gì đó mới dùng được. Khi KHÔNG có linh sứ nào trực thì đổi
  sang cảnh báo vàng, vì lúc ấy khai đàn thật sự sẽ nằm chờ.
- **Lỗi layout: cột trái bị bóp còn một sợi chỉ.** Grid item lẫn flex item đều mặc định
  `min-width: auto` — "không co nhỏ hơn nội dung" — nên một dòng lệnh dài không chỗ ngắt
  trong `<pre>` đẩy cột phải phình ra ngoài phần của nó. `overflow-x-auto` trên chính cái
  `<pre>` không cứu được: nó chỉ có tác dụng khi MỌI tổ tiên được phép co. Sửa bằng
  `minmax(0,…)` trên track + `min-w-0` dọc theo chuỗi cha. Đo lại: 566/514 = 1.10 đúng tỉ lệ
  thiết kế, không tràn ngang, kể cả lúc đang hiện lệnh dài lẫn ở màn hình 375px.
- **Tệp .cmd phải THUẦN ASCII** — phát hiện khi chạy thật, không phải khi đọc code. cmd.exe
  phân giải tệp batch theo codepage ANSI TRƯỚC khi dòng `chcp 65001` kịp có tác dụng, nên
  một ký tự tiếng Việt trong tệp là cmd đếm sai byte rồi resume giữa dòng: đo được
  `powershell` biến thành lệnh `ershell`, `echo.` thành `o.`. Giờ nội dung đi qua bộ lọc
  ASCII (giữ `\r\n` — quên nó là ép cả tệp thành một dòng). Tiếng Việt người dùng thấy đến từ
  install.ps1 tải qua HTTP; `chcp` có mặt chính là để hiển thị phần chữ ấy.
- Phép đổi LF→CRLF cho `.cmd` được làm cho BẤT BIẾN (chuẩn hoá về LF trước) — bản đầu cho ra
  `\r\r\n` vì nội dung đã viết sẵn CRLF rồi bị thay thêm lần nữa.

Đã kiểm trên máy thật: một `.cmd` thuần ASCII dựng đúng khuôn panel sinh ra, chạy bằng
`cmd /c`, tải được install.ps1 (13.497 byte) và in tiếng Việt từ script ấy ra đúng chữ.

## 0.13.1 — sửa hồi quy 0.13.0: server action của /dashboard sập vì hai realm `URL`

Bản 0.13.0 cho `actions/automation.ts` import `parseCookieString` từ `runCycle.mjs`. Cái
giá không thấy được lúc viết: kéo theo cả engine vào bundle của Next, trong đó `profile.mjs`
đọc `profile.json` bằng `readFileSync(fileURLToPath(new URL(…)))` ngay ở THÂN MODULE.
Turbopack thay `URL` bằng bản của nó, nên `fileURLToPath` của Node từ chối:

```
TypeError: The "path" argument must be of type string or an instance of URL.
           Received an instance of URL
```

Lỗi xảy ra lúc NẠP MODULE, nên nó không giết riêng đường cookie — nó giết **mọi** server
action của /dashboard, kể cả phát/thu hồi linh phù, những thứ chẳng liên quan gì tới cookie.
Và chỉ trên bản production: máy dev không bundle nên `URL` chỉ có một.

- **Tách `cookies.mjs` thành module LÁ** — không import gì, không đụng đĩa. Server action
  import từ đó; `runCycle.mjs` re-export nên mọi nơi khác không phải đổi.
- **Chốt hồi quy trong smoke**: khẳng định `cookies.mjs` không có `import` và không có
  `readFileSync`/`fileURLToPath` (bỏ chú thích trước khi soát — chính tệp ấy kể về lỗi này).
  Ngày nào ai đó nối nó về engine, smoke đỏ trước khi production đỏ.
- Đã kiểm ở **chế độ production thật** (`next build` + `next start`, đúng Turbopack bundle
  đã làm vỡ): đăng nhập → /dashboard → phát linh phù → phát lại → thu hồi. Không trang lỗi
  nào, log sạch bóng `ERR_INVALID_ARG_TYPE`. Smoke 68/68.

Bài học ghi lại cho lần sau: mã đi qua **cả** function của Next lẫn worker phải sạch —
không đĩa, không phụ thuộc. Ranh giới ấy mới là thứ quyết định, không phải cái polyfill.

## 0.13.0 — vụ án #lobby-overview: cookie JSON parse ra số không, và số không im lặng

Lượt Mê Cung thật đầu tiên (job 2d6d4a73, 02/08) chết với "Selector không bao giờ xuất
hiện: #lobby-overview". Điều tra bằng A/B trên site thật cho ra thủ phạm KHÔNG như dự đoán:

- **Gốc rễ: người dùng dán bản xuất JSON của desktop** (`{url, cookies:[…]}`) — hành động
  hợp lý nhất trần đời — nhưng `parseCookieString` chỉ hiểu dạng `a=1; b=2` nên trả MẢNG
  RỖNG, không một lời phàn nàn. Browser đi tay trắng, /me-cung đá về trang chủ, và lỗi nổi
  lên mười bước sau dưới tên một selector vô tội. Ba tầng đều lặng thinh: lúc dán (Zod chỉ
  soát độ dài), lúc chạy (chỉ soát chuỗi khác rỗng), lúc chết (thông điệp nói về selector).
- **Sửa tầng một — parser hiểu mọi định dạng hợp lý:** bản xuất JSON của desktop, mảng JSON
  trần của extension, object phẳng, header `Cookie:` copy nguyên, xuống dòng làm dấu ngăn.
  Cookie thuộc site KHÁC trong bản export "tất cả" bị loại — không tiêm rác vào phiên game.
- **Sửa tầng hai — số không phải kêu to, ở thời điểm trung thực nhất:** lúc DÁN, action từ
  chối lưu chuỗi parse ra 0 cookie và nói rõ định dạng nào được nhận; báo luôn số cookie đã
  nhận và cảnh báo nếu thiếu `wordpress_logged_in_…`. Lúc CHẠY, runCycle từ chối lượt với
  lời chỉ đường về Ngọc Giản thay vì để chết ở selector.
- **Sửa tầng ba — port nốt những lớp desktop có mà web thiếu** (lộ ra trong cùng cuộc điều
  tra, dù không phải thủ phạm hôm nay): UA thật thế chỗ "HeadlessChrome/…" (A/B đo được UA
  cũ tự thú đúng chuỗi ấy), `--disable-blink-features=AutomationControlled` +
  `ignoreDefaultArgs` (navigator.webdriver: true → false), timezone + viewport khớp desktop,
  **hồ sơ Chromium bền trên đĩa** (token cf_clearance sống qua các lượt — mỗi lượt không
  phải trình diện Cloudflare như người lạ; nằm cạnh worker nên gỡ cài là sạch theo), và
  **cổng sẵn sàng** port từ EnsureReadyAsync — `readinessProbe` đã được port sang
  boardScripts.mjs từ trước mà chưa từng có ai gọi. Giờ bị chặn là nói bị chặn, hết phiên
  là nói hết phiên, trước khi quest đầu tiên chạy.
- Installer chạy lại KHÔNG cần linh phù khi máy đã cài: tái dùng token trong .env cũ —
  nâng cấp là một lệnh trần, không bắt ai phát lại linh phù (nó chỉ hiện một lần lúc phát).
- Đã kiểm trên site thật với cookie thật: parser mới ra 5 cookie (có phiên đăng nhập, hạn
  16/08), /me-cung đứng vững, **#lobby-overview render** — đúng selector từng chết.
  Smoke 66/66 (7 ca mới cho parser).

## 0.12.1 — gọi thẳng là "tài khoản", và nhật ký dọn được

- **"Pháp Khí" → "Tài khoản hoathinh3d".** Giọng trong-thế-giới vẫn giữ ở mọi chỗ khác
  (linh sứ, tàng khố, ngọc giản), nhưng riêng ô này thì cái tên bóng bẩy che mất thứ người
  dùng cần biết ngay: đây là tài khoản game của họ. Nút xoá ghi rõ **"Xoá tài khoản đã
  lưu"** chứ không phải "Xoá tài khoản" — trên chính trang này họ cũng có một tài khoản
  Auto HH3D, và một nút trần trụi là câu mời hiểu nhầm thành xoá danh tính của chính mình.
- **Nút "Dọn nhật ký"** trên Lư Khai Đàn. Xoá THẬT ở phía server chứ không ẩn trong state
  của React: con trỏ nhật ký reset về 0 mỗi lần tải lại trang, nên một phép "xoá" chỉ nằm
  trong trình duyệt sẽ sống lại nguyên vẹn sau một lần F5. Chỉ chạm lượt gần nhất của chính
  người bấm — `clearLatestJobEvents` tự tra job qua `getLatestJob(userId)` thay vì nhận
  `jobId` từ ngoài, nên không tồn tại đường nào xoá nhầm nhật ký người khác.
- Con trỏ nhật ký KHÔNG bị reset sau khi dọn: id của `job_events` là bigserial không dùng
  lại, nên dòng mới vẫn chảy về; reset về 0 chỉ tổ kéo lại đúng những dòng vừa xoá nếu câu
  DELETE về chậm hơn nhịp hỏi tin kế tiếp.

## 0.12.0 — linh sứ tự mang Node theo, người dùng không phải cài gì nữa

- **Node "xách tay".** Installer tải bản Node chính thức vào thư mục cài và chỉ dùng bản đó
  — bỏ hẳn winget/apt/brew, bỏ quyền admin, bỏ cả đoạn nạp lại PATH và câu "mở PowerShell
  MỚI rồi chạy lại". Ngoài việc xoá rào cản, nó xoá luôn một lớp lỗi: linh sứ tự chạy lúc
  đăng nhập, mà PATH lúc ấy khác PATH trong cửa sổ đang mở, nên `node` tìm qua PATH là lỗi
  "chạy tay thì được, tự khởi động thì không". Bản tải về được đối chiếu **SHA-256** với
  `SHASUMS256.txt` của nodejs.org — ta sắp chạy thứ này như một runtime, không tin suông.
- **playwright-core đóng sẵn trong gói**, không qua npm: thuần JS, không phụ thuộc gì, nén
  ~3MB. Đổi lại: không cần npm, không cần ra registry, và trình tải Chromium chính là
  `cli.js` của bản đang chạy — lỗi "Executable doesn't exist" (CLI lệch phiên bản đặt sẵn
  revision khác) trở thành **bất khả thi về mặt cấu trúc**, chứ không chỉ được canh chừng.
- **Gọi tar bằng đường dẫn tuyệt đối `System32\tar.exe`.** Máy có Git for Windows trong PATH
  đưa ta tới GNU tar, thứ đọc `C:\Users\...` thành «máy chủ C» rồi bỏ cuộc — và bỏ cuộc IM
  LẶNG, vì PowerShell không ném lỗi khi lệnh ngoài trả mã khác 0. Triệu chứng hiện ra ba
  bước sau dưới dạng `Move-Item: PathNotFound`, không nói gì về nguyên nhân. Giờ mọi lệnh
  tar đi qua một hàm bọc có kiểm `$LASTEXITCODE`.
- **Gỡ và cài lại giết ĐÚNG cả ba tầng** (run.ps1 → cmd → node), vòng nuôi trước tiên. Chỉ
  giết `node` là sai: vòng nuôi dựng lại nó sau 10 giây, nên cài lại kết thúc với HAI vòng
  nuôi cùng đọc một `.env` — hai linh sứ mang cùng một WORKER_ID, cùng giành job, cùng mở
  browser trên một máy; còn gỡ cài thì để lại một tiến trình quay vô tận và thư mục bị khoá.
- **Cài lại giữ nguyên WORKER_ID** đã có: ID là danh tính trong sổ điểm danh, sinh mới mỗi
  lần cập nhật sẽ để lại một xác linh sứ "vắng mặt" sau MỖI lần, người dùng nhìn vào tưởng
  mình đang nuôi cả đàn.
- **Hai lỗi mã hoá tiếng Việt.** (a) Next phục vụ `.ps1` là `application/octet-stream` không
  kèm charset, mà `Invoke-RestMethod` của PowerShell 5.1 khi thiếu charset thì giải mã
  ISO-8859-1 — chữ trong script hỏng NGAY TRƯỚC KHI `iex` chạy nó ("Cài linh sứ" → "CÃ i
  linh sá»©"). Đã khai `text/plain; charset=utf-8` trong `next.config.ts`. (b) Nhật ký ghi
  bằng `*>>` của PowerShell bị ghi lại thành UTF-16 kèm cả stack trace `NativeCommandError`;
  chuyển sang cho `cmd` đổ thẳng byte. Với một script tải runtime về chạy, một màn hình đầy
  ký tự rác là điều tệ nhất có thể xảy ra cho lòng tin.
- Nhật ký tự cắt khi quá 5MB — mất mạng một đêm là vài chục nghìn dòng "claim lỗi".

## 0.11.0 — sandbox về vườn, linh sứ dọn lên VM tông môn, và trang cài một-lệnh

- **Vercel Sandbox bị bỏ hẳn** (`runners/sandbox.ts`, `policy.ts`, hai script snapshot, dep
  `@vercel/sandbox`, `outputFileTracingIncludes`). Nó thua ở hai chỗ không chữa được bằng
  code: gói Hobby không có cron đủ dày để lái một VM phù du, và một microVM có trần thời
  gian không bao giờ ôm nổi phiên Mê Cung 35 phút — trong khi MỘT worker sống dai trên VM
  Always Free làm được cả hai việc, đơn giản hơn, không tính tiền compute theo lát. Enum
  `runner_kind` giữ nguyên giá trị `sandbox` trong Postgres (job lịch sử còn mang nó; rút
  một giá trị enum đã dùng là một cuộc phẫu thuật không đáng), nhưng không dòng code nào
  còn ghi giá trị đó.
- **Linh sứ tông môn trên Oracle Cloud Always Free** — kit dựng trọn ở `deploy/oracle/`:
  chọn A1.Flex + Ubuntu 24.04 aarch64 (Playwright hỗ trợ chính thức, có Chromium arm64;
  con AMD micro 1GB thì Chromium chết ngạt), `setup.sh` idempotent dựng Node 22 + Chromium
  + systemd, cập nhật = chạy lại đúng một lệnh. VM chỉ mở SSH — worker là kẻ chỉ gọi ra.
- **Linh phù: token worker riêng cho từng đạo hữu.** Trang cài đại trà mà phát WORKER_TOKEN
  toàn cục là trao cho mỗi người quyền đọc cookie game của tất cả — nên token toàn cục rút
  về làm chìa của linh sứ tông môn, còn mỗi đạo hữu cầm linh phù riêng (database chỉ giữ
  SHA-256, bản rõ hiện đúng một lần lúc phát). Scope cắm thẳng vào câu SQL claim (linh sứ
  riêng chỉ thấy hàng chờ của chủ mình) và ba op còn lại đi qua `jobBelongsTo` — thiếu nó
  thì một linh phù hợp lệ bất kỳ complete được job người khác chỉ bằng cách đoán jobId.
  Tài khoản bị khoá thì linh phù mất hiệu lực theo, không cần ai nhớ đi thu hồi.
- **Mục Linh Sứ trên dashboard + cài một lệnh.** Người dùng không cần biết npm là gì:
  panel phát lệnh cài cho Windows (PowerShell) và Linux/macOS, lệnh tải gói
  `/linh-su/goi-linh-su.tgz` — được `buildWorkerBundle.mjs` đóng ở MỖI deploy từ đúng
  engine đang chạy, không tồn tại bản thứ hai để lệch — cài Node/Chromium nếu thiếu, ghim
  đúng phiên bản playwright-core đọc từ trong gói (lệch một nấc là "Executable doesn't
  exist"), đăng ký tự chạy cùng máy (HKCU Run + vbs ẩn cửa sổ — không cần admin; systemd
  user unit + linger; launchd), kèm sẵn uninstall.
- **Sổ điểm danh linh sứ** (bảng `workers`, migration 0005): mỗi lần hỏi việc là một lần
  điểm danh. Dashboard nói thật NGAY LÚC khai đàn là có linh sứ trực hay không — trước đây
  sự thật ấy chỉ lộ ra sau sáu phút im lặng, khi reaper kết liễu job với một dòng lỗi. Hạn
  không-ai-nhận rút từ 6 phút về 2 (worker hỏi mỗi 5 giây, không còn lý do gì để đợi VM
  dựng); `/api/cron` chỉ còn là lưới vệ sinh.

## 0.10.0 — đàm đạo dọn về kho NoSQL, tin có hạn sống, Tông Môn chia tab

- **Tin đàm đạo rời Postgres, sống trong kho NoSQL (Upstash Redis).** Hai loại dữ liệu
  khác nhau cả nhịp ghi lẫn vòng đời: Postgres giữ danh tính và cấu hình — thứ sống lâu,
  cần giao dịch; tin đàm đạo là dòng chảy tần suất cao tự hết hạn theo ngày, không JOIN
  với ai. Hình dạng: mỗi tin một document JSON (kèm TÊN người gửi đóng băng lúc gửi —
  NoSQL không JOIN, và tên tại thời điểm nói vốn trung thực hơn tên sau này đổi thành),
  một ZSET làm mục lục thời gian (phân trang + quét hạn đều là một câu score-range), cảm
  xúc là field hash — thêm/rút nguyên tử, không có đọc-rồi-ghi để mà đua. Ba bảng chat
  trong Postgres đã DROP (migration 0003/0004).
- **Kho chưa tạo không phải lỗi**: mọi đường trả `storeClosed`, API nói 503 kèm lời người
  đọc hiểu, sảnh treo biển 🏮 "chưa khai mở" — phần còn lại của web không việc gì. Tông
  chủ tạo kho qua Marketplace là sảnh tự sống dậy, không đổi một dòng code.
- **Tin tự tan sau N ngày** (mặc định 7) — sảnh là dòng chảy, không phải tàng thư. Quét
  chạy ở nhịp cron và "tiện đường" mỗi 10 phút khi có người đọc sảnh, nên không có cron
  ngoài vẫn sạch. Số ngày do tông chủ đặt trong trang Tông Môn.
- **Trang Tông Môn chia tab** — "Môn Đồ" (sổ bộ cũ) và "Đàm Đạo" (hạn lưu tin); khung tab
  nhận nội dung server-render qua slot, thêm khu cấu hình sau này là thêm một mục vào
  mảng. Tab đổi hiển thị chứ không unmount, bảng môn đồ giữ nguyên scroll và ô tìm kiếm
  đang gõ dở.
- Xuống dòng trong khung chat đổi sang **Alt+Enter** (Enter vẫn gửi); nhãn nơi vận hành
  ghi rõ "Linh sứ túc trực (máy nhà)".
- Cấu hình hệ thống có nhà mới: bảng `app_settings` một-document-JSONB, Zod gác hai chiều
  — cùng triết lý với user_configs.

## 0.9.0 — Tụ Nghĩa Sảnh, đủ 12 nhiệm vụ, và hậu trường rút vào cánh gà

- **Tụ Nghĩa Sảnh — sảnh đàm đạo toàn tông môn** (`/chat`). Gửi/sửa/thu hồi, trả lời có
  trích đoạn, thả cảm xúc (bấm lại là rút), emoji + sticker, gửi ảnh và file (kéo-thả,
  dán từ clipboard), "đang chấp bút…", dải ngày, cuộn ngược lật trang cũ, nút về-cuối đếm
  tin mới. NỘI DUNG tin là document JSONB — hình thù tin churns như hình thù config, mỗi
  kiểu mới mà dùng cột là một migration; media thì KHÔNG vào database: bytes lên kho Blob,
  document chỉ giữ URL. Thu hồi là soft-delete có vết — sảnh chung mà tin biến mất không
  dấu tích là chỗ để gaslight nhau. Realtime bằng poll ~2.5s xin NGUYÊN trang mới nhất:
  tin cũ cũng biến động (sửa, thu hồi, cảm xúc) nên cursor chỉ-tiến sẽ mù; ở quy mô một
  tông môn, một trang mỗi 2.5s là giá rẻ cho việc không phải đồng bộ từng phần. Đã kiểm
  đầu-tới-cuối bằng phiên thật: UTF-8 tròn vành, quote, reaction, sửa, thu hồi, typing,
  upload lên kho thật.
- **Đủ 12 nhiệm vụ như bản desktop.** Mười nhiệm vụ một-công-tắc vào form theo một bảng
  dịch hai cột (key config ↔ tên trong hồ sơ) — thêm nhiệm vụ sau này là thêm một dòng ở
  hai bảng, không thêm code. Hồ sơ nâng lên schema 42 và từ nay SINH BẰNG LỆNH
  `export` của bộ fixture desktop, không chép tay: chép tay theo diff C# là hẹn ngày hai
  bản lệch nhau ở đúng một dấu nháy trong script.
- **Mê Cung thêm "trục xuất nếu không sẵn sàng sau N giây"** (0 = tắt) — ghế của người
  không sẵn sàng là ghế người khác không ngồi được. Đồng hồ tính từ lúc linh sứ NHÌN THẤY
  thành viên lần đầu: tool không làm chứng cho những giây nó không quan sát.
- **Luyện Đan kiểm thu đan lần hai ngay trước khai lô** — mẻ có thể chín trong chính những
  giây lượt này đang bận phân giải, và lượt kiểm đầu đã trôi qua từ trước đó.
- **Hậu trường rút vào cánh gà.** Ô "Nơi vận hành đàn pháp" khoá hẳn (một lựa chọn đang
  phụng sự, một "chưa xuất quan"); mọi text giải thích thôi nhắc hạ tầng — người chơi đọc
  chuyện linh sứ và tàng khố, không đọc chuyện máy ảo và mã hoá. Đã quét trang sống: không
  còn một chữ kỹ thuật nào lộ ra.
- Suite: 62/62. Bảng chat migrate bằng file SQL commit như mọi migration khác.

## 0.8.1 — có đường đặt lại mật khẩu, vì seed cố ý không làm việc đó

- **`npm run db:reset-password <tên>` ra đời.** `db:seed` **cố ý** không đổi mật khẩu của
  tài khoản đã tồn tại — một lệnh seed lỡ tay không được phép reset chìa khoá của hệ thống
  đang chạy. Điều đó đúng, nhưng nó để lại một ngõ cụt có thật: khi mật khẩu trưởng môn thất
  lạc, chạy lại seed chỉ in "đã tồn tại — không đổi gì cả" rồi **thoát 0**, trông y hệt như
  đã làm xong việc. Người dùng gõ mật khẩu mới vào `.env`, chạy seed, thấy màu xanh, và vẫn
  không vào được — không một dòng nào nói rằng mật khẩu chưa hề bị đụng tới.
- Script được làm cho **ồn ào** đúng ba chỗ đã từng cắn dự án này: tên tài khoản phải khai
  tường minh (không mặc định, để không lỡ tay), database được **in ra trước khi ghi** (hai
  database trên cùng một host đã một lần bị nhầm), và mật khẩu đi qua biến môi trường chứ
  không qua tham số dòng lệnh — tham số sẽ nằm lại trong lịch sử shell và hiện trong bảng
  tiến trình.

## 0.8.0 — bảo hoa rơi, footer về đúng đáy, và web vừa mọi màn hình

- **Footer hết lơ lửng.** Trang auth chỉ cao 80dvh để căn giữa lá bài, nên dòng ký tên đứng
  chơ vơ ở vạch 80% màn hình. Sticky footer kiểu cột dọc (body flex-column + margin-top:auto)
  đưa nó về đáy khung nhìn khi trang ngắn, sau nội dung khi trang dài — đo trên trang sống:
  khoảng cách tới đáy tài liệu = 0px ở cả ba trang.
- **Login/Register có nút "← Về Trang Chủ".** Hai trang nghi lễ không mang SiteHeader, nên
  trước đó ai lỡ bước vào chỉ còn nút Back của trình duyệt.
- **Bảo hoa rơi trên trang chủ** — cánh hoa hồng phấn ánh tím của Bảo Hoa tiên tử (Phàm Nhân
  Tu Tiên), vị tiên tử ký tên ở chân trang. Mười hai cánh hai lớp (hồng phấn + tím nhạt),
  rơi nghiêng theo hai chu kỳ lệch pha để không bao giờ thành đàn; pointer-events none nên
  hoa chỉ để ngắm, không chắn một cú bấm nào. Chỉ trang chủ có hoa — sảnh đón thì rắc hoa,
  bàn làm việc thì không.
- **Responsive cho mọi thiết bị.** Đệm trang co theo màn hình (px-4 → sm:px-6), header cho
  phép xuống hàng thay vì ép ngang, hero co chữ ba nấc (3xl/4xl/5xl), veil đệm bằng clamp()
  thay vì 2.5rem cứng từng đẩy tràn ngang máy 360px, bảng thành viên admin đã cuộn ngang từ
  trước. Đo ở 375×812: tràn ngang 0px trên cả ba trang công khai.

## 0.7.0 — cái chờ thức dậy đúng lúc sự kiện xảy ra, và chữ thôi chìm vào trăng

- **`waitForCondition` chuyển từ poll sang MutationObserver trong trang.** Vòng cũ lấy mẫu
  mỗi 300ms qua CDP; một trạng thái tồn tại ngắn hơn nhịp đó — hàng roster loé qua sảnh,
  nút mở khoá trong chớp mắt giữa hai lần re-render — đơn giản là vô hình với nó. Giờ cái
  chờ sống trong trang và được mutation đánh thức NGAY tại sự kiện: đo trên lưới, phần tử
  hiện ở t=600ms thì bước xong ở t=605ms, và một trạng thái chỉ loé 150ms được bắt gọn —
  ca mà vòng poll cũ trượt hẳn. Mê Cung dựng gần như toàn bộ bằng những cái chờ này (sảnh
  đầy dần, phản ứng trục xuất, trận kết thúc), nên đây chính là "quan sát liên tục như
  realtime". Cắt lát 2 giây để lệnh dừng và ngân sách bước vẫn cầm quyền từ bên ngoài;
  tick 400ms trong trang làm lưới an toàn cho thay đổi hiếm hoi không kèm mutation. Bản
  desktop đổi cùng cơ chế, cùng lúc.
- **Chữ và nút bị ảnh nền nuốt được trả lại độ tương phản** — và CHỈ những chỗ bị nuốt.
  Khối chữ hero trang chủ nằm đè đúng lõi trăng sáng nên chữ vàng gradient lẫn vào trăng:
  thêm một tấm veil tối mờ (blur 10px) ôm sát khối chữ, ấn phía trên và ba pillar bên dưới
  vẫn đứng thẳng trên ảnh. Nút ghost ("Nhập Môn", "Đã có đạo hiệu") vốn trong suốt 96% nên
  biến mất trên vệt nước sáng và tán lá vàng: giờ tự mang nền tối mờ + viền đậm hơn, vẫn
  là ghost đứng cạnh nút vàng đặc, nhưng không còn chỗ nào trên ảnh nuốt được nó.
- Suite: 59/59 — bốn ca mới ghim đúng ngữ nghĩa realtime: bắt trạng thái loé 150ms, thức
  dậy sát sự kiện (đo bằng đồng hồ), và timeout vẫn ra một câu có tên.

## 0.6.0 — thành Auto HH3D, và artwork thật thay cho bản dựng lại

- **Đổi tên hiển thị: Jarvis HH3D → Auto HH3D** — title, header, chữ trên trang chủ. Tên
  repo và tên gói giữ nguyên: đường link, remote và lịch sử không việc gì phải gãy theo một
  cái tên hiển thị.
- **Nền và ấn giờ là FILE GỐC**, không phải bản dựng lại. Bản 0.5.0 vẽ xấp xỉ cả cảnh đêm
  lẫn con dấu bằng CSS/SVG vì chưa có file; giờ hai tấm gốc nằm trong `public/`
  (`backdrop.png` — Nam Cung Uyển dưới trăng, `seal.png` — ấn thư pháp), nguyên vẹn từng
  pixel, và toàn bộ trăng-lá-núi-chùa giả cùng font Dancing Script đã dọn đi: hai mặt trăng
  trên một bầu trời là thứ không cứu được. Không phủ lớp tối lên ảnh — header và card tự
  mang nền mờ của chúng, nên ảnh được để yên đúng như yêu cầu.
- Ấn hiển thị qua `next/image` với `priority`: con dấu luôn đứng đầu màn hình, để lazy thì
  nó là thứ nhấp nháy vào sau cùng ở đúng chỗ mắt nhìn trước tiên. Optimizer phục vụ bản
  ~120px, không đẩy nguyên tấm 2.3MB xuống trình duyệt.
- Chữ mới trên trang chủ: "Nhật Ký Tu Luyện" nói giọng tu chân ("log bằng ngôn ngữ nhân
  tộc"), khối "Tông Môn Nghiêm Cẩn" thêm dòng "Chỉ dành cho thành viên Lạc Vân Tông", và
  chân trang ký "© 2026 Bảo Hoa tiên tử. All rights reserved."

## 0.5.0 — hai hạng tài khoản, và trang web khoác áo đêm trăng

- **Nhiệm vụ tách hai tab: VIP và Thường** — theo đúng cách site chia tài khoản. Mọi nhiệm
  vụ hiện có đều được ghi trên tài khoản VIP nên nằm cả bên tab VIP; tab Thường thành thật
  là chỗ giữ chỗ, flow cho tài khoản thường sẽ về sau. Tab chỉ đổi hiển thị chứ không
  unmount: các ô nhập phải luôn trong DOM để FormData lúc lưu gom đủ giá trị — unmount tab
  VIP rồi bấm lưu từ tab Thường là lặng lẽ tắt hết nhiệm vụ.
- **Linh sứ tự nhận ra hạng tài khoản**, không bắt người dùng khai. Tín hiệu là thẻ Phúc Lợi
  VIP `#nv-pt-vip-quest` trên hub — site chỉ phục vụ thẻ này cho tài khoản VIP. Probe trả
  ba đáp án và đáp án thứ ba là thứ đắt nhất: `null` khi CHƯA CHỨNG MINH ĐƯỢC sự vắng mặt.
  Hub render làm hai đợt (bốn thẻ đầu tới ngay, đợt chứa thẻ VIP tới sau ~2.5 giây — đo từ
  bản ghi thực địa), nên một probe vội sẽ phán "thường" ngay trong khe hở đó và một tài
  khoản VIP mất trọn chu kỳ. Sự vắng mặt chỉ được tính khi một thẻ CÙNG ĐỢT đã có mặt.
  Chính suite fixture bên desktop bắt được lỗi này trước khi nó kịp chạy thật (ca V6).
- Mọi ngả mù — hub không mở được, probe không trả lời kịp — đều đổ về VIP: đó là hạng duy
  nhất hồ sơ hiện có được viết cho, và đoán nhầm "thường" là lặng lẽ bỏ trống lượt của
  người ta.
- `requiresVip` vắng mặt trong hồ sơ cũ được đọc là TRUE, cùng chiều với bản desktop, cùng
  lý do.
- **Ấn tông môn vẽ lại theo mẫu thư pháp**: "Phàm nhân tu tiên" ba dòng bút lông vàng kim
  (Dancing Script, subset vietnamese — font script thiếu subset sẽ rơi về font hệ thống ở
  đúng những ký tự có dấu), lồng vòng tròn kép chấm-rời-xoay-chậm + nét liền.
- **Nền chuyển thành đêm trăng**: trăng lớn toả quầng ba lớp lệch phải, trời xanh mực, dãy
  núi và thuỷ đình + chùa nhỏ thắp đèn ấm ở chân trời, mặt nước loang vệt trăng, chín chiếc
  lá vàng rơi theo nhịp riêng (hai chu kỳ nguyên tố giữ chúng không bao giờ khoá pha thành
  đàn). Thuần CSS/SVG — không tải một tấm ảnh nào.
- Suite: 55/55 (`npm run smoke`).

## 0.4.1 — tách lịch sử ra khỏi README

- Lịch sử phát hành chuyển sang chính file này. README đã phình tới mức phần hướng dẫn bị
  chôn dưới lịch sử, mà hai thứ đó phục vụ hai lúc khác nhau: README đọc khi đang dựng hệ
  thống, changelog đọc khi đang truy một hành vi lạ về nguồn gốc của nó. Bản desktop tách
  cùng lúc và cùng lý do — README bên đó có 1828 dòng thì 1440 dòng là changelog.

## 0.4.0 — người dùng chọn được nơi chạy, nhưng sandbox còn là cổng hẹp

- **Ô "Nơi vận hành đàn pháp" giờ mặc định linh sứ máy nhà**, và lựa chọn sandbox bị khoá
  với mọi tài khoản trừ tông chủ. Lý do đứng sau cái khoá: mỗi lát sandbox là một máy ảo
  tính tiền trên tài khoản Vercel dùng chung, và chừng nào chưa đo được chi phí theo từng
  người thì mở rộng là mở một vòi không có đồng hồ. Mở lại cho tất cả = trả về `true` trong
  `sandboxAllowedFor()`, một chỗ duy nhất mà cả ba tầng dưới đây đều hỏi.
- **Ràng buộc sống ở ba tầng, không phải ở form.** Form làm mờ lựa chọn và nói vì sao mờ;
  action đọc vai trò từ phiên rồi ép lại lúc lưu, vì `disabled` chỉ là một thuộc tính HTML
  và một POST dựng tay chẳng đi qua form lần nào; `decideRunner` kiểm lại lúc khai đàn, đọc
  quyền từ **dòng user**. Tầng thứ ba mới là tầng cần nhất: `sandbox` từng là giá trị **mặc
  định**, nên mọi document đã nằm trong database đều đang mang đúng chữ đó, và chúng không
  đi qua form lần nào. Nó cũng khiến việc tông chủ hạ quyền ai đó có hiệu lực ngay ở lượt kế
  tiếp, không phải chờ người đó mở form lưu lại.
- Quyền **không** được lấn át hình dạng nhiệm vụ: Mê Cung vẫn về máy nhà kể cả với tông chủ,
  vì mất VM giữa trận là bốn người khác mất lượt oan.
- **Sửa một lỗi hoán chỗ suýt gây mất đồ.** Form ghi "Không phân giải (giữ tất cả)" bằng giá
  trị `5`, trong khi lớp dịch đọc con số là "giữ từ N sao trở lên". Đan chỉ rơi 1–4 sao, nên
  "giữ từ 5" là **phân giải sạch** — người dùng bấm giữ tất cả rồi mất tất cả, không một
  dòng lỗi nào để lần ra. Giá trị đúng là `1`; cả hai mốc giờ có ca kiểm riêng.
- Suite: 51/51 (`npm run smoke`).

## 0.3.0 — engine thật thay cho vòng chờ giả, và nó dùng chung hồ sơ với bản desktop

- **Hai worker thôi là khung.** Trước đó giao thức, nhịp tim, dừng an toàn và tường thuật
  đều chạy được nhưng chưa từng chạm game; giờ chúng chạy bộ thông dịch thật.
- **Điều đáng nói không phải "đã port", mà là port cái gì.** Hồ sơ quest không phải cấu hình
  — nó là *tri thức về site*, mỗi selector là một buổi tối ngồi xem trang thật và vài cái là
  cả một đêm hỏng việc mới rút ra. Nên web không chép lại tri thức ấy: nó đọc thẳng
  `profile.json` schema 41 mà bản desktop đang chạy, và chỉ bộ thông dịch (13 loại bước × 6
  loại điều kiện) được viết lại bằng JS. Site đổi marker thì sửa một chỗ, không phải hai.
- **Ba lỗi port do lưới hồi quy bắt, đều là loại không tự kêu:**
  - Playwright bản .NET tự **gọi** một chuỗi hình dạng `() => {…}`; bản JavaScript đánh giá
    nó ra một function rồi trả `undefined`. Mọi script trong hồ sơ đều viết dạng đó. Để
    nguyên thì mọi bước `evaluateJavaScript` im lặng trả undefined — toàn bộ tường thuật Mê
    Cung, mọi quyết định trục xuất, mọi lần đọc bảng điểm đều mất tiếng, và không có một
    dòng lỗi nào để lần ra.
  - `\b` của JavaScript chỉ biết `[A-Za-z0-9_]`, nên sau chữ "giờ" — kết thúc bằng "ờ" — nó
    không thấy ranh giới nào và "còn 2 giờ 5 phút" đọc ra 5 phút. Bản C# dùng cùng regex mà
    vẫn đúng vì `\w` của .NET nhận cả chữ Unicode. Hậu quả không phải một ngoại lệ mà là một
    lịch sai, lặp lại mỗi lần.
  - Một ngưỡng HP người dùng tự gõ, nếu không có trong danh sách lựa chọn, sẽ rơi về lựa
    chọn đầu tiên — tức "Không trục xuất". Người ta gõ 250.000 rồi ngồi xem cả lượt không
    đuổi ai. Giờ giá trị lạ được nhận nguyên văn qua `allowCustom`, và việc đó được kể lại.
- **Các probe in-page chuyển từ chuỗi sang hàm thật**, vì Playwright bản JS nhận thẳng
  function. Dạng chuỗi bắt mọi `\s`, `\p{L}`, `${` phải escape thêm một tầng, và chỗ nguy
  nhất là bảng phân loại nút popup — regex hỏng ở đó nghĩa là bấm "Huỷ" thay vì "Đồng ý".
- **Ảnh VM chuyển từ agent-browser sang playwright-core + Chromium cùng phiên bản**, cài tại
  thư mục làm việc chứ không `-g`: Node giải bare specifier bằng cách đi ngược cây thư mục,
  một gói global không nằm trên đường đi đó. Kèm `scripts/verifySandboxSnapshot.mts`, vì một
  ảnh hỏng **không kêu lúc chụp** — nó kêu trên production, trong một VM đã tự huỷ, sau khi
  người dùng bấm nút.
- Thêm `npm run smoke`: lưới hồi quy chạy trên Chromium thật, trước một trang thật. Mỗi ca
  là một chuyện đã xảy ra một lần rồi.

## 0.2.0 — ghi lại những cái bẫy của lần deploy đầu tiên

- **Bẫy `DATABASE_URL`.** Integration Neon của Vercel tự tạo biến này trỏ vào database *mặc
  định* của project (`neondb`), không phải `jarvis`. Nguy ở chỗ nó không gãy: `db:migrate`
  chạy trót lọt vào nhầm database, app lên vẫn đăng nhập được bằng dữ liệu sai, nên chẳng có
  gì kêu lên — chỉ có người ngồi tự hỏi sao mật khẩu vừa đặt lại không đúng. Đây chính là
  cách bốn bảng rác trong `neondb` ra đời. README giờ nêu đích danh cái bẫy, kèm câu lệnh hỏi
  thẳng database "mày là ai".
- **`WEB_URL` không hề có trong `.env.example`**, dù thiếu nó thì sandbox từ chối chạy: VM
  sinh ra bên ngoài Vercel nên không có cách nào tự đoán ra tên miền của bạn.
- **README quả quyết `vercel.json` "chạy mỗi phút"**, trong khi file ghi `0 3 * * *` — tàn
  tích từ trước lúc biết gói Hobby chỉ cho cron mỗi ngày một lần. Đọc nhầm chỗ này thì tưởng
  sandbox tự chạy liên tục, mà thật ra sau lát đầu tiên sẽ không ai gõ cửa nữa.
- `createSandboxSnapshot.mts` thôi đòi token cá nhân: sau một lần `vercel env pull`, `.env`
  đã có `VERCEL_OIDC_TOKEN` và SDK tự dùng được.

## 0.1.0 — control plane đầu tiên

- **Web không bao giờ tự mở browser.** Bấm Khai Đàn = ghi một dòng `automation_jobs` trạng
  thái `queued`. Function của Vercel sống theo request và không thể nuôi một phiên Chromium
  35 phút; nên web giữ *ý định* của người dùng trong database, còn việc mở browser thật do
  một linh sứ ở máy khác làm. Trình duyệt của người dùng chỉ là cái điều khiển từ xa — đóng
  nó đi không thay đổi gì.
- **Hai runner sau một giao diện chung, chọn theo hình dạng thời gian của nhiệm vụ.** Luyện
  Đan Đường (mỗi lượt vài phút, nghỉ ~26 phút) hợp một VM phù du; Mê Cung (chờ đủ 5 người
  thật rồi đánh liền 35 phút, một phiên browser không đứt được) **bắt buộc** máy nhà. Chính
  sách phủ quyết lựa chọn của người dùng và **ghi rõ lý do** vào nhật ký, không âm thầm làm
  khác ý.
- **Cookie game mã hoá AES-256-GCM at-rest**, IV mới mỗi lần, phong bì `v1.<iv>.<tag>.<ct>`.
  Cookie đi **một chiều**: không bao giờ trả về trình duyệt — một bí mật đã mã hoá trong
  database mà vẫn render vào HTML mỗi lần mở trang thì coi như chưa mã hoá. UI chỉ hiện
  "đã có / chưa có" cùng một ô thay thế; để trống là giữ nguyên. Giải mã đúng **một lần**,
  tại `/api/worker`, sau khi linh sứ đã xác thực bằng `WORKER_TOKEN`.
- **Sandbox chạy được trên gói Hobby nhờ đảo vai.** Function không chờ VM: nó dựng VM,
  `writeFiles` một worker script, `runCommand({ detached: true })`, rồi trả về trong vài
  giây. VM sống bằng timeout của chính nó và tự gọi `/api/worker` bằng đúng giao thức bốn
  thao tác mà worker máy nhà dùng. Nhờ vậy trần 60 giây của function Hobby thành vô hại, và
  hai runner là hai hiện thân của **một** hợp đồng.
- **Hai giới hạn gói Hobby đụng phải, né bằng thiết kế chứ không bằng cách trả tiền:** cron
  chỉ 1 lần/ngày (nên bấm Khai Đàn thả sandbox ngay, không đợi nhịp) và function chỉ sống 60
  giây (nên không bao giờ `await` sandbox trong route).
- Config người dùng là JSONB trong chính Postgres, Zod validate **cả hai chiều** — document
  viết bởi một bản deploy cũ vẫn trở về đúng hình thù hôm nay, defaults điền đủ. Đó là bản
  sinh đôi của một migration schema, dành cho dữ liệu không có schema.
