/**
 * (the sales demo 2026-11-30 — reviewer 5's D-23) A bell row's stored words, read in the row standard: money as "S$ 6,104" (a space, whole dollars —
 * cents only when there are some, "S$ 38.50"), and "on no PO" as "with no PO". Stored text is never rewritten; this runs at read time, beside
 * `inStudioWords`, in the bell only (a paper or an email keeps its own cents).
 */
export function inRowWords(text: string): string {
  if (!text) return text
  return text
    .replace(/S\$\s?(\d[\d,]*)(?:\.(\d{2}))?/g, (_m, whole: string, cents: string | undefined) => `S$ ${whole}${cents && cents !== '00' ? `.${cents}` : ''}`)
    .replace(/\bon no PO\b/g, 'with no PO')
}
