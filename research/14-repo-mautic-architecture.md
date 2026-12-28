# Mautic Architecture Study & Lean Rust Lifecycle Engine (`gtm-lifecycle` / `gtm-autopilot`)

> **Scope & Epistemic Boundary:** Statements tagged **[Verified]** are grounded directly in the local clone at `/tmp/gtm-sources/mautic` (Mautic `7.3.0`, commit `d40ba02`, `GPL-3.0`, PHP `>=8.4`, Symfony `~8.2`, MySQL `8.4+` / MariaDB `10.11+` per `composer.json` and `app/release_metadata.json`). Statements tagged **[Recommended]** are clean-room Rust architectural specifications for our unified Marketing + GTM + AEO + SEO + UGC autopilot platform. **Licensing constraint:** Mautic is `GPL-3.0`; our Rust implementation MUST be clean-room (domain concepts only, zero copied code or schemas).

---

## 1. Core 10-Bundle Inventory & Footprint **[Verified]**

Mautic spans **29 bundles** under `app/bundles/`. The 10 lifecycle-critical bundles alone comprise **2,150 PHP files** (**1,248 non-test source files**), reflecting heavy Symfony/Doctrine ORM, FormType, EventListener, and CLI-cron scaffolding:

| Bundle (`app/bundles/...`) | PHP Files (Src / Total) | Core Entities & Tables | Key Services / Execution Primitives |
|---|---|---|---|
| `CampaignBundle` | 187 / 313 | `Campaign` (`campaigns`), `Event` (`campaign_events`), `LeadEventLog` (`campaign_lead_event_log`), `FailedLeadEventLog`, `Summary` | 4 executioners (`Kickoff`, `Scheduled`, `Inactive`, `RealTime`), `EventScheduler`, `MembershipBuilder`, `OptimisticLockTrait` |
| `LeadBundle` | 505 / 807 | `Lead` (`leads`), `LeadList` (`lead_lists`), `ListLead` (`lead_lists_leads`), `DoNotContact` (`lead_donotcontact`), `FrequencyRule` (`lead_frequencyrules`), `Company`, `UtmTag`, `LeadDevice` | `ContactSegmentQueryBuilder`, `ContactMerger`, `ContactTracker`, `CustomFieldColumn`, `PeakInteractionTimer`, `UpdateLeadListsCommand` |
| `EmailBundle` | 218 / 362 | `Email`, `Stat` (`email_stats`), `StatDevice`, `EmailReply`, `Copy` | `MailHelper`, `SendEmailToContact`, `BotRatioHelper`, `TransportCallback`, `MonitoredEmail/Processor/Bounce` |
| `FormBundle` | 140 / 222 | `Form`, `Field`, `Action`, `Submission`, `SubmissionTotal` | `FormModel` (dynamic per-form `form_results_{id}_{alias}` DDL), `SubmissionModel`, `ProgressiveProfiling/DisplayManager`, `BlockedFreeEmailProvidersHelper` |
| `PageBundle` | 82 / 140 | `Page`, `Hit`, `Redirect`, `Trackable`, `VideoHit` | `TrackableModel` (URL rewriting + UTM tagging + `UntrackableUrlsEvent`), `RedirectModel`, `PageModel` |
| `PointBundle` | 65 / 93 | `Point` (`points`), `Group`, `GroupContactScore` (`point_group_contact_score`), `Trigger` (`point_triggers`), `TriggerEvent`, `LeadPointLog` | Multi-group scoring (`PointGroupModel`), action point deltas (`repeatable`), threshold triggers (`TriggerModel`) |
| `StageBundle` | 30 / 40 | `Stage` (`stages`), `LeadStageLog` | Ordered lifecycle stages enforced by unique `weight` (`#[UniqueEntity(fields: ['weight'])]`) |
| `WebhookBundle` | 42 / 64 | `Webhook`, `Event`, `WebhookQueue`, `Log` | `Http/Client` (HMAC-SHA256 `Webhook-Signature`, `PrivateAddressChecker` SSRF guard), `WebhookModel` (auto-kill circuit breaker on `410` / `isSick`), `WebhookKillNotificator` |
| `ChannelBundle` | 40 / 56 | `Channel`, `Message`, `MessageQueue` | `MessageQueueModel` (`processFrequencyRules`, priority deferral queue), `PreferenceBuilder` |
| `DynamicContentBundle` | 39 / 53 | `DynamicContent` (`dynamic_content`), `DynamicContentLeadData`, `Stat` | Named `slot_name` personalization (campaign vs filter-driven), `NoNestingValidator`, A/B variants |

---

## 2. Battle-Tested Domain Primitives Worth Preserving **[Verified]**

1. **Contacts, Anonymous-to-Known Stitching & Transactional Deduplication (`LeadBundle`)**
   - `Tracker/ContactTracker.php` resolves active contacts while honoring opt-out (`Blocked-Tracking` cookie and `TrackingPreference`), linking anonymous device sessions (`LeadDevice`) to identified records.
   - `Deduplicate/ContactMerger.php` executes merges inside a DB transaction (`wrapInTransaction`): keeps the newest `last_active`, oldest non-null `date_identified`, newest non-empty profile field via `MergeValueHelper::getMergeValue()`, unions IP history/tags/companies, transfers owner/stage only if winner lacks one, records a `MergeRecord`, and deletes the loser.
2. **Dynamic Segments with Manual-Override Safety (`LeadBundle/Segment`)**
   - `Segment/Query/ContactSegmentQueryBuilder.php` compiles nested segment filters to SQL (preferring read replicas via `PrimaryReadReplicaConnection`), validates against circular segment references (`getResolutionPlan`), and explicitly preserves human overrides on `lead_lists_leads` via `manually_added` and `manually_removed` flags (`addManuallySubscribedQuery`, `addManuallyUnsubscribedQuery`). Dynamic recalculation never re-adds a contact who was manually removed.
3. **Campaign Execution Semantics: Actions, Decisions, Conditions & Rotations (`CampaignBundle`)**
   - `Entity/Event.php` models three node primitives: **Action** (side effect), **Condition** (instant attribute/state check branching `yes`/`no`), and **Decision** (waits for an external contact behavior: positive `yes` path runs immediately; negative `no` path runs after an inactivity timeout).
   - Scheduling supports four trigger modes (`immediate`, `interval`, `date`, `optimized`) plus quiet hours (`trigger_restricted_start_hour`/`stop_hour`), day-of-week masks (`trigger_restricted_dow`), and `trigger_window`. `EventScheduler.php` also models `RepublishBehavior` (`COUNT_ALL_TIME`, `RESTART_ON_PUBLISH`, `COUNT_ONLY_WHILE_PUBLISHED`) so paused campaigns do not blast overdue steps on resume.
   - `Entity/LeadEventLog.php` enforces `UNIQUE(event_id, lead_id, rotation)` alongside `Campaign::$allowRestart` and `OptimisticLockTrait`, giving idempotent re-entry for repeatable workflows (e.g., recurring winback or creator campaigns) and preventing duplicate execution under concurrent workers.
   - `LeadBundle/Services/PeakInteractionTimer.php` computes per-contact optimal send hours and top days-of-week from the last 60 days of email opens, page hits, and form submissions (`MIN_INTERACTIONS = 5`, falling back to `09:00–12:00` Tue/Mon/Thu in the contact's timezone).
4. **Multi-Dimensional Lead Scoring & Ordered Lifecycle Stages (`PointBundle`, `StageBundle`)**
   - Beyond a single scalar `Lead::$points`, `PointBundle/Entity/GroupContactScore.php` (`point_group_contact_score`, composite PK `(contact_id, group_id)`) enables **independent score dimensions** (e.g., ICP Fit vs Product Intent vs Creator Affinity). `Stage.php` enforces linear funnel progression via unique `weight` + `LeadStageLog` audit history.
5. **Frequency Caps Coupled to a Priority Deferral Queue (`LeadBundle`, `ChannelBundle`)**
   - `LeadBundle/Entity/FrequencyRule.php` models per-contact, per-channel limits (`frequency_number` per `DAY`/`WEEK`/`MONTH`), `preferred_channel`, and vacation pauses (`pause_from_date`..`pause_to_date`).
   - Crucially, `ChannelBundle/Model/MessageQueueModel.php::processFrequencyRules()` checks channel defaults and per-contact rules against send logs (`email_stats`) and **defers capped sends into `message_queue`** with `priority`, `max_attempts`, and `scheduled_date` rather than silently dropping messages.
6. **Channel-Scoped DNC & One-Click Unsubscribe Compliance (`LeadBundle`, `EmailBundle`)**
   - `LeadBundle/Entity/DoNotContact.php` (`lead_donotcontact`) separates suppression per channel with typed reasons: `IS_CONTACTABLE (0)`, `UNSUBSCRIBED (1)`, `BOUNCED (2)`, `MANUAL (3)`, plus `channel_id` attribution and audit comments.
   - `EmailBundle/Helper/MailHelper.php` automatically injects RFC 8058 headers (`List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click`) and supports per-email untracked sends (`Stat::UNTRACKED_HASH_PREFIX = 'untracked-'` suppressing pixel injection).
7. **Bot-Aware Open/Click/Bounce Tracking & Hardened Webhooks (`EmailBundle`, `PageBundle`, `WebhookBundle`)**
   - `EmailBundle/Helper/BotRatioHelper.php` scores every open/click hit across 3 signals (`hit_time - date_sent < 2s`, blocked IP CIDR list, Matomo `DeviceDetector::isBot()` / blocked UA list) and rejects hits when `points / 3 >= 0.6`—critical against email security scanners (Proofpoint, Mimecast) triggering false campaign branches.
   - `EmailBundle/Model/TransportCallback.php` and `MonitoredEmail/Processor/Bounce.php` record bounce details on `email_stats` (`MAX_OPEN_DETAILS = 1000`, `RETRY_COUNT = 5` soft-to-hard escalation) and automatically append `DoNotContact::BOUNCED`.
   - `PageBundle/Model/TrackableModel.php` rewrites channel links into `Redirect` + `Trackable` records with UTM injection and `disable-tracking` escapes.
   - `WebhookBundle/Http/Client.php` signs JSON payloads with `base64(HMAC-SHA256)` (`Webhook-Signature`) and blocks internal IPs via `PrivateAddressChecker` (`PrivateAddressException`). `WebhookModel.php` implements an automatic circuit breaker: HTTP `410 Gone` or failing ratio (`isSick` over `disableLimit`) kills the webhook and fires `WebhookKillNotificator`.
8. **Progressive Profiling Forms & Named Slot Personalization (`FormBundle`, `DynamicContentBundle`)**
   - `FormBundle/ProgressiveProfiling/DisplayManager.php` caps visible inputs via `progressiveProfilingLimit` while prioritizing `alwaysDisplay` fields (`DisplayCounter`), avoiding long high-friction forms on repeat visits; `BlockedFreeEmailProvidersHelper.php` filters consumer domains for B2B capture.
   - `DynamicContentBundle/Entity/DynamicContent.php` attaches filter-based or campaign-based variants to a named `slot_name` (guarded by `Validator/Constraints/NoNestingValidator.php`) so landing pages and emails swap hero copy or CTAs per segment without duplicating templates.

---

## 3. Complexity to Deliberately Eliminate **[Verified -> Recommended]**

| Verified Mautic Bottleneck / Source Evidence | Why It Hurts Performance & Autopilot UX | Deliberate Elimination in `gtm-lifecycle` |
|---|---|---|
| **Runtime SQL DDL on `leads` & per-form tables** (`LeadBundle/Field/CustomFieldColumn.php` catching MySQL `ER_TOO_BIG_ROWSIZE` 1118; `FormBundle/Model/FormModel.php` creating `form_results_{id}_{alias}` + 3 orphan-table cleanup CLI commands) | Locks hot tables, explodes schema catalog, requires background DDL daemons and custom field hydration boilerplate. | Fixed relational core columns + PostgreSQL `JSONB` (`attributes`, `submission_payload`) with GIN and partial expression indexes. Zero runtime DDL. |
| **Cron-polled batch architecture** (25+ CLI commands across bundles: `mautic:segments:update`, `mautic:campaigns:update`, `mautic:campaigns:trigger`, `mautic:messages:send`, `mautic:webhooks:process`, `ResumeStuckCampaignCommand`) | 5–15 min automation lag, lock files (`ModeratedCommand`), N+1 Doctrine ORM batch hydration, full-table `InactiveExecutioner` scans. | Continuous event-driven Tokio workers + Postgres `FOR UPDATE SKIP LOCKED` job wheel (or NATS JetStream). Explicit per-enrollment timeout rows replace inactivity scans. |
| **Opaque PHP `serialize()` DB columns** (`Event::$properties`, `LeadEventLog::$metadata`, `Stat::$tokens`, `Stat::$openDetails`, `Point::$properties` mapped as Doctrine `type: 'array'`) | Unqueryable in SQL, unportable across languages, brittle across upgrades, unsafe deserialization surface. | Versioned Rust enums/structs stored as typed `JSONB` with `serde` tagged variants and strict schema validation. |
| **Tree-only campaign graph + Jump-to-Event hacks** (`Event::$parent` + `decision_path` + `redirect_event_id` + `CampaignActionJumpToEventSubscriber` + `RealTimeExecutioner` v2.14 self-healing hack) | Forces awkward workarounds for re-converging branches, live edits, and loop exits. | Immutable versioned **true DAG** (`nodes` + `edges` with `ConditionBranch`/`DecisionMatched`/`DecisionTimedOut`) with clean version pinning per enrollment. |
| **Overlapping engines & monolithic CMS/IMAP** (`PointBundle/Trigger` duplicating `CampaignBundle`; `PageBundle` GrapesJS CMS; `MonitoredEmail` IMAP polling; `MessengerBundle` only handling 2 hit types) | Doubles rule surfaces, bloats bundle count (1,248 src PHP files), maintains legacy IMAP parsers when ESPs push signed webhooks. | Single unified automation DAG + ESP webhook ingest (SES/Resend/Postmark) + Brand-DNA template renderer. Drop GrapesJS CMS & IMAP polling entirely. |
| **Blank-canvas admin setup** (Manual segments, fields, stages, point actions, emails, and DAG wiring before sending a single message) | Violates our 60-second spoonfed UX; founders abandon Mautic before Day-1 launch. | Pre-wired `gtm-autopilot` blueprint compiler auto-hydrated from `BrandDna`, gated by our Linear-speed Triage Inbox & Trust Ladder. |

---

## 4. Lean Rust Lifecycle & Automation Subsystem (`gtm-lifecycle` / `gtm-autopilot`) **[Recommended]**

### 4.1 Workspace Crate Topology & Event-Driven Flow

```mermaid
flowchart LR
    Ingest["gtm-tracking (Axum Edge: /t/o, /t/c, /t/u, /v1/events, /hooks/esp)"] --> BotFilter["BotRatio and Signature Guard (<2s delta, UA/IP, HMAC)"]
    BotFilter --> EventBus["Postgres Outbox / NATS JetStream (TouchEvent Stream)"]
    EventBus --> SegEval["gtm-segment (Incremental AST Eval + SQL Reconciler)"]
    EventBus --> Dag["gtm-dag (Tokio Workers: SKIP LOCKED Timer + Real-Time Router)"]
    SegEval --> Dag
    Autopilot["gtm-autopilot (BrandDna -> Blueprint Compiler + Triage Gate)"] --> Dag
    Dag --> Guard["gtm-delivery Compliance Pipeline (DNC -> FreqCap/Pause -> PeakTime -> Sign/Track)"]
    Guard --> Channels["ESP (Resend/SES) / SMS / Signed Webhooks / Creator DM"]
```

- **`gtm-lifecycle-core`**: Zero-I/O domain types, `SegmentExpr` predicate AST, `DagGraph` validator (cycle check + orphan check + schema version), `ScoreVector`, `DncReason`, `FrequencyPolicy`.
- **`gtm-segment`**: Compiles `SegmentExpr` into both (a) an **in-memory evaluator** (`<50 µs/contact`) triggered on every contact/event mutation for instant segment enter/exit events, and (b) parameterized SQL (`sqlx`) for time-decay predicates (`last_active < now() - 21d`). Respects `ManualOverride::{Pinned, Excluded}` on `segment_memberships`.
- **`gtm-dag`**: Single unified Tokio state machine replacing Mautic's 4 separate executioners (`Kickoff`, `Scheduled`, `Inactive`, `RealTime`). Entering a `Decision` node writes ONE row in `dag_waits (enrollment_id, node_id, expected_event_kind, deadline_at)`. If the matching `TouchEvent` arrives before `deadline_at`, an atomic `UPDATE ... WHERE status = 'waiting'` advances the `yes` edge immediately; if the timer wheel reaches `deadline_at` first, the `no` edge fires—**zero race conditions and zero full-table inactivity scans**.
- **`gtm-delivery`**: Mandatory middleware pipeline before any outbound dispatch:
  1. **Hard DNC gate**: checks `dnc_entries(workspace_id, contact_id, channel)` — aborts on `Unsubscribed | Bounced | Complained | Manual`.
  2. **Frequency cap & pause gate**: checks `frequency_rules` + workspace default cap against rolling window counts in `outbound_stats`; if exceeded or paused, enqueues into `deferred_messages` with `(priority, next_eligible_at, max_attempts)`.
  3. **Peak send-time optimizer**: computes contact's top interaction hour/day over trailing 60d (cached in `contacts.peak_window` JSONB, default `09:00–12:00` local Tue/Mon/Thu) when step specifies `TriggerTiming::Optimized`.
  4. **Compliance & tracking wrapper**: injects RFC 8058 `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, signs unsubscribe/click tokens with BLAKE3/HMAC-SHA256, rewrites links via `trackable_links`, and enforces SSRF-safe DNS/IP pinning (`is_global()`) + `410`/error-ratio circuit breaker on outbound webhooks.
- **`gtm-tracking`**: Lightweight `axum` edge handlers writing telemetry asynchronously in batches (`mpsc` -> Postgres `COPY`/unnest), filtering bot hits (`BotRatioFilter`: `<2s` post-send delta, scanner IP/UA rules, Apple MPP flag) so bot opens are logged as `is_suspected_bot = true` and **never trigger campaign decisions or inflate lead scores**.
- **`gtm-autopilot`**: Compiles `BrandDna` (voice, ICP, value props, proof points, URLs) + detected business model (`SaaS`/`Ecom`/`Creator`/etc.) into concrete, ready-to-approve blueprint instances, routing generated email/DM copies through the Auditor Gate (`SHIP`/`FIX`/`BLOCK`) and Trust Ladder before enabling live sends.

### 4.2 Core Rust Domain Types & Minimal Postgres Schema

```rust
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum DagNode {
    Action(ActionSpec),          // SendEmail, DeferWebhook, AddScore, SetStage, EmitUgcBrief
    Condition { expr: SegmentExpr, yes: NodeId, no: NodeId },
    Decision {
        expect: TouchMatcher,    // EmailClicked, EventFired("aha_event"), Replied, BriefAccepted
        timeout: Duration,       // Explicit deadline replaces Mautic's InactiveExecutioner scan
        on_match: NodeId,
        on_timeout: NodeId,
    },
    Delay(TriggerTiming),        // Immediate | Interval(Duration) | Windowed{..} | PeakOptimized
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum DncReason { Unsubscribed, HardBounced, SoftBounceExhausted, Complained, Manual }

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ScoreDimension { Fit, Intent, Engagement, CreatorAffinity }
```

**Core tables (10 lean tables vs Mautic's 80+):**
1. `contacts (id UUID PK, workspace_id, email, external_id, stage_weight SMALLINT, timezone, peak_window JSONB, attrs JSONB, merged_into UUID, last_active_at)` + GIN index on `attrs` and unique `(workspace_id, lower(email))`.
2. `contact_scores (contact_id, dimension SMALLINT, score INT, updated_at)` — composite PK `(contact_id, dimension)` (preserves Mautic's `GroupContactScore` multi-axis scoring).
3. `dnc_entries (workspace_id, contact_id, channel SMALLINT, reason SMALLINT, source_ref, created_at)` — composite PK `(workspace_id, contact_id, channel)`.
4. `frequency_rules (workspace_id, contact_id, channel SMALLINT, max_count SMALLINT, window_secs INT, pause_until)` + workspace defaults.
5. `segments` & `segment_memberships (segment_id, contact_id, override SMALLINT /* None|Pinned|Excluded */, entered_at)`.
6. `blueprints (id, workspace_id, slug, version INT, dag JSONB, republish_policy SMALLINT, allow_restart BOOL, status)`.
7. `enrollments (id, blueprint_id, blueprint_version, contact_id, rotation INT, status, entered_at)` — `UNIQUE(blueprint_id, contact_id, rotation)`.
8. `dag_jobs (id, enrollment_id, node_id, job_kind /* Execute|DecisionWait */, expect_event, run_at, status, attempts)` — partial index `WHERE status = 'pending'` for O(log N) `FOR UPDATE SKIP LOCKED` workers.
9. `outbound_stats (id, workspace_id, contact_id, channel, tracking_hash UNIQUE, sent_at, opened_at, clicked_at, is_suspected_bot, bounce_kind, retry_count)` + `trackable_links`.
10. `deferred_messages (id, workspace_id, contact_id, channel, priority SMALLINT, payload JSONB, next_eligible_at, attempts, max_attempts)` + `webhooks` / `webhook_deliveries`.

### 4.3 Concurrency, Idempotency & Edge-Safety Invariants

- **Atomic Decision vs. Timeout Resolution (Zero Race Conditions):** Instead of Mautic's split `RealTimeExecutioner` + `InactiveExecutioner` (which requires `OptimisticLockTrait` retries and full-table scans), every `Decision` node inserts a single `dag_jobs` row with `job_kind = 'decision_wait'` and `run_at = now() + timeout`. Both the real-time event handler and the timer worker race on the same row:
  ```sql
  -- Real-time match path (first writer wins; timer worker becomes a no-op)
  UPDATE dag_jobs
     SET status = 'matched', resolved_at = now()
   WHERE id = $1 AND status = 'pending' AND job_kind = 'decision_wait'
  RETURNING enrollment_id, node_id;

  -- Timer wheel claim path (lock-free horizontal scaling across Tokio pods)
  SELECT id, enrollment_id, node_id, job_kind
    FROM dag_jobs
   WHERE status = 'pending' AND run_at <= now()
   ORDER BY run_at ASC
   LIMIT 250
     FOR UPDATE SKIP LOCKED;
  ```
- **Transactional Identity Merge (`ContactMerger` in Rust):** When an anonymous visitor (`cookie_id`) submits a form or clicks a tracked link matching an existing `email`, a single Postgres transaction locks both `contacts` rows in deterministic UUID order (preventing deadlocks), keeps `LEAST(date_identified)` and `GREATEST(last_active_at)`, coalesces `attrs` via `loser.attrs || winner.attrs` (preserving newer non-null keys), sums `contact_scores` per `dimension`, unions `dnc_entries` (suppression ALWAYS wins over `Contactable`), sets `loser.merged_into = winner.id`, and re-points active `enrollments` with `ON CONFLICT DO NOTHING`.
- **Bot-Resistant Telemetry & SSRF-Safe Webhooks:** `gtm-tracking` evaluates `BotRatioFilter` (1 point each for `hit_at - sent_at < 2s`, blocked CIDR/datacenter IP, and known scanner UA/Apple MPP proxy; `>= 2/3` flags `is_suspected_bot = true`). Flagged hits are recorded for analytics transparency but **never emit `TouchEvent`s to `gtm-dag` or `contact_scores`**. Outbound `gtm-delivery` webhooks resolve DNS once, reject RFC 1918 / link-local / loopback IPs before dialing, sign bodies with `X-GTM-Signature: sha256=<b64>`, and trip the circuit breaker immediately on `410 Gone` or `>= 5` consecutive `5xx`/timeout failures.
- **Zero-Config Progressive Profiling & Dynamic Slots:** Embedded capture widgets honor `max_visible_fields` (hiding attributes already non-null in `contacts.attrs`, mirroring `DisplayManager`), while `GET /v1/slots/{slot_name}` evaluates a contact's segment membership in-memory (`<1 ms`) to return AEO/SEO/lifecycle-tailored hero blocks without nested recursion.

---

## 5. Zero-Config Spoonfed Campaign Blueprints (`gtm-autopilot`) **[Recommended]**

During 60-second onboarding, `gtm-autopilot` auto-provisions all four blueprints hydrated with the workspace's `BrandDna` (logo, palette, voice rules, proof points, top AEO/SEO content) and queues their rendered templates in the Triage Inbox (`Press 1 to Approve & Arm`). All four enforce hard DNC checks, RFC 8058 one-click unsubscribe, bot-filtered decisions, and workspace frequency caps (`default: 2 emails / 7d`, overridden only by high-priority transactional Welcome touch #1).

| Blueprint | Auto-Wired Entry Trigger | DAG Flow (Actions, Decisions & Timeouts) | Brand DNA / Platform Wiring | Guardrails & Exit Rules |
|---|---|---|---|---|
| **1. Welcome** (`bp_welcome_v1`) | `FormSubmitted` OR `ContactCreated(source=signup)` (`allow_restart: false`) | **T+0m** `Action(SendEmail: Welcome + Hero Asset, priority=High)` -> **T+24h** `Delay(PeakOptimized)` -> **Decision** `EmailClicked OR PageVisited(/docs\|/pricing)` (timeout `48h`): **Yes** -> `AddScore(Intent, +15)` + `SetStage(Engaged)` + handoff to `Activation`; **No** -> `Action(SendEmail: Plain-text Founder Check-in + 1-click micro-poll)` -> **Decision** `Replied OR Clicked` (`72h`): **No** -> tag `LowIntent`. | Pulls Brand DNA one-liner, top proof point, and highest-performing SEO/AEO pillar guide into Touch #1; founder persona voice for Touch #2. | Respects DNC; skips Touch #2 if user already triggered `aha_event`; max 2 touches in 5 days. |
| **2. Activation** (`bp_activation_v1`) | `SegmentEntered(SignedUp_NotActivated)` (contact `stage < Activated` and no `aha_event` after `4h`) | **T+4h** `Action(SendEmail: 60-Second Quickstart)` -> **Decision** `EventFired(aha_event)` (timeout `48h`): **Yes** -> `SetStage(Activated)` + `AddScore(Engagement, +30)` + `EmitWebhook(activation.completed)`; **No** -> `Condition(visited_feature_page?)` -> **Yes**: tailored friction-buster email for that feature; **No**: progressive-profiling 1-question micro-form ("What's blocking you?") -> **T+5d** `Delay(PeakOptimized)` -> `Action(SendEmail: Proof Case Study + Optional Demo/Help)` -> **Decision** `EventFired(aha_event)` (`48h`): **No** -> enroll in `Winback` (`cold_trial`). | Selects persona-specific JTBD and verbatim customer metrics from `BrandDna`; maps last visited page slug to matching help/AEO answer doc. | Global exit listener immediately cancels pending `dag_jobs` the instant `aha_event` fires; honors `max 2/week` cap via `deferred_messages`. |
| **3. Winback** (`bp_winback_v1`) | `SegmentEntered(Dormant_21d)` (`stage >= Activated`, `last_active < now()-21d`, `dnc == Contactable`, `allow_restart: true` with `90d` cooldown) | **T+0** `Delay(PeakOptimized)` -> `Action(SendEmail: "What's new since you left" digest)` -> **Decision** `EmailClicked(non-bot) OR SessionStarted` (timeout `5d`): **Yes** -> `AddScore(Intent, +20)` + `SetStage(ReEngaged)` + `EmitWebhook(winback.recovered)`; **No** -> `Action(SendEmail: Value/Offer or Quick Feedback)` -> **Decision** `Clicked OR Replied` (`7d`): **No** -> **Deliverability Sunset**: `Action(SendEmail: One-click "Stay subscribed / Less frequent")` -> **Decision** `Clicked` (`5d`): **No** -> `SetFrequencyRule(1/month)` or auto-suppress `Sunset_Inactive` to protect sender reputation. | Auto-assembles top 3 recently published product updates, SEO articles, or AEO wins from the platform's Content OS ledger—zero manual copywriting. | Strict `BotRatioFilter` prevents security-scanner clicks from falsely marking contact as recovered; enforces 90d re-entry cooldown on `rotation`. |
| **4. Creator Nurture** (`bp_creator_nurture_v1`) | `FormSubmitted(creator_intake)` OR `SegmentEntered(Creator_Discovered)` (seeded from UGC/AEO discovery queue, `allow_restart: true`) | **T+0** `AddScore(CreatorAffinity, +20)` + `Action(SendEmail/DM: Personalized Brand-DNA Invite + Trackable Brief Link)` -> **Decision** `LinkClicked(brief) OR BriefAccepted` (timeout `72h`): **Yes** -> `SetStage(CreatorActive)` + `Action(EmitWebhook -> UGC Pipeline: Provision Unique UTM & Promo Code)` -> **T+5d** `Decision` `EventFired(ugc_draft_submitted)` (`5d`): **Yes** -> `AddScore(CreatorAffinity, +40)` + notify Triage Inbox for approval & payout; **No** -> gentle check-in; **Initial No (72h)** -> **T+4d** `Delay(PeakOptimized)` -> 1 concise follow-up with social proof -> **Decision** (`7d`): **No** -> park in `Creator_Warm` segment for next launch. | Hydrates invite tone from `BrandDna.voice`, attaches product talking points & AEO citation hooks creators should mention, auto-generates `Trackable` UTM shortlink. | Capped at `1 outreach / 7d` per creator; auto-halts immediately on `Replied` or `DNC` so founders never spam high-value creators. |

### 5.1 Zero-Config Blueprint Hydration Pipeline (`gtm-autopilot`)

1. **Deterministic Wiring (No Blank Canvas):** Upon `BrandDna` completion (`t = 34s` in onboarding), `BlueprintCompiler` instantiates all four DAG specs above into `blueprints` (`status = 'staged'`), binds default segments (`SignedUp_NotActivated`, `Dormant_21d`, `Creator_Discovered`), and sets workspace frequency defaults (`email: 2 / 7d`, `creator_dm: 1 / 7d`).
2. **Voice-Grounded Copy & Auditor Gate:** Each email/DM node invokes the Brand-DNA template synthesizer (using verified crawled proof points and published AEO/SEO assets—never fabricated metrics), then passes through the deterministic Compliance & Auditor Gate (`List-Unsubscribe` present, valid links, zero banned hype words, tone score pass -> `SHIP` / `FIX` / `BLOCK`).
3. **One-Key Activation & Republish Safety:** Staged blueprints surface as a single grouped Triage Inbox card (`"4 Lifecycle Autopilot Flows Ready — Press 1 to Arm"`). If a founder pauses and later resumes a blueprint, `RepublishPolicy::CountOnlyWhilePublished` (adapted from Mautic's `RepublishBehavior`) shifts pending `dag_jobs.run_at` forward by the paused duration so dormant contacts are never hit with a sudden burst.

---

## 6. Clean-Room Implementation Roadmap for Rust Engineers **[Recommended]**

- **Recommended Rust Stack:** `axum` (edge tracking & webhook ingest), `tokio` (async runtime + timer workers), `sqlx` (compile-time checked Postgres + `JSONB` + `SKIP LOCKED`), `serde` + `serde_json`, `hmac` + `sha2` + `base64` (webhook & unsubscribe signing), `chrono` + `chrono-tz` (contact-local quiet hours & `PeakInteractionTimer`), `woothee` / custom bot rules (fast zero-regex UA classification), `reqwest` (with custom DNS resolver rejecting private/loopback CIDRs for SSRF safety).
- **Phase 1 (P0 — Core Compliance & Contact Graph):** Ship `contacts`, `dnc_entries`, `frequency_rules`, `contact_scores`, transactional `ContactMerger`, `gtm-tracking` (`/t/o`, `/t/c`, `/t/u`, ESP bounce/complaint webhooks) with `BotRatioFilter` and RFC 8058 one-click unsubscribe.
- **Phase 2 (P1 — Unified DAG & Hybrid Segments):** Ship `gtm-segment` (incremental AST + SQL reconciler with `ManualOverride`) and `gtm-dag` (`dag_jobs` + `Decision` deadline rows + `deferred_messages` priority queue + `PeakInteractionTimer` + circuit-broken outbound webhooks).
- **Phase 3 (P2 — Spoonfed `gtm-autopilot` Blueprints):** Wire `BrandDna` -> blueprint compiler for **Welcome**, **Activation**, **Winback**, and **Creator Nurture**, connected to the 60-second onboarding flow, Auditor Gate (`SHIP`/`FIX`/`BLOCK`), and Linear-speed Triage Inbox so founders launch a full compliance-safe lifecycle engine in under 90 seconds.
