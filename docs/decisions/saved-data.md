# Saved-data decisions

[Decision index](../DECISIONS.md) | [Product overview](../PLAN.md)

**Decision:** Keep progress local, retain compatible saved data and isolate recovery to the affected feature.

**Rationale:** Existing progress must survive feature additions, reloads and concurrent tabs without duplicate rewards.

**Constraints:** Compatibility policy is not proof of loader support; distinguish current behavior from required future safeguards.

## Saved-data evolution

- Check backward compatibility before changing persisted structures, validators,
  or saved-field semantics. Prefer additive optional fields and safe initialization
  of new feature data; retain the current version when older saves remain compatible.
- Incompatible changes require a version bump for the affected schema or extension
  and, wherever possible, an explicit, retry-safe migration separate from game rules.
  Preserve original saves and verify affected legacy saves with focused tests.
- Preserve unsupported newer saves without overwriting them or silently resetting
  progress; report incompatibility when no safe migration exists.
- Contributor instructions live in [`.github/copilot-instructions.md`](../../.github/copilot-instructions.md).

## Main-save loading

- `src/persistence/LocalStorageRepository.ts` stores progress under `terradeck:save:v1` per origin. Invalid main saves are backed up best-effort and removed before fallback initialization; storage failures permit logged in-memory play, not a durable-save guarantee.
- Main schemas newer than 1 are reported as incompatible and retained without
  initialization, overwrite or deletion. Other invalid saves still use the
  existing best-effort corrupt-save recovery.
- Continent Training has a separate store that preserves unreadable data; see [game modes](game-modes.md#continent-training). Daily-tour recovery is scoped below, not a whole-save reset.

## Manual backup

- Settings offers a versioned JSON export and confirmed replacement restore of
  the main save and separate training data. Language, notice acknowledgement and
  demo saves are excluded. There is no account, upload, merge or automatic sync.
- Validate before writing and retain the original raw records locally. A recovery
  journal rolls back an interrupted or failed two-key restore before normal main
  save initialization; an unreadable or unwritable journal blocks initialization
  rather than silently accepting a partial restore. The last previous records
  remain locally under `terradeck:backup:previous:v1`.
- Backups use the existing main mutation lock, but other open tabs are not
  coordinated for restore, as requested. The interface warns about them. Export
  and restore require Web Locks, and neither is offered in demo mode.
- The backup envelope version is independent of main and extension versions.
  Unknown fields are retained and unsupported formats are refused. File storage
  and cloud providers remain separate from parsing and restoring the format.

## Roster transition

- **Save transition under the existing Web Lock:** retire an active excluded-country challenge,
  preserve it verbatim as `retiredChallenge`, and leave country and achievement history untouched.
  Unfinished continent/country steps refund one pack after timestamp reconciliation, capped at ten;
  a full stock has no refill deadline. A completed result receives no refund and no replayed awards.
  Clearing the active challenge makes retirement idempotent. Excluded queued debug targets are cleared.
  A persisted localized notice explains both changes until explicitly dismissed, across reloads/tabs.
  Migration runs before initial rendering and every mutation, including external-tab refresh.
  Previously discovered/mastered excluded cards appear in a clearly separated Collection archive,
  never in playable totals or draws. Unfinished archive cards cannot gain more stamps.

## Learning resets

- **Learning resets:** confirmed all-country or selected-continent actions clear affected progress,
  including archives, recent IDs and retired-challenge discovery evidence. Other continents remain
  untouched; all-country reset also clears unknown legacy progress. Draws still use the whole playable
  roster. Counters continue with repeated activity, but discovery/collection tracking IDs stay unique.
  Collection's Learn again panel offers all six continent actions and the all-country action
  independently of the card filter; each action requires confirmation.
  Optional `completionCollected` IDs preserve actually mastered cards for locked continent/atlas badge
  progress only; they do not reveal cards or count toward the reset Collection. No dates or awards are
  invented. Completion awards still require a genuinely new card unlock.
  Under the existing save transaction, reconcile elapsed packs and cancel affected active challenges;
  refund one pack only for unfinished challenges (cap ten), preserving a non-full refill deadline.
  Repeated resets cannot refund twice. Tabs showing a cancelled encounter return Home.

## Cross-tab persistence

- **Capital discovery compatibility:** the optional main-save `capitals` extension
  uses version 2 for the miss-only counter; main schema 1 remains unchanged.
  Absent data initializes lazily. Under the durable capital transaction, valid v1
  data migrates once to v2 and retains the original extension as `legacyV1`,
  including its unknown fields and in-progress searches. A v1 field already
  named `legacyV1` prevents migration and remains untouched. V1 usage included
  hits and cannot be reliably separated: preserve its daily count conservatively
  until the normal UTC refill, without guessing refunds. New v2 hits cost nothing.
  Repeated migration is a no-op; invalid/unsupported data remain untouched and
  only capital actions are blocked. Older clients must not interpret v2 as v1.
  Expert is derived from a valid found-capital record and current Explorer
  eligibility, with no new persisted field or migration. Existing discoveries
  earn it automatically, while legacy three-stamp encounter counts do not. Learning
  resets retain discoveries but relock Expert until the card is recollected.
  Unlike ordinary in-memory play, capital transactions require Web Locks and a
  successful storage write before reporting a spent attempt or discovery.
  Daily usage, discoveries and resumable pins are committed atomically with a
  revision guard against stale confirmations. Learning resets retain this
  extension; reset cards must be recollected to access it. See the
  [pilot rules](game-modes.md#capital-discovery-pilot).
  Adding supported capital IDs is additive: existing unknown records and
  in-progress searches are retained under the same extension version.
  The debug-only manual refill uses the same durable transaction, resets usage
  and advances the revision without changing the extension version or other fields.

- **Cross-tab persistence:** game mutations read the latest save and commit under an origin-scoped
  Web Lock, with a per-instance queue. This replaces render-effect writeback, prevents duplicate
  encounters, and keeps acknowledgements from being overwritten by stale tab state. Notifications
  hold a separate Web Lock for their visible lifetime and are eligible only in the focused, visible tab.
  Storage events refresh other tabs. Modern secure-origin browsers (including GitHub Pages and localhost)
  support Web Locks; otherwise a visible single-tab-only warning is shown, with serialized local updates
  but no claim of concurrent-tab safety. Storage failures retain in-memory session state and log warnings;
  malformed achievement extensions are reported without resetting valid country progress.

## Daily-tour recovery

- Main schema stays at 1. Daily-tour format stays at 1 with additive
  `recoveryVersion: 1`, independent of schedule versions 1/2. Missing optional
  fields remain valid. No play-date retention limit is imposed.
- Recognized v1 blocked/quarantined envelopes are unwrapped iteratively, without
  recursive stack growth or creating more wrappers. Valid sibling runs/practice
  survive; unknown additive fields in recognized v1 data are retained.
  Saved schedule version selects the corresponding immutable schedule, even if an
  older client played after a newer schedule became effective. Display titles are
  required nonblank strings, not identity checks against today's catalogue.
  Country order, run IDs, timing, answer distances, totals, phases and reward
  consistency remain validated.
- Unknown older formats (anything below v1, with no reliable migration) and damaged
  records are disposable, not grounds for an indefinite tour lock. Only recognized
  v1 records are salvaged. No collection/stamp/card/pack/normal-challenge reset occurs.
  Existing earned achievements remain untouched by tour recovery. If only `tourDays`
  in the achievement extension is malformed, valid days and all other valid badge
  evidence/counters survive. Removed historical results that had not been reconciled
  into achievements can no longer contribute to traveller goals; no missing evidence
  is invented.
- `rewardDays` is a sorted unique ledger of completed/retired UTC days independent of
  disposable `records`; known achievement completion days also prevent repeat awards.
  Stamp awards and the day's marker are written in the same serialized repository
  transaction. Invalid dated records retire their day conservatively. If evidence
  is unreadable, `rewardBlockedThrough` conservatively suppresses stamps through
  the recovery UTC day (including clock rollback); later UTC days remain eligible.
  This may sacrifice an unclaimed current-day reward. It never removes stamps
  already earned. Valid tours/discovery/traveller achievements remain playable;
  recovery is not an anti-cheat or cross-device synchronization system.
- Read-time recovery is committed even for a no-op repository transaction, so
  reloading cannot repeatedly move the reward block to tomorrow. `recoveryNotice`
  is acknowledged through that same queue and removed persistently. Home always
  opens the daily screen: incompatible saves and refused starts receive localized
  feedback instead of a silent button. A reset notice explains its limited scope.
- Newer extension/recovery/schedule versions are not guessed at or erased. Their
  complete payload remains inside one stable compatibility envelope; only tours
  are blocked until an app update/reload can read them. Regular play remains usable.

### Historical rationale (superseded recovery behavior)

The following describes the old failure path, not current validation rules.

- Demonstrated failure: the former all-or-nothing validator quarantined every
  tour after any invalid record, while Home waited for a newly created run before
  navigating. Git's original v1 schedule can validly produce Asia on 25 October
  whereas the v2 current-day lookup expects Europe: this reproduces one rejection
  path. Historical title equality was another brittle check. Repeated African
  zigzag routes on different dates are valid. Without the affected iPhone's save,
  its exact rejected field remains unconfirmed.

## Implementation references

- Stores/validation: [`LocalStorageRepository.ts`](../../src/persistence/LocalStorageRepository.ts),
  [`ContinentTrainingStore.ts`](../../src/persistence/ContinentTrainingStore.ts),
  [`validate.ts`](../../src/persistence/validate.ts) and
  [`validateDailyTours.ts`](../../src/persistence/validateDailyTours.ts).
- Coverage: [`roster-update.test.mjs`](../../tests/roster-update.test.mjs),
  [`reset-collection.test.mjs`](../../tests/reset-collection.test.mjs),
  [`daily-tour.test.mjs`](../../tests/daily-tour.test.mjs) and
  [`continent-training-flow.spec.ts`](../../tests/e2e/continent-training-flow.spec.ts).
