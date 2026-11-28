# Booking pacing morning report

**For Fede and Gaston · November 28, 2026**

The CSV Pacing Tool now preserves the comparison date and date-only reservations on their local calendar dates, includes bookings through the end of each comparison day, and uses the correct February length for each year. The checks used synthetic Hospitable-format CSVs through the dashboard parser and calculation. The live PMS Connector uses a separate comparison flow.

## Expected and observed

Each pair is current year / prior year. March uses a January 15 cutoff in each year. Occupancy is booked nights divided by the available calendar nights in the fixture. Pace is the change in booked revenue versus same time last year (STLY). The tests recover booked nights from the dashboard's revenue and ADR outputs using the values exposed by the monthly table.

| Case | Hand-calculated nights, occupancy and STLY | Before | After |
| --- | --- | --- | --- |
| One listing, March, with bookings after both cutoffs and two cancelled rows | 3/2 nights, 9.68%/6.45%, $300/$200, **+50%** | UTC matched. In Chicago, March showed 0/0 nights, 0%/0%, $0/$0 and 0% pace. | Matches in both time zones. Four accepted rows imported, two cancellations excluded, and the two late bookings stayed out of STLY. |
| March bookings at 23:59:59.999 on the cutoff and 00:00 on the following day | 3/2 nights, 9.68%/6.45%, $300/$200, **+50%** | 0/0 nights, 0%/0%, $0/$0 and 0% pace in both time zones. | Matches. Both cutoff-day bookings count, and both next-day bookings are excluded. |
| February 2024 versus 2023 | 2/2 nights, 2/29 = 6.90% and 2/28 = 7.14%, $200/$200, **0%** | Both years showed 6.90%. | Matches. |
| Two-listing March rollup | 5/2 nights, 5/62 = 8.06% and 2/62 = 3.23%, $540/$200, **+170%** | Portfolio verification began after the single-listing cases passed. | Matches. Listing B contributes capacity in both years and has zero prior-year March nights. |

## Decisions for Fede and Gaston

| Decision | Observed behavior and alternative | Recommendation |
| --- | --- | --- |
| Cross-month stays | The fixture attributes the entire stay to check-in month. March has 4/2 nights (12.90%/6.45%), $400/$200 and +100% pace. April has zero in both years. Calendar-night attribution would give March 2/1 nights (6.45%/3.23%) and April 2/1 (6.67%/3.33%). An even nightly revenue split would make each month $200/$100 and +100% pace. | Allocate occupancy by stay night if Monthly Performance is meant to measure calendar occupancy. Decide revenue attribution independently and prefer actual nightly rates when available. |
| Repeated reservation rows | Two identical current rows both count. March shows 4/2 nights (12.90%/6.45%), $400/$200 and +100%. If the rows are copies of one booking, counting it once gives 2/2 nights (6.45%/6.45%), $200/$200 and 0%. The CSV mapping has no reservation ID. | Confirm provider-specific stable identifiers before deduplicating. Keep both rows if the export cannot establish their identity. |
| Historical cancellations | Hospitable uses the status at export. The fixture's cancelled prior booking contributes zero. If that booking was still active at its historical cutoff and only cancelled later, a true as-of snapshot would show 9 prior nights (29.03%) and $900, versus 3 nights and $300 current, yielding −66.67% pace. | Keep the export-status filter for this CSV. Use cancellation timestamps or archived snapshots if true as-of reporting is required. |
| Portfolio availability | All imported listings count for both years, giving 3.23% prior occupancy. If Listing B was inactive that prior March, using only 31 prior available nights gives 6.45%. Booked nights and revenue pace are identical under both rules. | Use explicit listing availability dates or inventory before changing the denominator. |
| No prior revenue | Listing B alone shows 0% pace on $240 current versus $0 prior. The percentage change is undefined with a zero denominator. | Show an unavailable comparison if the team wants the table to distinguish a missing baseline from flat revenue. |
| Cutoff time zone | Cutoffs use the browser's calendar. For example, a booking timestamped January 16 at 04:00 UTC counts at a January 15 cutoff in Chicago, where it is January 15 at 22:00, and falls after the cutoff in UTC. | Set an explicit reporting time zone if users in different zones need identical results from timestamped exports. |

## Verification

- `TZ=UTC npm test` and `TZ=America/Chicago npm test` each passed all six synthetic fixture tests.
- Local Chromium, set to Chicago time, accepted the portfolio CSV, showed two cancellations excluded, kept the January 15 date and rendered **8.1% / 3.2% and +170%** in the portfolio. The Synthetic A filter rendered **9.7% / 6.5% and +50%**. The browser reported no page errors or PMS API requests.
- `npm run build` passed, including TypeScript. `npm run lint` prompted for the repository's existing ESLint setup, so standalone lint did not complete. `git diff --check` passed.
- The review branch disables its own automatic Vercel deployment.
