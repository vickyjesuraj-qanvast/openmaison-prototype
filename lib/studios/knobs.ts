/**
 * (the studio knobs, 2026-11-27 — REG-7000…) **Per-studio knobs.** Vicky: "control per studio is needed". Demo Studio and every new studio show
 * OpenMaison's standard; a studio's own asks (Urban Home's first) are knobs set for that studio alone. Agreed with Yash the same day: the same keys in
 * the prototype and in PLG, where a knob lives in `studios.settings.knobs.<key>` inside its module's switch — plan
 * https://claude.ai/artifact/SRu2qL5riadVyJcxoGLaTo, spec `.claude/calm-build/knobs/spec-for-yash.md`.
 *
 * The rule, everywhere: a knob's value is the studio's stored value when it is one of the knob's values, else the knob's default — and the default
 * IS OpenMaison's standard. Unset, malformed or unread means the standard. Pure: no database, safe in the browser and on the server.
 *
 * In the prototype a studio's knobs are its `settings` row `knobs` (a JSON object), read once a request with the studio's menu
 * (lib/menu/queries.ts) and installed with it in the browser; read them with `knobOf(key)` (lib/menu/model.ts).
 * `setBy`: 'platform' = OpenMaison sets it per studio (Qanvast Ops › Studios; a studio member can't), 'owner' = the studio's Owner / Admin in Settings.
 */

export const KNOBS_KEY = 'knobs'

export type KnobSetBy = 'platform' | 'owner'
export type KnobModule = 'shell' | 'leads' | 'todos' | 'projects'

type Def<K extends string, V extends string> = {
  key: K
  module: KnobModule
  /** every value it may hold — the first is the default (OpenMaison's standard) */
  values: readonly [V, ...V[]]
  setBy: KnobSetBy
  /** the console's words */
  label: string
  /** one line: what changes when it is set off the default */
  says: string
  /** the plan's call and the register rows of what it gates */
  reg: string
}

const def = <K extends string, V extends string>(d: Def<K, V>): Def<K, V> => d

export const KNOBS = [
  def({ key: 'projects.page', module: 'projects', values: ['standard', 'schedule_first'], setBy: 'platform', label: 'A project’s page',
    says: 'No Overview: Schedule first, six tabs in the studio’s order, To-dos in a window, each tab’s top carries the Overview’s pieces.', reg: 'call 1 · REG-6454 (round 9)' }),
  def({ key: 'lists.open_on', module: 'shell', values: ['open', 'all'], setBy: 'owner', label: 'Lists open on',
    says: 'Leads, Projects and Issues open on All instead of the open ones.', reg: 'call 7 · REG-6455 · REG-6348' }),
  /* (the sales demo 2026-11-30, lane S — audit W-01 · A1-12) A studio that isn't a Qanvast partner never meets the word Qanvast: no Qanvast Ops
     place, no Return Lead, no "Listed on Qanvast", no Qanvast lead source as a default. The standard is on (a partner studio, as before). */
  def({ key: 'qanvastPartner', module: 'shell', values: ['on', 'off'], setBy: 'platform', label: 'A Qanvast partner',
    says: 'Off, the studio never meets the word Qanvast: no Qanvast Ops, no Return Lead, no Qanvast listing, source or Hangout places.', reg: 'sales demo W-01' }),
  /* (REG-7084, Vicky 2026-11-27: "for urban home the company tab can be inside the studio pop over window, just above the setting tab" · "also for
     urban home move the marketplace tab within the studio popover window") */
  /* (One Settings 2026-11-27 — C14) Company is the menu's Settings now: the knob keeps Settings off the menu (it is always in the studio menu) with
     Marketplace above it; Finance and Reports stay on the menu. The stored values never change, only their words. */
  /* (the studio menu 2026-11-28 — REG-7194) RETIRED: `menu.studio_menu` (values `settings` · `marketplace_company`, platform-set, "The studio menu
     holds") — Vicky's word for every studio, "remove [Settings] from the sidebar … move the marketplace and report inside the popover window": the
     studio menu holds Marketplace, Reports and Settings for every studio (lib/menu/model.ts `STUDIO_MENU_KEYS`), more than the knob's value did,
     so nothing is left for it to change. A stored value is no longer read (`parseKnobs` drops a key it doesn't know); PLG's key goes with it. */
  def({ key: 'todos.group_by', module: 'todos', values: ['none', 'due'], setBy: 'platform', label: 'To-dos open grouped by',
    says: 'To-do lists open grouped by due date (Overdue · Today · Next 7 days · Later · Done); the due chips step aside.', reg: 'call 8 · REG-5492…5505' }),
  def({ key: 'todos.designer_scope', module: 'todos', values: ['all', 'mine'], setBy: 'platform', label: 'A Designer’s To-dos open on',
    says: 'A Designer’s To-dos open on My to-dos; every other role keeps All.', reg: 'call 9 · REG-5494' }),
  def({ key: 'todos.source_control', module: 'todos', values: ['bar', 'filters'], setBy: 'platform', label: 'All · Leads · Projects on To-dos',
    says: 'All · Leads · Projects leaves the To-dos bar for Filters › Lead or project.', reg: 'call 10 · REG-5495' }),
  def({ key: 'todos.columns_at_rest', module: 'todos', values: ['shown', 'calm'], setBy: 'platform', label: 'To-do columns at rest',
    says: 'Creator and Status rest in Column settings on every to-do table.', reg: 'call 11 · REG-5498' }),
  def({ key: 'projects.schedule_payment_marks', module: 'projects', values: ['shown', 'hidden'], setBy: 'platform', label: 'Payment marks on the Schedule',
    says: 'The Schedule leaves out its payment words, marks and Next payment figure.', reg: 'call 14 · REG-5682' }),
  def({ key: 'projects.schedule_todos', module: 'projects', values: ['off', 'beside'], setBy: 'platform', label: 'To-dos beside the Schedule',
    says: 'A To-dos column beside the Schedule (under it below 1200).', reg: 'call 15 · REG-5680' }),
  def({ key: 'leads.suggest_todos_after_log', module: 'leads', values: ['contacted_desk', 'every_move'], setBy: 'platform', label: 'Suggested to-dos after a log',
    says: 'Every log that moves a lead — the phone’s log sheet, the Dashboard’s Log the call, the desk’s Met — offers Suggested to-dos.', reg: 'call 16 · REG-5774 · REG-5776' }),
] as const

export type KnobDef = (typeof KNOBS)[number]
export type KnobKey = KnobDef['key']
/** The values one knob may hold. */
export type KnobValue<K extends KnobKey> = Extract<KnobDef, { key: K }>['values'][number]
/** A studio's stored knobs — only the ones it set; anything missing reads as the default. */
export type StudioKnobs = { readonly [K in KnobKey]?: KnobValue<K> }

const BY_KEY = new Map<string, KnobDef>(KNOBS.map((k) => [k.key, k]))

export const knobDef = <K extends KnobKey>(key: K): Extract<KnobDef, { key: K }> => BY_KEY.get(key) as Extract<KnobDef, { key: K }>
export const knobDefault = <K extends KnobKey>(key: K): KnobValue<K> => knobDef(key).values[0] as KnobValue<K>
export const isKnobKey = (k: string): k is KnobKey => BY_KEY.has(k)

/** Whether `v` is one of the knob's values. */
export const isKnobValue = <K extends KnobKey>(key: K, v: unknown): v is KnobValue<K> =>
  typeof v === 'string' && (knobDef(key).values as readonly string[]).includes(v)

/** A stored `knobs` value read: only known keys holding one of their values survive. Pure. */
export function parseKnobs(v: unknown): StudioKnobs {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: Record<string, string> = {}
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (isKnobKey(k) && isKnobValue(k, x)) out[k] = x
  return out as StudioKnobs
}

/** THE rule: the studio's value when it holds a valid one, else the default (OpenMaison's standard). Pure. */
export function knobValue<K extends KnobKey>(knobs: StudioKnobs | null | undefined, key: K): KnobValue<K> {
  const v: unknown = knobs?.[key]
  return isKnobValue(key, v) ? v : knobDefault(key)
}

/** Whether the studio runs this knob off its default. */
export const knobSet = (knobs: StudioKnobs | null | undefined, key: KnobKey): boolean => knobValue(knobs, key) !== knobDefault(key)

/** A copy with one knob set — `null` or the default removes it (the studio follows the standard again). Pure. */
export function withKnob<K extends KnobKey>(knobs: StudioKnobs | null | undefined, key: K, v: KnobValue<K> | null): StudioKnobs {
  const out: Record<string, string> = { ...(knobs ?? {}) }
  if (v === null || v === knobDefault(key)) delete out[key]
  else out[key] = v
  return out as StudioKnobs
}

/* ── (the studio knobs 2026-11-27, lane KP — REG-7000…) the console's words (Qanvast Ops › Studios) and the rules a refused write answers with.
   Display words only — the keys and the values above are what the prototype and PLG share. *(invented copy)* ── */

/** A module's name over its knobs, in the console's order. */
export const KNOB_MODULES: readonly { key: KnobModule; label: string }[] = [
  /* (REG-7084) the studio menu's knob sits under the shell's name too: "The menu and lists" */
  { key: 'shell', label: 'The menu and lists' }, { key: 'leads', label: 'Leads' }, { key: 'todos', label: 'To-dos' }, { key: 'projects', label: 'Projects' },
]

/** Each value's words on its chip — the first of each is OpenMaison's standard. Typed by the list, so a new knob or value can't go unnamed. */
export const KNOB_VALUE_WORDS: { readonly [K in KnobKey]: Readonly<Record<KnobValue<K>, string>> } = {
  'projects.page': { standard: 'Overview first', schedule_first: 'Schedule first' },
  'lists.open_on': { open: 'Open ones', all: 'All' },
  qanvastPartner: { on: 'Partner', off: 'Not a partner' },
  'todos.group_by': { none: 'Not grouped', due: 'By due date' },
  'todos.designer_scope': { all: 'All to-dos', mine: 'My to-dos' },
  'todos.source_control': { bar: 'On the bar', filters: 'In Filters' },
  'todos.columns_at_rest': { shown: 'On the table', calm: 'In Column settings' },
  'projects.schedule_payment_marks': { shown: 'Shown', hidden: 'Left out' },
  'projects.schedule_todos': { off: 'Off', beside: 'Beside the Schedule' },
  'leads.suggest_todos_after_log': { contacted_desk: 'After Contacted', every_move: 'After every move' },
}
/** A value's words. */
export const knobValueWords = (key: KnobKey, v: string): string => (KNOB_VALUE_WORDS[key] as Record<string, string>)[v] ?? v

/** Why a knob's write is refused — a refusal answers `{ error: <rule> }`. */
export const KNOB_RULES = {
  /** a studio's own action handed a knob OpenMaison sets */
  platform: 'OpenMaison sets this for your studio',
  /** the console handed a knob the studio's Owner sets */
  owner: 'The studio’s Owner or an Admin sets this in Settings › Menu',
  /** the console, to anyone but an Owner */
  operator: 'Only an Owner changes a studio’s knobs',
  /** a studio's own action, to anyone but an Owner or an Admin */
  studio: 'Only an Owner or an Admin changes this',
  unknown: 'That isn’t one of OpenMaison’s knobs',
  value: 'That isn’t one of the knob’s choices',
} as const

/** The console's own words (Qanvast Ops › Studios, a studio's card). *(invented copy)* */
export const KNOB_CONSOLE = {
  title: 'Knobs',
  allStandard: 'Everything on OpenMaison’s standard',
  off: (n: number) => `${n} off OpenMaison’s standard`,
  /** the first chip of every knob */
  standardChip: (words: string) => `${words} · standard`,
  back: 'Back to the standard',
  setByStudio: 'The studio sets this in Settings › Menu',
  readOnly: 'Only an Owner changes a studio’s knobs',
  /* short: the snackbar is one studio's card's, and holds two lines at most */
  said: (label: string, words: string) => `${label}: ${words}`,
  saidStandard: (label: string) => `${label}: back to the standard`,
} as const
