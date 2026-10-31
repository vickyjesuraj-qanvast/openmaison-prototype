# RS4b — the restore (2026-10-31): contracts, templates, the Price book (R-204…R-239)

Worktree `/Users/vicky/Documents/GitHub/op-restore-RS4b` (branch `restore-2026-10-31/RS4b`, from `219a3bd2`), uncommitted. Seen on `next dev -p 3543`
over a copy of `lane.db`; probes on a production build (`build.db`) through the limiter, ports 3544 and 3543. Shots in `RS4b/shots/`.
Reference: `git show 83d7c1f8:<path>`, B4's ledger (outcome-b4.md §2, fork A · fork B), the before shots in `$RL/B4/shots/`.

## 1 · Rows — 35 back · 0 back in part · 1 not done

| Row | | What, where |
|---|---|---|
| R-204 | **back** | The header's bell, beside Preview at a desk (`IconButton` "Reminders" — W-120's name), lit (`selected`) while either reminder is on, opening the `AutomationPopover` again. The ⋮'s Reminders… (a dialog) stays — the second door, and the only one ≤1024 where the actions fold. `contract-editor.tsx`. |
| R-205 | **back** | The header's link icon after the bell: "Copy link — marks it Waiting for signature" on a Draft (the reference's "marks it Sent" with §2's state word), "Copy signing link" otherwise, "Copied" after. The ⋮'s Copy signing link stays. |
| R-206 | **back** | The meta row leads with the title typed in place again (`TitleInput`, "Contract title", read-only and pencil-less once signed, saves on blur) — the header keeps its switcher; ⋮ › Rename… stays a second door. See ▲ 2. |
| R-207 | **back** | The contract template's name is typed in place again — in its header (`ContractHeader titleEdit`, the pencil after it; a member who may not change it reads the title alone), as C-123 planned for R-207 and as the four library editors do since REG-3438. ⋮ › Rename… stays. See ▲ 3. |
| R-208 | **back** | "From template" is a header tag again and a word in the phone hero (`metaWords`). |
| R-209 | **back** | "Signed {date}" is a header tag again. |
| R-210 | **back** | A signed contract's formatting bar shows its tools greyed (`disabled`), as before; `DocToolbar`'s `locked` branch removed. Write with AI stays off on a signed copy (S42 B-19). |
| R-211 | **back** | The Signatures drawer's foot note "Place the fields where the parties sign. The client’s field is where they sign online once you send the link."; the stand-in line under "Signature boxes" removed (`.signLead` gone). |
| R-212 | **back** | The Send dialog's head says "…The link opens for N days from when you send it." at a desk again (touch keeps its short line and the "How signing works" fold, as at the reference). The desk's "How signing works" tooltip removed — it repeated the head. |
| R-213 | **back** | The signing code's demo note is in the same desk head again. |
| R-214 | **back** | Send together's head carries the code's line again at every width; its tooltip removed. |
| R-215 | **back** | The link row under the message whenever there is a link (Send, reminders, Send together; ≤767 it hides by CSS, as before). |
| R-216 | **back** | "n characters" under the message at any length (not on a phone, as before). |
| R-217 | **back** | The desk picker's outlined foot button "Start from the studio agreement" beside "Continue" (its own "Creating…"); ≤1024 the one foot button reads "Start from the studio agreement" when the first row is picked. The desk's studio-agreement choice card removed (redundant beside the button); "Continue" keeps its rename (W-616). Empty picker: "…or start from the studio agreement below." |
| R-218 | **back** | "Pick a template to start the contract from." before Manage templates. |
| R-219 | **back** | Signed copy is a default column again at a desk (`hidden` dropped; still `tabletHidden`); the row's ⋮ › Signed copy stays. |
| R-220 | **back** | A contract row's hover View (outlined) before its ⋮ at a desk (`ACTIONS_TRAIL.pair`); ≤1024 the ⋮ alone as before. The Quotes twin is RS4a's. |
| R-221 | **back** | "Create contracts and share it with your clients" under "No contract yet". |
| R-222 | **back** | The Items block's column cards show alignment · ← → · heading · mm · colour at rest; the chevron (`column-card-open`) and the "“heading”" stand-in removed. |
| R-223 | **back** | The first-visit hint under the top bar ("Got it", `om.tpl.hint`), with its `editor-hint` handle moved back from the inspector's empty state; the ghost draws its row as the member left it. |
| R-224 | **back** | Quote settings' whole sentence at rest; its "How this works" fold (`defaults-how`) removed — it held the same three clauses. |
| R-225 | **back** | `KvTable` prints every row again (paper and canvas). See ▲ 6. |
| R-226 | **not done** | "Fax:" in the Letter preset's footer would undo C-07 (REG-3424, repair R181, 2026-10-31): the demo's Default Quote was made to read as the Letter style, Fax line dropped. Left; ▲ 1. |
| R-227 | **back** | The galleries' own foot again — "{usage} · edited {when} by {who}" — on Contracts, Payment schedules, Project schedules, Tasks and T&Cs (the `foot` overrides removed). Phones show it on the cards (one line, cut as before); Contracts on ≤1024 keep their C4 rows. |
| R-228 | **back** | "Not used yet" / "Not a default anywhere" / "No schedule started from it yet" in those feet; Quote templates' foot too. |
| R-229 | **back** | "· A4" (the paper) on each quote template card. |
| R-230 | **back** | Contracts: "n clauses · {first words}" (4-36's "clauses" kept); T&Cs: the text's first words as the meta, with its Terms / Notes tag back beside the name (the calm build's sentence-case kind line removed — it carried the tag's words). |
| R-231 | **back** | Library editors' usage tags: "Default on n quote templates" (payment), "Not used yet / Added to n leads" (tasks), "Not a default yet / Default on n" (T&Cs), "n schedules started from it" (project schedule), "Not used yet / Used by n contracts" (contract template). |
| R-232 | **back** | The count / kind tags: the split and the old name row's count "n payments" (▲ 4), "n steps", "n milestones", "Template" / "Standard PDF". |
| R-233 | **back** | `LibraryGallery` draws `FolderGroup`'s "☐ Folders" head again (Templates, Price book, Visualizer, Planner); its ghost too. |
| R-234 | **back** | The brand kit's card helpers (logo / stamp / badges · six named colours · four roles). Ghost: request 1. |
| R-235 | **back** | The intro ends "A template can still differ on its own Brand tab." (after W-184's line); the preview's note stays. Ghost: request 1. |
| R-236 | **back** | Price book › Items: Status a default column again, second, with "by {proposer}"; the name cell's chip removed (REG-820); the grid card's chip stays. Ghost's Status track back. |
| R-237 | **back** | Item dialog helpers under their fields (unit price, Unit, Trade, Vendor, the static Waste line, the Website link's full line, the photo line). "How the Price book works" keeps only what they don't say (the old subtitle's rule, where the lists live and how to add, where vendors come from). |
| R-238 | **back** | Import: the whole subtitle, the dropzone's "The book’s own export reads back in — the sheet carries no photos", the vendor's helper; its fold (`import-how`) removed. |
| R-239 | **back** | Set trade: "The studio’s trades — Settings › Quotes & pricing. No trade clears it." |

**Also (RS6's row, my file):** R-373 — `library-gallery.tsx`: a gallery without folders counts in its title again ("5 layouts"). RS6 need not request it.

**Ghosts:** the contract editor's head (tag 98, Preview · bell · link), its meta row's title line, the signed bar's bones, the phone hero's word; the
contract template's head (title + pencil, tags 69 · 132); the library editors' and the project schedule's tags (measured: tasks 49 · 89, T&Cs
140 · 111, payments 84 · 88, schedule 88); the template editor's hint row (`om.tpl.hint`); every gallery's Folders head; the Price book's Status track.
The brand kit's ghost is RS5a's (request 1).

## 2 · Ledger (what · was · now)

- Reminders bell · the ⋮'s Reminders… only · the header's bell (desk) + the ⋮ row
- Copy signing link icon · the ⋮'s row only · the header's icon (desk) + the ⋮ row
- Contract title · ⋮ › Rename… only · the meta row's field + the ⋮ row
- Contract template name · ⋮ › Rename… only · the header's field (pencil) + the ⋮ row
- Contract header facts · words "Uploaded PDF · Sent together" (no tags) · tags: Signed {date}, upload kind, From template, Sent together (sentence case)
- Contract template header facts · words "Standard PDF · Sent at handover" · tags: Template | Standard PDF, At handover, usage (sentence case)
- Signed contract's bar · Outline toggle alone · every tool greyed + Outline
- Signatures drawer · a line under "Signature boxes" · the foot note
- Send dialog (desk) · one line + "How signing works" tooltip · the whole subtitle in the head (touch: unchanged, line + fold)
- Send together · one line + tooltip · the subtitle with the code's line
- Link row · only when the message lacks the link · always
- Character count · past 900 · always (not on a phone)
- Studio agreement (desk picker) · a choice card + Continue · the foot's own button; Continue for a template
- Picker subtitle · Manage templates alone · the sentence + Manage templates
- Signed copy (Contracts tables) · Column settings + ⋮ › Signed copy · a default column + the ⋮ row
- Row View (Contracts tables, desk) · the title / ⋮ › Open · the hover View + the title
- Column card controls · behind the chevron · on the card
- First-visit hint · the inspector's empty state (`editor-hint`) · the banner under the top bar (`editor-hint`); the empty state keeps its steps
- Quote settings clauses · "How this works" fold · the intro sentence
- Gallery card foot · usage only once used (list view for edited / by) · usage · edited … by … (Quote templates: usage · paper · rebuilt)
- T&Cs kind · the meta line in words · the Terms / Notes tag; the meta is the first words
- Library editors' tags · none (Studio default / kind only) · count, split, usage tags again
- Payment schedule's name-row note · gone (REG-3438 took the row) · its count as a header tag "n payments"
- Folder head (grids) · none · "☐ Folders"
- Price book Status · Column settings + a chip in the name cell · a default column; the name cell's chip gone
- Item dialog helpers · "How the Price book works" · under each field; the fold keeps three points
- Import explanations · "How the Price book works" (`import-how`) · subtitle, dropzone, vendor helper
- Set trade's helper · "No trade clears it." · "The studio’s trades — Settings › Quotes & pricing. No trade clears it."

## 3 · The touch fix
RS1's.

## 4 · The guard

```
snapshot: 173 pages · 1068 server actions called · 3910 control handles · 120 keys
✓ pages: none gone
✓ server actions a screen calls: none gone
✗ control handles (data-testid · data-kb): 1 gone
    testid:library-meta  (the close-out round's, REG-3438 — on purpose)
✓ keyboard shortcuts: none gone
  new handles: 148
```

## 5 · Probes

Run against `next start` on this worktree's build (`build.db`), each probe on a fresh copy of `run/base.db`, through the limiter
(`run.cjs 3544` and `3543`), with `CRON_SECRET=probe-cron CRON=probe-cron WHATSAPP_WEBHOOK_SECRET=probe-wa`. Every edited probe passed `node --check`.
Each restated line carries `(the restore 2026-10-31, a deliberate change)`.

| id | result | what changed in it |
|---|---|---|
| ct-r1 | 38/38 | the title's read-only check reads the meta row's field again (+ ⋮ › Rename… refused) (R-206); Copy goes through the header's link icon (R-205); new: the header's Signed / From template tags (R-208 · R-209), the signed bar's greyed Bold (R-210) |
| ct-r2 | 24/24 | — |
| ct-r3 | 30/30 | Copy through the header icon (R-205); new: the Signatures drawer's foot note (R-211), Send together's code line in its head (R-214) |
| ct-r4 | 30/30 | Reminders through the header's bell (R-204), Copy through the icon (R-205); new: the bell lit while on |
| rc-c1 | 176/176 | the hero's "From template" back (R-208) |
| rc-c2 | 124/124 | — |
| rc-c3 | 110/110 | — |
| rc-c4 | 180/180 | the desk row's hover View (R-220); new: Signed copy a default column (R-219), the empty card's line (R-221) |
| tpl-parity | 24/24 | new: the first-visit hint and Got it (R-223), Quote settings' whole sentence and no fold (R-224) |
| pb-modal | 18/18 | — |
| pb-r1 | 19/19 | new: the item dialog's helpers under their fields (R-237) — the dev-only Next failure the brief names did not show on the build |
| pb-r2 | 41/41 | — |
| pb-r3 | 30/30 | — |
| pb-r4 | 34/34 | Import's limit read in the whole subtitle (R-238); new: the header-row / export / vendor lines and no fold (R-238), Set trade's helper (R-239) |
| pm2-s03 | 80/80 | the window and the /sign/ link read from the head and the link row (R-212 · R-215), Copy through the icon (R-205), the Signed copy cell (R-219); new: the character count (R-216) |
| pm2-s11 | 62/62 | — |
| pm2-s29 | 73/73 | — |
| pm2-s42b | 66/66 | the demo note read from the Send dialog's head (R-213); the signed bar's greyed tools (R-210) |
| pm2-s44g | 82/82 | — |
| pm2-s44r | 82/82 | — |
| pm2-s46d | 72/72 | — |
| folders-files | 16/16 | — |
| folders-galleries | 44/44 | — |
| folders-pickers | 16/16 | new: the picker's subtitle and its foot "Start from the studio agreement", no starter card (R-217 · R-218) |
| folder-crumbs | 8/8 | — |
| thumbs-rest | 36/36 (a first run was 35/36: the Tasks gallery shows its folders alone in the demo — the check now reads the cards inside the first folder; rerun green) | the Price book's Status a default column, second, no chip in the name (R-236 — the reference's check); new: every gallery card's foot, Contracts' clauses + first words, T&Cs' kind tag, the usage lines, the Folders head, "· A4", the five editors' header tags (R-227…R-233) |
| **made stale, outside the list** | | |
| pm2-s44t | 74/74 | row 309's colours read at rest, no chevron (R-222) |
| dane-p1 | 48/48 | g-arrows: no chevron on the column card (R-222) |
| dane-p2b | 57/57 | new: the brand kit's intro sentence and card helpers (R-234 · R-235) |
| dane-p4 | 44/44 | g-pencil: the contract's field on its meta row (the reference's check) + ⋮ › Rename…; the contract template's name in its header (R-206 · R-207) |
| sw-r2 | 27/27 | a Designer reads the template's name alone (no field) and ⋮ › Rename… refused (R-207) |
| ux-p4 | 57/57 | the desk's "Start from the studio agreement" foot button (R-217) |
| rq-k5 | 79/79 | ≤1024: picking the first row names the foot button after it (R-217) |
| pj-r5 | 91/91 | the invoice send's link row whenever there is an address (R-215) |

**Tally: 34 probes, 34 green** (`run/summary.txt`). No clock / date failure in this run.

## 6 · Requests

1. **RS5a — `components/company/company-ghosts.tsx` `BrandKitGhost`** (R-234 · R-235, the page's words):
   - the lead `<Words as="p" className={profile.lead}>` → `Your logo, colours and fonts — every template uses them. A template can still differ on its own Brand tab.`
   - Logo and marks' `cardHelp` → `The logo, the company stamp and the accreditation badges a template can place. PNG, JPG or SVG.`
   - Colours' card head: add `<Words as="p" className={profile.cardHelp}>Six named colours every template refers to by name — change one here and every template that uses it follows.</Words>` after its title.
2. **RS4a — none needed, for your information:** the shared `SendContractDialog` (`components/contracts/editor/dialogs.tsx`, mine) says its whole `subtitle` at a desk again, writes the link row whenever there is a link and shows the count at any length — your quote sends (Send for confirmation, reminders, the view link) get it too. R-220's Quotes twin is yours.
3. **RS1 — none needed:** `FolderGroup`'s `head` prop (added by B1 for 4-37) is now unused by the galleries; it can stay.
4. **RS6 — none needed:** R-373 is restored in `library-gallery.tsx`.

## 7 · ▲ For Vicky

1. **R-226 not done — it would undo C-07 (REG-3424, repair R181, 2026-10-31).** You had the demo's Default Quote rewritten to read as the Letter style, Fax line dropped. Putting "Fax:{studio_fax}" back in the preset makes the two differ again. Left as is; say if Fax should come back in both (a repair line, the preset, pm2-s44t's "no Fax" check).
2. **R-206 against C-123 (REG-3437).** C-123 left the contract editor's title as the switcher and its renames in ⋮ "as a quote's". The row's "where it was" is the meta row, so the field is back there (beside the switcher, not in it); ⋮ › Rename… stays. Taking the field out again is one line.
3. **R-207 through C-123, not the old meta row.** Your C-123 note planned R-207 as the header's `titleEdit`, and REG-3438 took the library editors' second row; so the template's name is typed in its header (pencil after it), and the meta row keeps only "How fields fill in".
4. **R-232 · REG-3438:** the payment schedule's old name row ("4 milestones · 10/30/30/30") came back as its information — the split was already a header tag, so its count is a new tag "4 payments". The project schedule's name-row weeks are already the card's foot ("Handover about n weeks after works start"), so no tag for them.
5. **Tags drawn in sentence case.** The restored chips (contract and template headers, library editors, T&Cs cards) use the calm build's `MetaChip kind="fact"` (what is not a status), so they sit with today's "Default" / "Studio default" / the T&Cs kind; and the facts the build had turned into words in the same clusters (Uploaded PDF · Sent together; Standard PDF · At handover — "Sent at handover" goes back to the tag's "At handover", as the gallery's) are tags again, so each cluster has one look. Say if you want the old capitals.
6. **R-225 brings back what 4-47 fixed (C-76):** a details row whose fields are empty prints its label over a blank — an "IC" with no NRIC on the client's paper and the template's canvas.
7. **R-217:** the desk's studio-agreement choice card (with its page drawn) left as a repeat of the restored foot button; "Continue" keeps its W-616 name for a template; ≤1024 the starter row's name stays "The studio agreement".
8. **The shared Send dialog** (R-212 · R-213 · R-215 · R-216): every host gets it — quotes (RS4a), invoices (pj-r5 restated here), purchase orders, meetings — whole subtitle at a desk, the link row, the count.
9. **R-219:** a browser that saved its own Contracts columns since the build keeps Signed copy hidden until Column settings turns it on (stored prefs win).
10. **R-210** reverses REG-B4.104 (the near-empty signed bar) and **R-223** reverses 4-23's "no first-visit banner" (REG-B4.207) — both are the rows themselves.
</content>
</invoke>
<invoke name="Monitor">
</invoke>
