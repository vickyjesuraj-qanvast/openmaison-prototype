import { existsSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { BUSY_WAIT_MS, guardLocalFile } from '@/lib/db/local-file'
import { refingerprint } from '@/lib/db/demo-fingerprints'
import { MENU_KEY, parseMenu, type MenuConfig, type MenuState } from '@/lib/menu/model'
import { doorOf } from '@/lib/menu/todo-door'   // (the consistency round 2026-11-25 — REG-6386) what the studio's menu closes, read as the bell reads it
import { NOTIFICATION_RULES_KEY, parseRules, reachChannels } from '@/lib/notifications/model'
import { KNOBS_KEY, parseKnobs } from './knobs'
import { DEMO_NAMES, PERSONAS, URBAN_HOME, URBAN_HOME_KEY, URBAN_HOME_KNOBS, URBAN_HOME_MENU } from './personas'
import { applyUrbanHomeFacts } from './urban-home-facts'

/*
 * (the studio switch 2026-11-24 — lane PU) MAKING THE PROTOTYPE'S PERSONA STUDIOS (lib/studios/personas.ts). Urban Home Design is the demo's
 * database copied whole, then its own settings over it: its name wherever the records name the studio, no logo, the Leads-first menu with
 * Urban Home's ticks, its knobs (the studio knobs 2026-11-27: lib/studios/knobs.ts), Reminders only, its own client-portal address. Made whenever the demo goes back to its base (lib/db/baseline.ts
 * `restoreBaseline` — Maison AI › Reset prototype, `npm run db:restore`, a fresh clone's first run) and by `npm run db:repair` when it is
 * missing (R204). A restore writes into the file the persona already has, so a server holding it open reads the new rows on its next query.
 *
 * Pure of the app's server modules (no 'server-only'): the restore and the repair script run it too.
 */

const q = (s: string) => `"${s.replace(/"/g, '""')}"`
const lit = (s: string) => `'${s.replace(/'/g, "''")}'`

/** Every text column of every table of a database — where a name can be written. */
async function textColumns(c: Client): Promise<{ table: string; column: string }[]> {
  const tables = (await c.execute(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_\\_%' ESCAPE '\\'`)).rows.map((r) => String(r.name))
  const out: { table: string; column: string }[] = []
  for (const t of tables) {
    for (const r of (await c.execute(`SELECT name, type FROM pragma_table_info(${lit(t)})`)).rows) {
      const type = String(r.type ?? '').toLowerCase()
      if (type === 'text' || type === '' || type.includes('char') || type.includes('clob')) out.push({ table: t, column: String(r.name) })
    }
  }
  return out
}

/** The studio's name wherever the records call it the demo's — the brand kit, the studio's details, its entities, its story, the letterheads
    and the words already sent — and a signed contract's fingerprint made again over its kept copy (lib/db/demo-fingerprints.ts), so its
    signing record still names the text it shows. */
async function renameStudio(c: Client, name: string): Promise<void> {
  const rows = async (sql: string) => (await c.execute(sql)).rows.map((r) => ({ ...r }) as Record<string, unknown>)
  const before = { contracts: await rows(`SELECT * FROM contracts`), contract_bundles: await rows(`SELECT * FROM contract_bundles`) }
  const stmts: string[] = []
  for (const { table, column } of await textColumns(c)) {
    const col = q(column)
    let expr = col
    for (const n of DEMO_NAMES) expr = `replace(${expr}, ${lit(n)}, ${lit(name)})`
    stmts.push(`UPDATE ${q(table)} SET ${col} = ${expr} WHERE ${col} LIKE ${lit(`%${DEMO_NAMES[1]}%`)}`)
  }
  await c.batch(stmts, 'write')
  const after = { contracts: await rows(`SELECT * FROM contracts`), contract_bundles: await rows(`SELECT * FROM contract_bundles`) }
  const moved = refingerprint(before, after)
  const was = new Map(after.contracts.map((r) => [r.id, r.document_hash]))
  const wasSet = new Map(after.contract_bundles.map((r) => [r.id, r.signing_hash]))
  await c.batch([
    ...(moved.contracts ?? []).filter((r) => r.document_hash !== was.get(r.id)).map((r) => ({ sql: `UPDATE contracts SET document_hash = ? WHERE id = ?`, args: [r.document_hash as string, r.id as string] })),
    ...(moved.contract_bundles ?? []).filter((r) => r.signing_hash !== wasSet.get(r.id)).map((r) => ({ sql: `UPDATE contract_bundles SET signing_hash = ? WHERE id = ?`, args: [r.signing_hash as string, r.id as string] })),
  ], 'write')
}

const putSetting = (key: string, value: unknown, at: Date) => ({
  sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  args: [key, JSON.stringify(value), Math.floor(at.getTime() / 1000)] as (string | number)[],
})

/** (the studio knobs 2026-11-27 — REG-7008) A menu as it is stored once a studio's project page and lists are knobs: without the two old fields
    (`projectPageOf` · `listsOpenOnOf` read the knob; the fields were only ever a fallback for an older file). */
const menuWithoutKnobFields = (m: MenuConfig): Omit<MenuConfig, 'projectPage' | 'listsOpenOn'> => {
  const { projectPage: _page, listsOpenOn: _lists, ...rest } = m
  void _page; void _lists
  return rest
}

/** Urban Home Design's own settings over the demo's copy. */
async function applyUrbanHome(c: Client, at: Date): Promise<void> {
  await renameStudio(c, URBAN_HOME.name)
  const read = async (key: string): Promise<unknown> => {
    const [r] = (await c.execute({ sql: `SELECT value FROM settings WHERE key = ?`, args: [key] })).rows
    if (!r) return null
    try { return JSON.parse(String(r.value)) } catch { return null }
  }
  /* no logo of theirs yet: the brand kit's marks go, so the studio block, the papers and the portal wear its initial (a studio with no logo) */
  const brand = (await read('brand')) as { kit?: Record<string, unknown> } | null
  const kit = brand?.kit ? { ...brand.kit, logo: null, logoDark: null } : null
  /* Studio notifications: Reminders only (round 6's choice, as Settings › Studio notifications writes it — In app stays as it was) */
  const rules = parseRules(await read(NOTIFICATION_RULES_KEY))
  /* its client portal's own address; the demo's old one stays in its history, so a link sent to it lands on the new one */
  const slugs = (await c.execute(`SELECT slug FROM portal_addresses`)).rows.map((r) => String(r.slug))
  const sec = Math.floor(at.getTime() / 1000)
  await c.batch([
    putSetting(MENU_KEY, menuWithoutKnobFields(parseMenu(URBAN_HOME_MENU)), at),   // (the studio knobs 2026-11-27 — REG-7008) its project page and lists are knobs: the menu carries neither
    /* (the studio knobs 2026-11-27 — REG-7008) its knobs: every ask of theirs, set for this studio alone — the demo's copy carries none */
    putSetting(KNOBS_KEY, parseKnobs(URBAN_HOME_KNOBS), at),
    putSetting(NOTIFICATION_RULES_KEY, parseRules({ ...rules, channels: reachChannels('reminders', rules.channels), reach: 'reminders' }), at),
    ...(kit ? [putSetting('brand', { ...brand, kit }, at)] : []),
    { sql: `UPDATE portal_addresses SET retired_at = ? WHERE retired_at IS NULL AND slug <> ?`, args: [sec, URBAN_HOME.portalSlug] },
    slugs.includes(URBAN_HOME.portalSlug)
      ? { sql: `UPDATE portal_addresses SET retired_at = NULL WHERE slug = ?`, args: [URBAN_HOME.portalSlug] }
      : { sql: `INSERT INTO portal_addresses (slug, created_at, created_by, retired_at) VALUES (?, ?, NULL, NULL)`, args: [URBAN_HOME.portalSlug, sec] },
  ], 'write')
  await readClosedNotices(c, { config: parseMenu(URBAN_HOME_MENU), facts: { hasProject: true }, knobs: parseKnobs(URBAN_HOME_KNOBS) }, sec)   // (the studio knobs 2026-11-27) its page is a knob: the doors read Schedule first
  await applyUrbanHomeFacts(c, at)   // (round 19, ST-07 — REG-8369) its own email, website, socials, UEN and address: a reset keeps them
}

/** (the consistency round 2026-11-25 — REG-6386, A2-09) A studio made with its own menu starts with its members' bells read where that menu keeps
    the place from them: the demo's notices about a place a Designer here never opens (Issues, Chat, a project's Client tab …) were half a
    Designer's bell, unread for ever. They stay in the bell, folded under its one line; only their unread mark goes. */
async function readClosedNotices(c: Client, menu: MenuState, sec: number): Promise<void> {
  const roles = new Map((await c.execute(`SELECT id, role FROM members`)).rows.map((r) => [String(r.id), String(r.role)]))
  const unread = (await c.execute(`SELECT id, member_id, href FROM notifications WHERE read_at IS NULL AND href IS NOT NULL`)).rows
  const closed = unread.filter((r) => doorOf(roles.get(String(r.member_id)) ?? null, String(r.href), menu) === null).map((r) => String(r.id))
  for (let i = 0; i < closed.length; i += 200) {
    const part = closed.slice(i, i + 200)
    await c.execute({ sql: `UPDATE notifications SET read_at = ? WHERE id IN (${part.map(() => '?').join(', ')})`, args: [sec, ...part] })
  }
}

/** Each persona's own settings, written over the demo's copy. */
const APPLY: Record<string, (c: Client, at: Date) => Promise<void>> = { [URBAN_HOME_KEY]: applyUrbanHome }

/** Where the demo's database file is, for a `file:` address — null for a remote one (no studio beside it). */
export function demoFileOf(url: string): string | null {
  return url.startsWith('file:') ? path.resolve(url.slice('file:'.length).split('?')[0]!) : null
}
export const homeOf = (demoFile: string) => `${demoFile}.studios`
export const personaFile = (demoFile: string, key: string) => path.join(homeOf(demoFile), `${key}.db`)

const dropFile = async (file: string) => { for (const f of [file, `${file}-wal`, `${file}-shm`, `${file}-journal`]) await rm(f, { force: true }) }

/** Copy every table the two databases share, row for row, from the demo's into a persona's own file — in place, so a server that holds the
    file open reads the new rows (a file swapped under it would keep the old). */
async function copyInto(target: Client, demoFile: string): Promise<void> {
  const tablesOf = async (schema: string) => (await target.execute(`SELECT name FROM ${schema}.sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`)).rows.map((r) => String(r.name))
  await target.execute(`PRAGMA foreign_keys = OFF`)
  await target.execute({ sql: `ATTACH DATABASE ? AS src`, args: [demoFile] })
  try {
    const mine = new Set(await tablesOf('main'))
    const theirs = (await tablesOf('src')).filter((t) => mine.has(t))
    const script: string[] = ['BEGIN IMMEDIATE']
    for (const t of mine) script.push(`DELETE FROM main.${q(t)}`)
    for (const t of theirs) {
      const cols = (await target.execute(`SELECT name FROM pragma_table_info(${lit(t)}, 'main')`)).rows.map((r) => String(r.name))
      const src = new Set((await target.execute(`SELECT name FROM pragma_table_info(${lit(t)}, 'src')`)).rows.map((r) => String(r.name)))
      const both = cols.filter((c) => src.has(c)).map(q).join(', ')
      if (both) script.push(`INSERT INTO main.${q(t)} (${both}) SELECT ${both} FROM src.${q(t)}`)
    }
    script.push('COMMIT')
    await target.executeMultiple(script.join(';\n'))
  } finally {
    try { await target.execute(`DETACH DATABASE src`) } catch { /* detached with the connection */ }
  }
}

/**
 * Make the prototype's persona studios from the demo's database as it is now — every one (`mode: 'all'`, a restore: each comes back to the base
 * with its own settings) or only those missing (`'missing'`, the repair: one Vicky changed by hand is kept). `demo` is the demo's own client
 * (never the request's open studio). A persona's file that is there is written in place, so a server holding it open reads the new rows on its
 * next query. Answers what it did, per studio.
 */
export async function makePersonaStudios(o: { demo: Client; demoUrl: string; mode: 'all' | 'missing'; at?: Date }): Promise<{ key: string; did: 'made' | 'restored' | 'kept' }[]> {
  const demoFile = demoFileOf(o.demoUrl)
  if (!demoFile) return []
  const at = o.at ?? new Date()
  const out: { key: string; did: 'made' | 'restored' | 'kept' }[] = []
  await mkdir(homeOf(demoFile), { recursive: true })
  for (const p of PERSONAS) {
    const file = personaFile(demoFile, p.key)
    const there = existsSync(file)
    if (there && o.mode === 'missing') { out.push({ key: p.key, did: 'kept' }); continue }
    if (!there) {
      await dropFile(file)
      await o.demo.execute({ sql: `VACUUM INTO ?`, args: [file] })   // the demo's file, whole and consistent, as a new file
    }
    /* its own client for the copy and the settings — one connection, so the attached demo is there for the whole copy */
    const own = guardLocalFile(createClient({ url: `file:${file}`, timeout: BUSY_WAIT_MS }), `file:${file}`)
    try {
      if (there) await copyInto(own, demoFile)
      await APPLY[p.key]!(own, at)
    } catch (e) {
      try { own.close() } catch { /* closing */ }
      if (!there) await dropFile(file)   // never half a studio
      throw e
    }
    own.close()
    out.push({ key: p.key, did: there ? 'restored' : 'made' })
  }
  return out
}
