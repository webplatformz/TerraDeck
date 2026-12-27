# Game-mode decisions

[Decision index](../DECISIONS.md) | [Product overview](../PLAN.md)

**Decision:** Offer independent continent practice and one shared daily five-stop tour.

**Rationale:** Training supports repetition without collection pressure; tours provide a bounded shared challenge.

**Constraints:** Training never awards main-game progress. Tours can award stamps only once per eligible day; see [saved-data recovery](saved-data.md#daily-tour-recovery).

## Continent Training

- Training progress uses its own `terradeck:continent-training:v1` local-storage
  key and versioned envelope. It is not part of the game save, achievements or
  daily-tour state. Missing data means no active training; valid unfinished
  sessions resume with their placed countries and current streak.
- Corrupt or unsupported training data is reported and left untouched. Training
  cannot start, overwrite, or clear that data until it can be safely interpreted.
  Confirmed cancel/close clears the isolated training entry; replay replaces it
  with a fresh session. The main save schema remains unchanged.
- Training remains compatible with existing main saves (including missing optional
  extensions and in-progress challenges/tours) because it never writes their key.
  Training v1 accepts and preserves unknown session/envelope fields on progress
  updates; replay intentionally starts a fresh session. No migration is needed.
- Names appear automatically only for correctly placed countries at zoom 2 or
  above, with overlapping/offscreen labels omitted. This is presentation-only;
  no map controls or label preferences are added to saved data.
- One continent is active at a time. Players choose countries by flag/name and
  use the shared select-and-confirm map flow, with unlimited attempts and optional
  geographic hints. The remaining list sorts alphabetically by the displayed name
  in the selected language. Correct placements turn green and leave the remaining list;
  mistakes show one of eight arrows toward the target from the selected country's
  mainland center in the continent projection, without revealing its exact location.
- Completion remains visible until an explicit close or replay. Cancel/close
  requires confirmation and explains that training progress is cleared.
  Storage failures are shown and preserve retryable progress rather than reporting
  successful closure.
- During play, the continent heading shares a row with back navigation and a direct
  Cancel training button. Compact progress/streak meters
  sit side by side even on mobile. Reclaimed header height belongs to the map;
  the country sheet keeps its previous responsive height allocation, including
  scrollable hints on short screens. Selection and completion retain their headers.
  Correct/incorrect feedback overlays the map without shifting content; localized
  status text remains available to screen readers.
  Wrong-direction badges remain for 1.8 seconds, or until another country is chosen.
  Badges and wrong-country colors fade during the final 35% of their existing
  lifetime, unless reduced motion is requested. Wrong colors return to the
  country's previous state; correctly placed countries remain green. Direction
  indicators share the capital finder's filled arrow and dark badge.

## Capital discovery pilot

- The Home entry shows the daily counter and explains exhausted attempts,
  unavailable countries or incompatible data. It opens a list of supported,
  undiscovered capitals for collected Explorer countries; existing card access
  remains available. Reading the counter or list does not modify capital data.
- Bern, Berlin, Paris, Vienna, Rome, Madrid, Lisbon, Prague, Bratislava, Budapest,
  Warsaw, Amsterdam, Brussels, Copenhagen, Stockholm, Oslo, Helsinki, Dublin,
  London, Reykjavík, Tallinn, Riga, Vilnius, Athens, Ljubljana, Zagreb, Sarajevo,
  Belgrade, Bucharest, Sofia, Kyiv, Rabat, Algiers, Tunis, Kampala, Nouakchott,
  Kigali, Lusaka, Harare, Bamako, Ouagadougou, Niamey, N'Djamena, Abuja, Accra,
  Lomé, Addis Ababa, Nairobi, Yerevan, Tbilisi, Gaborone, Luxembourg City,
  Skopje, Tirana, Podgorica, Chișinău, Minsk, Kabul, Islamabad, New Delhi,
  Kathmandu, Thimphu, Dhaka, Beijing, Ulaanbaatar, Seoul, Hanoi, Vientiane,
  Phnom Penh, Bangkok, Naypyidaw, Tehran, Baghdad, Amman, Ankara, Riyadh,
  Muscat, Doha, Abu Dhabi, Baku, Tashkent, Moscow, Ottawa, Washington, Brasília,
  Canberra, Buenos Aires, Astana, Kinshasa, Mexico City, Khartoum, Tripoli, Lima,
  Bogotá, Dodoma, Caracas, Windhoek, Maputo, Santiago, Bangui, Juba, Antananarivo,
  Ashgabat, Yaoundé, Port Moresby, Asunción, Tokyo, Manila, Brazzaville, Quito and
  Wellington are location challenges available for collected Explorer cards.
  Eligibility uses the existing
  `stamps >= config.stampsToUnlock` rule, not discovery at pack opening.
- Five confirmed misses are shared across countries per UTC day.
  Hits, pin placement and navigation spend none. At zero, guesses are disabled.
  There is no carryover, event refill, new achievement or change to rarity.
  A backwards device clock does not refill an already recorded day.
- A great-circle distance of at most 25 km counts, independent of zoom, borders
  and screen size. Country hit testing and ocean snapping are not used.
  Misses retain their pin and show an eight-way direction in the displayed map
  projection. A red top-right filled vector arrow pulses gently, with a localized accessible label
  and no animation for reduced motion. Zoom/pan and keyboard pin adjustment
  support precise placement.
- `/debug/capital` provides a country selector and the same finder presentation
  for testing any pilot country, with unlimited attempts and transient in-memory
  results. It must not mount or read/write the main game save.
- Debug Home (`?debug` or `/debug`) offers a manual capital-attempt refill. It
  changes the shared saved counter only, preserving discoveries and searches.
- The finder keeps its city heading and remaining attempts together above the
  map, without a refill timer or visible instructional text. When attempts are
  exhausted, the counter is highlighted and the disabled confirmation shows the
  next UTC refill date. Keyboard controls remain described in the map's accessible label.
- A flag pin's pole tip marks the selected coordinate; its flag changes to the
  existing wrong-answer red or correct-answer green after confirmation. A miss
  adds a pulsing red marker at the selected point until the pin is moved. On
  success the search retains its map and selected position, adds a distinct
  pulsing marker at the actual capital and shows city information below the map.
  Reduced-motion settings disable the pulse; unsuccessful guesses do not reveal
  the target.
- An Explorer card's back includes a compact city row among its details:
  “Find [city]” opens the finder and, after success, “[city] · View city” opens
  the postcard. Photos, locator markers and facts remain hidden until success.
  Success earns the Expert stamp on supported country cards and in the city
  postcard; existing discoveries also show it.
- Found cities use a compact postcard with a city population snapshot and year,
  coordinates, an optional external Google Maps link to the capital, and brief
  bilingual facts. Photos have short scene captions and open in a fullscreen dialog;
  its expandable attribution preserves the required photo provenance and licence.
- Discoveries, daily usage and per-country draft/last-miss pins persist together.
  Each pin placement can be confirmed once, preventing double-click consumption.
  Storage must succeed before the UI confirms a spend or unlock; no memory-only
  capital success is allowed. See the
  [versioned optional extension and locking policy](saved-data.md#cross-tab-persistence).
  Ordinary challenges, tours and isolated continent training remain independent.
- Geographic/photo assets are bundled offline with source and licence records.
  The finder and locator use the corrected card mainland geometry except for
  Portugal, Denmark and Sweden, which use more detailed Natural Earth 10m
  coastlines, and Norway, which uses a mainland-focused 50m shape. Algeria has
  additional top padding so the coastal capital's flag is not clipped.
  Context land is drawn across continents, including neighboring countries.
  Selected major rivers and lakes are learning aids, not navigation data.
  Selected capital-area rivers use detailed OpenStreetMap geometry, with attribution on
  both map views; source snapshots, transformations and licences are distributed
  with the bundled notices. See [water provenance](../../scripts/capitals/README.md#water-geometry).
  Capital-map code and water data load on demand; projected paths are reused while
  interacting with a given map, retaining the complete transboundary water collection.

## Daily World Tour

- One numbered five-stop tour per UTC day, starting with #1 at
  `2026-10-23T00:00:00Z`. Initially three fixed Europe/Africa/Asia tours rotate.
  Schedule v2 starts `2026-10-25T00:00:00Z`: 36 unique, named routes span
  six continents. Keep v1 assignments readable.
  Future schedules must be forward-effective rather than reassign published days.
- The catalogue mixes 12 regional, 13 thematic and 11 dispersed journeys.
  Themes use English display names (five letters, shared S initials, `stan`
  endings) or the five smallest/largest playable countries on a continent by
  stored area. These rankings do not claim to include non-playable microstates.
  Dispersed routes retain substantial map jumps; thematic routes can deliberately
  be more predictable. Names are localized, with the English-name basis explicit
  in the German five-letter title. Full country coverage and a fixed route count
  are guidelines, not requirements; quality takes priority. Completion targets,
  localized descriptions and gold badge numbers follow the catalogue size.
  Historically, this revision was made on 24 October before schedule v2 became
  effective; published v1 definitions remain unchanged.
  Save and extension versions stay unchanged: no persisted format changes or
  migration are needed, and existing v1 results and achievement evidence are retained.
- Same continent and ordered targets for everyone; explicit country confirmation,
  then answer reveal and Continue. No continent question or auto-submit delay.
- Correct = 0 km; wrong = rounded great-circle distance between frozen country
  reference points. Rank correct count before kilometres. This is an estimated game
  distance, not a border-distance measurement or precision pin placement.
- Only 5/5 rewards stamps; capped mastery and atomic once-only rewards. Discovery
  happens as each stop is presented. Mastery/collection/discovery achievements
  count, regular encounter/perfect/miss-specific achievements do not.
- Normal pack progress remains independent. Learning resets retain daily attempts
  and rewards; unfinished daily runs expire at midnight. Completed results remain
  shareable with their original number.
- Browser sharing with copy/manual-copy fallback; canonical public Pages URL,
  no answers or debug parameters. No native Android sharing plugin, backend,
  account or leaderboard. Local device-clock/save limitations are intentional.
- Debug offers one reset for today's attempt, retaining collection progress and
  earlier days. Replays follow the real daily flow but cannot repeat that day's stamp rewards.

Persistence, compatibility envelopes and reward ledgers are documented in [saved-data](saved-data.md#daily-tour-recovery).

## Implementation references

- Rules/schedules: [`continentTraining.ts`](../../src/domain/continentTraining.ts),
  [`dailyTour.ts`](../../src/domain/dailyTour.ts) and
  [`dailyTours.ts`](../../src/data/dailyTours.ts).
- Coverage: [`continent-training.test.mjs`](../../tests/continent-training.test.mjs),
  [`daily-tour.test.mjs`](../../tests/daily-tour.test.mjs),
  [`continent-training-flow.spec.ts`](../../tests/e2e/continent-training-flow.spec.ts) and
  [`daily-tour-recovery.spec.ts`](../../tests/e2e/daily-tour-recovery.spec.ts).
