# A deleted project on its client's portal (REG-5442…5456, 2026-11-12 → 13 — Yash's rule, Vicky's "go as per Yash"; round 6 · fix10 item 8, fix12)

_Moved verbatim from CLAUDE.md › Map on 2026-11-26 (entry 61 of the round records, in the old order)._

**A deleted project on its client's portal (REG-5442…5456, 2026-11-12 → 13 — Yash's rule, Vicky's "go as per Yash"; round 6 · fix10 item 8, fix12)** — a
  project in Deleted Projects stays on its client's portal with Payments and its **decided** documents only (a Confirmed / Signed quote, an
  approved VO, a Signed agreement, receipts); every other section leaves it as if switched off for it, and the home says "{Studio} closed this
  project. Your invoices, payments and documents stay here." The pure rule `CLOSED_KEEPS` · `homeHidden` · `visitorHidden` · `closedNeedShown` ·
  `decidedDocument` · `closedLine` in `lib/portal/sections.ts` (byte-identical in the port), `lib/portal/closed.ts` (`closedLeadIds` ·
  `leadOpensPortal` — a direct project's client record goes into the trash with it and still opens — · `leadTrashOf`), `PortalVisitor.closed` ·
  `forSection` · `closedRefusal` in `lib/portal/session.ts` (**every portal read after first render goes through `forSection` too** — the
  Messages refresh missed it, REG-5451), `BellHome.closed` · `closedKeepsRow`, `ClosedNotice`; **2026-11-13, as Yash's documents (REG-5452…5456):**
  `CLOSED_FILE_KINDS = []` (no shared file stays), a confirmed selection's receipt stays (`CLOSED_DOCUMENTS` 'selections', `closedKeepsPage`),
  the studio's bell rows for it read deleted, the Files eye and Client access panel say the client sees only payments and documents
  (`closedAccessNote` · `closedReachWords` · `CLOSED_OFF_STATE`); See it as stays refused and Payments keeps its planned stages; `signingLeadGone` in `lib/contracts/policy.ts`
  (a Signed agreement of a direct project in the trash keeps opening; anything undecided on a closed project reads inactive, and the confirm /
  sign servers refuse it); the invoice / receipt links keep opening; a closed project's design links read ended. Probe
  `design-source/verify/portal-deleted-2026-11-12/verify-pd.cjs` (+ `pd-pure.mts`), id `pd`. Ported to `round6/cuts` (`src/lib/om/portal/*`,
  PLG's `archived_at` is the delete); what still shows an archived project on PLG's own side is Yash's hotfix 3 (`docs/features/round6/outcomes/fix10-cuts.md` there).
