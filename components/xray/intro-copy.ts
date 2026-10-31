/** (REG-529 · pending modules S19 — REG-708) Quote X-Ray's intro words, once: the setup draws them and its ghost sets them as bars, so the
    ghost's intro wraps where the page's does.
    (the calm UI build 2026-10-27, 6-10 · W-139) Once the box is dismissed the page says what it is in one line (`lede`) with "How it works"
    beside it — the three points open in a drawer; the box (`title` + `points`) shows on every visit until it is dismissed (the restore
    2026-10-31, R-348). The note's "Always check the numbers" sits beside Compare, where it matters (`check`). */
export const XRAY_INTRO = {
  lede: 'Compare a quote with another studio’s, item by item.',
  how: 'How it works',
  title: 'Compare a quote with another studio’s, item by item.',
  points: [
    ['The real price difference', ' — after counting the work each quote includes or leaves out.'],
    ['Up to three points to tell your client', ' — missing items, prices worth a question, materials and brands.'],
    ['A WhatsApp message ready to send', ' — edit it in your own words and go.'],
  ] as const,
  check: 'Always check the numbers before you send anything to a client.',
}
/** (pending modules S21 — REG-708) the setup's own words its ghost sets as bars, so the ghost's boxes wrap where the page's do */
export const DROP_HELP = 'Drop a file or browse · PDF, PNG, JPG, WebP, CSV or XLSX'
/** (the calm UI build 2026-10-27, 6-14 · W-229) the other studio's box reads "Their quote" */
export const SETUP_WORDS = { lead: 'Lead', other: 'Their quote', yours: 'Your quote', question: 'Which quote is the client comparing against?' }
/** (the restore 2026-10-31, R-349) the captions over each field, as before the calm UI build — the page and its ghost */
export const SETUP_CAPTIONS = { lead: 'Lead', yours: 'Your quote', other: 'The other studio’s quote' }
/** (the calm UI build 2026-10-27) Recent comparisons' card head, sentence case (T-06) — the page and its ghost */
export const RECENTS_HEAD = 'Recent comparisons'
