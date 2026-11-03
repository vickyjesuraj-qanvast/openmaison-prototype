/**
 * (pending calls 2026-11-03 — card c32, his "As recommended"; 1.0's a5ef2dea8 `boldSpecRuns`, Style ID's UAT row 544) The spec words a template
 * may print bold in a PLAIN description — however it was entered (uploaded, pasted, typed in the grid): a whole line naming an aircon model
 * (CU / FCU model, compressor unit, fan coil unit) or a JOTUN, NIPPON or anti-mould paint; the value after "> Size:"; an "Up to $X psf"
 * allowance — and 2.0's "Up to S$X psf" too. A line with none comes back as one plain run. Pure: the print and the probes alike.
 */
export type SpecRun = { text: string; bold: boolean }

const WHOLE_LINE = /^(?:>\s*)?(?:CU Model|FCU Model|Compressor Unit|Fan Coil Unit)\s*:|\bJOTUN\b|\bNIPPON\b|Anti-Mould Paint/i
const SIZE = /^(\s*>\s*Size:\s*)(\S.*)$/i
const PSF = /(Up to S?\$\s?[\d.,]+\s*psf)/i

/** One description line as runs, the spec words bold. */
export function specRuns(line: string): SpecRun[] {
  if (!line.trim()) return [{ text: line, bold: false }]
  if (WHOLE_LINE.test(line)) return [{ text: line, bold: true }]
  const size = SIZE.exec(line)
  if (size) return [{ text: size[1]!, bold: false }, { text: size[2]!, bold: true }]
  const parts = line.split(PSF)
  if (parts.length === 1) return [{ text: line, bold: false }]
  return parts.map((text, i) => ({ text, bold: i % 2 === 1 })).filter((r) => r.text !== '')
}
/** Whether the line holds any spec word at all. */
export const hasSpecWords = (line: string) => specRuns(line).some((r) => r.bold)
