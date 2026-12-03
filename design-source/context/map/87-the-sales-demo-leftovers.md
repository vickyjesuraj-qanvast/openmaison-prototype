# 87 · The sales demo's leftovers — the kit walked, its faults fixed (REG-7951…7987, 2026-12-03)

Vicky's words: "all as recommended" on round 17's thirteen calls; then "go ahead and do everything" on the pending list, and "fix
everything, commit and push across" on what the presenter's-kit walk found. Every change below goes to every studio (OpenMaison's standard),
except where it reads the platform knob `qanvastPartner` (standard = on, nothing changes with it on).

- **The Leads table held upright (REG-7951).** A touch window up to 820 wide rests Next follow-up (`TABLET_UPRIGHT` ·
  `TABLET_COLUMNS_UPRIGHT`, components/leads/table.tsx; the ghost's `.upRest`); 1024 sideways keeps four; a saved tablet set wins.
- **Lane W (REG-7960 · 7961).** The last real brands in the demo's words (the sample quote's painting line, a Visualizer material, the
  blog's tap maker, the presenter's files); a touch tablet's Leads page ends on one clearance under the review line.
- **Lane V (REG-7970).** A wall-colour note in the Visualizer keeps a wall finished in timber or stone as photographed (`paintableSurface`,
  lib/visualizer/note.ts); a note that names the finish still paints it.
- **Lane K — the presenter's kit walked** on a production sales build (`NEXT_PUBLIC_OM_SALES_DEMO=1`), about 41 of 43 lines, about 30
  corrected. The kit lives outside the repo (`.claude/calm-build/lane-backups-2026-12-02/presenters-kit-walked-2026-12-03.md`); not walked:
  the hosted link and its settings.
- **Lane F — the walk's faults (REG-7980 · 7982…7987).** With `qanvastPartner` off a studio reads no "Qanvast" (`partnerText` /
  `sourceWords`, lib/studios/partner-words.ts, read-time; the stored words stay; Qanvast's own things hidden the way lane S hid them); a
  suggested to-do says its day in the house's words; project numbers no longer skip (R198's counter, the base retaken); the Visualizer's
  example note is one the room can take; the paint books carry display names (keys stay); no Houzz on the public site. The stale page after
  Save & convert did not reproduce in five production runs.

**Left as recommended (Needs Vicky):** the reminder says its day in its title and in its caption (1.0's title kept); a lost lead's brief
says "returned to the listing platform"; an edited reworded title saves the reworded words; Houzz as a working email source in Integrations;
the comparison article's address keeps "houzz"; other real software names on the blog; real bank names in vendor records; lane V's three
(a finish-naming note paints plaster too, a mid green is the named colour, a photo's walls can spill).

**Rule that came out of it:** a full regression runs on the tree being shipped — a run on a tree a later lane supersedes (here a retaken base)
is stopped and started again on the final one.
