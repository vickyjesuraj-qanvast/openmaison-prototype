# The sales demo — the audit's ten stoppers, fixed as recommended (REG-7468…7472, 2026-11-30, uncommitted)

Vicky, 30 Nov: the team will show Demo Studio to every new studio, so he asked for a demo-readiness audit "from all the pov", then: "fix all the
stoppers as recommended". The audit (about 120 findings, five reviewers on a production build, the report a Claude Doc) found the product sound
and the demo data weak. **Bug and data fixes → every studio; the sales build is a flag, not a studio's setting.**

## What was built
- **No real studio as the competitor** (REG-7468): the three reference quotes show as Tembusu Loft Design · Kopi Lane Interiors · Ninefold
  Studio (`lib/xray/reference.ts`); keys, lines and recognition of the owner's own files unchanged.
- **"The total includes GST"** (REG-7469): Write with AI › Notes and the seeded Notes (`lib/quotes/text.ts`).
- **The client's phone cards add up** (REG-7470): Subtotal · discounts · GST above the Total (`lib/quotes/reading-breakdown.ts`,
  `components/quotes/confirm/reading-cards.tsx`), on the confirm page and the Preview.
- **A sales build** (REG-7471): `NEXT_PUBLIC_OM_SALES_DEMO=1` (`lib/demo/sales.ts`) folds the studio menu's three demo groups under one Demo
  row and makes no second studio at restore (`lib/db/baseline.ts`). No flag = no change.
- **R208, the base fit for a sales room** (REG-7472): `scripts/repair-r208-sales-demo.ts`, parts a–h, and the base retaken.

## Rules that came out of it
- A repair that adds a vendor for a trade the quotes price must be run twice at a retake (R93 names vendors on signed lines before R208 runs).
- Costs seeded for the demo follow the quote: a trade's bill or PO is its quoted cost; a trade whose vendor already has a bill or live PO on the
  project is left alone, so the demo's approval stories keep their rows.
- A new cost row needs its Activity lines (`project_bill_recorded` · `project_payout_recorded` · `project_po_created` · `_sent` · `_answered`).

## Not done — Vicky's calls
- Win rate (2 of 30 · 7 %) and Time to first contact (26 hours): both read R198's past record; changing them rewrites that record.
- Needs your attention · 48. No unassigned New lead (Olivia has an owner): a presenter adds one with New lead.
- The site's logo wall (Cové Interior, Dyel); the bundled sample PDF's inner words; Reset still in Maison AI's + menu.
- The audit's Rough and Polish rows, and its 30 questions.

## Checked
tsc · ESLint · design:lint clean. Every one of the repair's checks passes on a fresh base (run twice). `design-source/verify/sales-demo-2026-11-30/verify-sales-demo.cjs`
16/16 on a sales build of the new base at 1440 and 390. **Not run:** the ten restated X-Ray probes, the commit set, the regression.
