import { NAME_CHOICES, currentMenu, wordsFor, type MenuState, type NamedPlace } from '@/lib/menu/model'

/**
 * (Call it…, REG-5469 — Vicky 19 Nov: "the choice changes the menu, the page, a lead's and a project's tab, buttons, ⌘K and the bell") The
 * bell's words in the studio's: a row was written when it was raised (138 places write one, and rows already sent keep their text), so the
 * studio's word goes in where the row is read — every word a place has gone by becomes the one the studio chose, with its article ("an issue"
 * → "a ticket"), its plural, its capital and its possessive. Names that are not the place stay: Quote X-Ray (a tool), Quotes & pricing (a
 * Settings module), a `{placeholder}` in a message template and anything in quotation marks. A derived reminder's title is its record's own name
 * and is never passed here. Pure; with OpenMaison's words it changes nothing but an old "task".
 */

/* kept as written: two names, a template's fields, and whatever sits in quotation marks — a member's or a client's own words (“Send the kitchen quote”) */
const KEEP = [/Quote X-Ray/g, /\{[a-z_]+\}/g, /“[^”]*”/g, /"[^"]*"/g]

/* (One Settings 2026-11-27, REG-7161) a row raised before Company and Settings became one place names them the old way: read it in today's
   names — Company's pages are Settings' rows, Finance and Reports places of their own, and the three modules' one names (Quote rules, Project
   rules, Finance rules). "Quote rules" then takes the studio's word for quotes, as any other "quote" does. */
const OLD_PLACES: readonly [RegExp, string][] = [
  [/Company › Finance › /g, 'Finance › '], [/Company › Finance\b/g, 'Finance'],
  [/Company › Reports › /g, 'Reports › '], [/Company › Reports\b/g, 'Reports'],
  [/Company › /g, 'Settings › '], [/Kept in Company/g, 'Related'],
  [/Quotes (?:&amp;|&) pricing/g, 'Quote rules'],
  [/Settings › Projects\b/g, 'Settings › Project rules'], [/Settings › Finance\b(?! rules)/g, 'Settings › Finance rules'],
  [/Settings › Notifications\b/g, 'Settings › Studio notifications'],
  /* (Dane's review 2026-12-04) a row raised before AI credits became AI tokens reads in today's word */
  [/\bAI credit(s?)\b/g, 'AI token$1'], [/\bAI Credit(s?)\b/g, 'AI Token$1'],
]

type Form = 'one' | 'many'
function alternation(k: NamedPlace, f: Form): string {
  return NAME_CHOICES[k].map((n) => n[f].replace(/-/g, '\\-')).sort((a, b) => b.length - a.length).join('|')
}
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1)
const caseLike = (model: string, word: string) => (model === model.toUpperCase() && model.length > 1 ? word.toUpperCase() : /^[A-Z]/.test(model) ? cap(word) : word)
const articleOf = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a')

/** One place's words in a text, made the studio's. */
function swapPlace(text: string, k: NamedPlace, s: MenuState): string {
  const w = wordsFor(k, s)
  const many = alternation(k, 'many'), one = alternation(k, 'one')
  /* "an issue" / "A task" — the article follows the word it now stands before */
  text = text.replace(new RegExp(`\\b(an?)\\s+(${one})\\b(?![\\-\\w])`, 'gi'), (_m, a: string, n: string) => `${caseLike(a, articleOf(w.one))} ${caseLike(n, w.one)}`)
  text = text.replace(new RegExp(`(?<![\\w\\-])(${many})\\b(?![\\-\\w])`, 'gi'), (n: string) => caseLike(n, w.many))
  text = text.replace(new RegExp(`(?<![\\w\\-])(${one})\\b(?![\\-\\w])`, 'gi'), (n: string) => caseLike(n, w.one))
  return text
}

/** A text in the studio's words — the bell's rows, its event names and the messages it sends members. */
export function inStudioWords(text: string, s: MenuState = currentMenu()): string {
  if (!text) return text
  const kept: string[] = []
  let t = text
  for (const re of KEEP) t = t.replace(re, (m) => { kept.push(m); return `\u0000${kept.length - 1}\u0000` })
  /* (REG-7161) after the mask — a member's own words in quotation marks stay as they wrote them — and before the studio's words, so "Quote rules"
     takes them too */
  for (const [re, now] of OLD_PLACES) t = t.replace(re, now)
  for (const k of Object.keys(NAME_CHOICES) as NamedPlace[]) t = swapPlace(t, k, s)
  /* a kept piece can hold another — “{comment}” is a field inside quotation marks — so put back until none is left (a bug fix: one pass left
     the field as a marker, and the email lost the comment) */
  for (let i = 0; i <= kept.length && /\u0000\d+\u0000/.test(t); i++) t = t.replace(/\u0000(\d+)\u0000/g, (_m, n: string) => kept[Number(n)]!)
  return t
}
