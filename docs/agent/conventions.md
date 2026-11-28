# Conventions

## Code style

- TypeScript `strict: true`; avoid `any` (some legacy `any` exists — don't add more).
- Path alias `@/*` maps to repo root: `import { cn } from "@/lib/utils"`, `import type { Reservation } from "@/types"`.
- Client components declare `"use client"` at top; API routes and `app/page.tsx` are server-side.
- 4-space indentation in most `app/` files; match whatever the file you're editing uses.

## Frontend patterns

- **Design system** (tokens in `app/globals.css` via `@theme`):
  - Colors: `bone` (#F6F5F3 bg, + `-light/-muted/-dark`), `cedar` (#13342D primary, + `-light`), `moss` (#5D6D59 secondary, + `-light`), `walnut` (#76574C / prev-year in charts, + `-light`), `tobacco` (#3F261F body text), `onyx` (#161910 headings).
  - Fonts: headings `Cormorant Garamond` (`--font-serif`), body sans.
  - Use token classes (`bg-cedar`, `text-moss`), never raw hex in components.
- White card containers: `bg-white p-6 rounded-xl shadow-sm border border-bone`.
- Uppercase labels: `text-xs font-bold text-moss uppercase tracking-widest`.
- Combine classes with `cn()` from `lib/utils.ts`.
- UI primitives live in `app/components/ui/` (shadcn/ui pattern over Radix). Reuse them; don't hand-roll dialogs/tabs/toasts.
- Toasts via `use-toast.ts` + `<Toaster />` in root layout.
- Two chart libraries by design: Chart.js for simple charts (Pacing line, Channel doughnut, LeadTime bar — globally registered in `utils/chartSetup.ts`), Recharts for composed/interactive ones (PacingSnapshot, BookingCurve).
- No router state: dashboard tabs and upload/dashboard view switching use `useState`.
- Analytics: interactive elements carry `data-umami-event` (+ `data-umami-event-*` params). Preserve these when refactoring; add them to new significant CTAs.

## Backend patterns (API routes)

- All external PMS calls go through `app/api/pms/{provider}/{resource}/route.ts` — never call PMS APIs from the browser (CORS + key exposure).
- Routes are stateless POST handlers: receive credentials in the request body, call the provider, return normalized-ish JSON. Provider OAuth helpers live in `app/api/pms/{provider}/_lib/auth.ts`.
- Response shape on failure: `NextResponse.json({ valid|error ... }, { status })` — keep error messages user-readable (they surface in ConnectScreen).
- Provider payloads are normalized client-side in `app/utils/{provider}Normalizer.ts` into the shared domain types.

## Business logic

- **STLY (Same Time Last Year)** in `utils/dataProcessing.ts`: current year = check-in in current year AND booked on/before comparison date; previous year = check-in in previous year AND booked on/before (comparison date − 1 year). The cutoff includes the full local comparison day in each year. Date-only ISO CSV fields and the comparison-date input are parsed as local calendar dates. Monthly occupancy uses the month length of the year being measured.
- All date math uses `date-fns`.
- CSV parsing is the custom parser in `utils/csvParser.ts` (papaparse is installed but unused).

## Error handling

- Legacy CSV-upload flow uses `alert()` for parse failures; no error boundaries exist. Newer modules use toasts — prefer toasts for new code.
- API routes wrap handlers in try/catch and return structured JSON errors, never throw raw.

## Testing

- `npm test` uses the Node test runner (Node 20+) and the existing TypeScript compiler to verify synthetic Hospitable CSVs through the parser and monthly pacing engine. Run in UTC and a time zone west of UTC when changing date logic.
- Also run `npm run build` (TS check) and `npm run lint`. Lint currently prompts for setup. Verify UI changes locally.

## Security & secrets

- `.env.local` (gitignored): `EVENT_PASSWORD` (or legacy `NEXT_PUBLIC_EVENT_PASSWORD`) — the gate password, validated server-side in `/api/auth/login`.
- Auth model: 1-year httpOnly cookie (`revfactor_auth`) set by `/api/auth/login`, enforced by root `middleware.ts`. The cookie value is a static sentinel — lightweight access control, not real auth; don't present it as secure.
- User-supplied PMS API keys: kept in client state, sent per-request to `/api/pms/*`. Never log them (client or server), never persist them, never echo them in error messages.
