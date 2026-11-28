# The price book inside the quote editor (REG-662, 2026-09-25)

_Moved verbatim from CLAUDE.md › Map on 2026-11-26 (entry 19 of the round records, in the old order)._

**The price book inside the quote editor (REG-662, 2026-09-25)** — "Price book" is the name everywhere (the owner's pick); the Create strip's *My Items* tile (`bookTick` in `quote-editor.tsx`) and the Items table's *Price book* link open `components/quotes/editor/items/price-book-dialog.tsx` over the quote (the Templates modal's frame: My Items · My Sections, search, chips, ticks across both tabs, *Manage Price book* → Company with the way back); `addFromBook` in `items-section.tsx` adds in tick order at the end as one Undo step; Add Item's type-ahead dropdown is unchanged. Server: `renumber` returns the list made 0…n and every placement in `app/quotes/items-actions.ts` reads through it (saved positions can have gaps). Probe `design-source/verify/price-book-modal/verify-pb-modal.cjs` (18).
