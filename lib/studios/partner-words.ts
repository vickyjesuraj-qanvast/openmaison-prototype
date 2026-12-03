import { knobOf, type MenuState } from '@/lib/menu/model'

/**
 * (round 18 lane F, REG-7980 — the walk of the presenter's kit: "With it off, the app never mentions Qanvast" was not yet true) A studio that
 * isn't a Qanvast partner (the platform knob `qanvastPartner` off, map 86 lane S) reads no "Qanvast" anywhere a member goes. Lane S hid the
 * places that are Qanvast's own (Qanvast Ops, Return Lead, the listing, the Hangouts card); this is the same knob read for what the records say:
 * the same data serves both settings, so nothing stored changes — the words are the studio's at read time, as `inStudioWords` does for a place's
 * name. A partner studio (the standard) reads every word as before. Pure and client-safe: the server reads the knob once the request's menu is
 * in place (`loadMenu`), the browser from the shell's.
 */

/** Whether the studio is a Qanvast partner — OpenMaison's standard (on). */
export const isPartner = (s?: MenuState): boolean => knobOf('qanvastPartner', s) === 'on'

/** What a non-partner studio's screen calls the stored lead source "Qanvast" (invented copy). The stored value stays: filters, query keys and
    the server's rules (Return Lead) read it. */
export const OFF_SOURCE = 'Listing platform'

/** A lead's source as the screen says it. */
export const sourceWords = (source: string, s?: MenuState): string => (source === 'Qanvast' && !isPartner(s) ? OFF_SOURCE : source)

/** A stored sentence that names Qanvast (a to-do's title, a remark, a meeting's place, a reason), in a non-partner studio's words: a Hangout is
    said without its owner's name; the platform's team and the platform itself in plain words. A partner studio's text is returned as it is. */
export function partnerText(text: string, s?: MenuState): string
export function partnerText(text: string | null, s?: MenuState): string | null
export function partnerText(text: string | null, s?: MenuState): string | null {
  if (!text || !/qanvast/i.test(text) || isPartner(s)) return text
  return text
    .replace(/\bQanvast Hangouts?\b/g, (m) => m.slice('Qanvast '.length))
    .replace(/\b(?:the )?Qanvast team\b/gi, 'the platform team')
    .replace(/^Qanvast$/, OFF_SOURCE)
    .replace(/\bQanvast(?:’s|'s)/g, 'the listing platform’s')
    .replace(/\bQanvast\b/g, 'the listing platform')
    .replace(/^the listing platform/, 'The listing platform')
}
