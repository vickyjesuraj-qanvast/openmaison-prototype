/**
 * (the sales demo 2026-11-30, audit F10 — Vicky: "build all the pending items as recommended") A scripted first consultation for the demo: one
 * press feeds it into "What's being said", a line at a time, so Meeting Copilot has something to read without anyone typing. BY RULE — no model,
 * nothing recorded; the lines are plain words the co-pilot's rules already know (a budget, a date, another studio's quote, a price worry, a
 * spouse to ask, the rooms, a yes). Pure and client-safe. *(invented copy)*
 */
export const SAMPLE_CONVERSATION: readonly string[] = [
  'Client: We’re thinking of redoing the kitchen and both bathrooms in our 4-room HDB.',
  'Me: Lovely. Do you have a budget in mind?',
  'Client: Our budget is around 70k, but we can stretch to 80k if it’s worth it.',
  'Me: And when would you like it done?',
  'Client: We need it done by end of March — we’re moving in by April.',
  'Client: We’re also comparing with another studio. They quoted 62k.',
  'Me: Happy to walk you through what’s in ours.',
  'Client: That’s a lot more than we expected for the bathrooms though.',
  'Client: My husband needs to see it before we decide.',
  'Client: What about the master bedroom wardrobe, and the living room feature wall?',
  'Me: Yes — I’ll add both to the quote.',
  'Client: We feel good about your team. Let’s go ahead once he’s seen the quote.',
]
/** The gap between two lines (ms). */
export const SAMPLE_GAP_MS = 1500
