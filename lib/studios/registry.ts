import 'server-only'
import { readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { and, desc, eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import type { Client } from '@libsql/client'
import { cookies } from 'next/headers'
import { demoDatabase, forgetStudioClient, openStudioUrl, schema, setOpenStudioUrl, setServerStudioUrl, studioClient, studioFileUrl, studioReady, studiosHomeOf } from '@/lib/db'
import { COOKIE_SECURE, OPEN_STUDIO_COOKIE, SEEN_DAYS } from '@/lib/auth/paths'
import { SALES_DEMO } from '@/lib/demo/sales'
import { PERSONAS, isPersonaKey } from './personas'   // (the studio switch 2026-11-24) Urban Home Design, the prototype's second studio
import { members, settings, studioInvitations } from '@/lib/db/schema'
import type { Contact } from '@/lib/auth/model'
import { parseStudio, shortStudioName } from '@/lib/settings/types'
import { DEMO_KEY, ORIGIN_KEY, isStudioKey, parseOrigin, type StudioOrigin } from './model'

/*
 * (pending modules S31 — his "build all of them" 2026-10-11; card onboarding:studio-sign-up) The studios on THIS PROTOTYPE: the demo's database
 * (DATABASE_URL) and the studios started here by signing up, each a database of its own in `<the demo's file>.studios/` (`<key>.db`) — so a
 * new studio never mixes with the demo's records and the demo's file is never written by one. One is open at a time (lib/db/index.ts):
 * signing up opens the new one, signing in with a studio's number opens that studio, the studio block's Studios group (demo only) switches,
 * and Reset prototype to base opens the demo and clears the studios started here. A remote database (Turso) has no folder beside it: there
 * signing up says the developers set studios up (their tenancy replaces all of this).
 * (the studio switch 2026-11-24 — lane PU) One is open PER BROWSER (lib/db/index.ts, the `OPEN_STUDIO_COOKIE`): Vicky in the demo and Urban Home
 * in theirs at once. The folder also holds the prototype's PERSONAS — Urban Home Design, a copy of the demo's records with Urban Home's
 * settings (lib/studios/personas.ts) — part of the base: Reset puts them back with the demo, and only the studios started here go.
 */

/** Where this prototype keeps the studios started on it — beside the demo's database file; null for a remote database. */
export function studiosHome(): string | null { return studiosHomeOf() }
const fileOf = (home: string, key: string) => path.join(home, `${key}.db`)
export const studioUrlOf = (home: string, key: string) => studioFileUrl(home, key)

/** The studio this browser has open — its key, or DEMO_KEY. (the studio switch 2026-11-24) This request's — each browser holds its own. */
export function openStudioKey(): string {
  const u = openStudioUrl()
  return u ? path.basename(u.slice('file:'.length), '.db') : DEMO_KEY
}

/** The keys of the studios started on this prototype, oldest name first (no folder yet → none). */
export async function madeStudioKeys(): Promise<string[]> {
  const home = studiosHome()
  if (!home) return []
  try { return (await readdir(home)).filter((f) => f.endsWith('.db')).map((f) => f.slice(0, -3)).filter(isStudioKey).sort() }
  catch { return [] }
}
/** (the studio switch 2026-11-24) The persona studios this prototype holds now — Urban Home Design once it was made (lib/studios/personas.ts). */
export async function personaKeys(): Promise<string[]> {
  const home = studiosHome()
  if (!home || SALES_DEMO) return []   // (the sales demo 2026-11-30, F13) a sales build never offers another client's studio: sign-in's "Choose a studio" has only the demo
  try { const files = new Set(await readdir(home)); return PERSONAS.map((p) => p.key).filter((k) => files.has(`${k}.db`)) }
  catch { return [] }
}
/** Every studio key here but the demo's: the personas, then the ones started here. */
const otherKeys = async (): Promise<string[]> => [...(await personaKeys()), ...(await madeStudioKeys())]
const holds = (key: string) => isStudioKey(key) || isPersonaKey(key)

/** A studio's own client — the demo's for DEMO_KEY. */
function clientOf(key: string): Client | null {
  if (key === DEMO_KEY) return demoDatabase.client
  const home = studiosHome()
  return home && holds(key) ? studioClient(studioUrlOf(home, key)) : null
}
const dbOf = (c: Client) => drizzle(c, { schema })

/** Brings a studio's database up to this build's schema (additive migrations, once per process) — a studio started on an older build opens
    with every column the code reads. The demo's is migrated by `npm run dev` / the deploy. (the studio switch 2026-11-24) lib/db's one rule. */
export async function migrateStudio(c: Client, key: string): Promise<void> {
  const home = studiosHome()
  if (home && clientOf(key) === c) { await studioReady(studioUrlOf(home, key)); return }
  await migrate(drizzle(c), { migrationsFolder: path.join(process.cwd(), 'drizzle') })   // a client of its own (a studio being made)
}

/** The demo and its personas — one set of records, the base's studios — as against a studio started here. */
export const isBaseStudio = (key: string): boolean => key === DEMO_KEY || isPersonaKey(key)

/** Open a studio: the demo's (DEMO_KEY), a persona or one started here. Answers false for a key this prototype doesn't hold. The rest of this
    request reads it. (the studio switch 2026-11-24) The demo or a persona is this browser's alone — its cookie carries it, and another browser
    stays in the studio it has open (Vicky in the demo, Urban Home in theirs); coming from a studio started here, the server's own pick goes
    back to the demo too, as S31's "back to the demo" did. A studio started here is the server's own pick, as S31 built it — every browser with
    no studio of its own follows — and this browser drops its own. A persona is never the server's pick: a browser with no studio of its own
    opens the demo (OpenMaison's standard). Outside a request (a script) it is the server's. */
export async function openStudio(key: string): Promise<boolean> {
  const before = openStudioKey()
  let url: string | null = null
  if (key !== DEMO_KEY) {
    const home = studiosHome()
    if (!home || !holds(key) || !(await otherKeys()).includes(key)) return false
    const c = clientOf(key)!
    await migrateStudio(c, key)
    url = studioUrlOf(home, key)
  }
  setOpenStudioUrl(url)
  if (isBaseStudio(key)) {
    if (!isBaseStudio(before)) setServerStudioUrl(null)
    await keepInCookie(key)
    return true
  }
  setServerStudioUrl(url)
  await keepInCookie(null)
  return true
}
/** The browser's cookie names the studio it has open — the demo's or a persona's — or goes, so the browser follows the server's pick; an
    action or a route sets it; a script has none. */
async function keepInCookie(key: string | null): Promise<void> {
  try {
    const jar = await cookies()
    if (key) jar.set(OPEN_STUDIO_COOKIE, key, { httpOnly: true, sameSite: 'lax', path: '/', secure: COOKIE_SECURE, maxAge: SEEN_DAYS * 86_400 })
    else jar.delete({ name: OPEN_STUDIO_COOKIE, path: '/' })
  } catch { /* outside a request — the server's pick is all there is */ }
}

/** A studio as the menu and the sign-in page name it: its name, its first Owner, when it was made. */
export type StudioSummary = { key: string; name: string; owner: string | null; origin: StudioOrigin | null }
async function summaryOf(key: string): Promise<StudioSummary | null> {
  const c = clientOf(key)
  if (!c) return null
  try {
    const d = dbOf(c)
    const rows = await d.select({ key: settings.key, value: settings.value }).from(settings).where(sql`${settings.key} in ('studio', ${ORIGIN_KEY})`)
    const read = (k: string) => { const r = rows.find((x) => x.key === k); if (!r) return null; try { return JSON.parse(r.value) as unknown } catch { return null } }
    const origin = parseOrigin(read(ORIGIN_KEY))
    const [o] = origin ? await d.select({ name: members.name }).from(members).where(eq(members.id, origin.ownerId)).limit(1)
      : await d.select({ name: members.name }).from(members).where(and(eq(members.role, 'Owner'), eq(members.isActive, true))).limit(1)
    return { key, name: shortStudioName(parseStudio(read('studio')).name), owner: o?.name ?? null, origin }
  } catch { return null }   // a file that can't be read is not offered
}

/** Every studio on this prototype — the demo first, (the studio switch 2026-11-24) then its personas (Urban Home Design), then the ones
    started here (in the order they were made) — or [] while the demo is the only one. */
export async function prototypeStudios(): Promise<StudioSummary[]> {
  const personas = await personaKeys()
  const keys = await madeStudioKeys()
  if (!keys.length && !personas.length) return []
  const [demo, ...rest] = await Promise.all([DEMO_KEY, ...personas, ...keys].map(summaryOf))
  const ok = (s: StudioSummary | null): s is StudioSummary => !!s
  return [...(demo ? [demo] : []), ...rest.slice(0, personas.length).filter(ok), ...rest.slice(personas.length).filter(ok).sort((a, b) => (a.origin?.madeAt ?? 0) - (b.origin?.madeAt ?? 0))]
}

/** Someone found in another of this prototype's studios by their mobile or email — what sign-in needs to refuse or to go on with the code. */
export type FoundElsewhere = { key: string; member: { id: string; isActive: boolean; welcomedAt: Date | null }; invitation: { status: string; expiresAt: Date } | null }
/** Whether a mobile number or an email belongs to a member of another studio on this prototype (the open one is asked by the caller) — the
    demo's included while a studio started here is open. Signing in there opens that studio. */
export async function findElsewhere(c: Contact): Promise<FoundElsewhere | null> {
  const open = openStudioKey()
  for (const key of [DEMO_KEY, ...(await otherKeys())]) {
    if (key === open) continue
    const client = clientOf(key)
    if (!client) continue
    try {
      if (key !== DEMO_KEY) await migrateStudio(client, key)
      const d = dbOf(client)
      const cols = { id: members.id, isActive: members.isActive, welcomedAt: members.welcomedAt }
      const [m] = c.kind === 'phone'
        ? await d.select(cols).from(members).where(eq(members.phone, c.value)).limit(1)
        : await d.select(cols).from(members).where(sql`lower(${members.email}) = ${c.value}`).limit(1)
      if (!m) continue
      const [inv] = await d.select({ status: studioInvitations.status, expiresAt: studioInvitations.expiresAt }).from(studioInvitations)
        .where(eq(studioInvitations.memberId, m.id)).orderBy(desc(studioInvitations.createdAt)).limit(1)
      return { key, member: m, invitation: inv ?? null }
    } catch { /* a studio that can't be read is skipped */ }
  }
  return null
}

/* ── (UAT round 2026-11-02, rows 648 + 344 — Urban Home: "users already linked to another studio … allowing one email to belong to more than
      one studio") One person, several studios ─────────────────────────────────────────────────────────────────────────────────────────────
   A person is who their mobile number or email says: each studio keeps its own member for them (Members never asks another studio), and
   sign-in finds every studio they belong to — the open one first — and asks which to open when there is more than one (app/sign-in). This
   prototype's studios are database files side by side; PRODUCTION keeps one account per person with a membership per studio — the developers'
   tenancy (lib/services/registry.ts `studios`) answers `studiosOfContact` from it, and nothing about another studio leaves but its name. */

/** Where a person belongs: the studio, their member there, their role, and whether they may come in (active; an invitation still open). */
export type StudioPlace = { key: string; name: string; memberId: string; role: string; isActive: boolean; joining: boolean; expired: boolean; open: boolean }
/** Every studio on this prototype where `c` belongs to a member — the open studio first, then the demo's and the ones started here. */
export async function studiosOfContact(c: Contact, now = Date.now()): Promise<StudioPlace[]> {
  const open = openStudioKey()
  const keys = [open, ...[DEMO_KEY, ...(await otherKeys())].filter((k) => k !== open)]
  const out: StudioPlace[] = []
  for (const key of keys) {
    const client = clientOf(key)
    if (!client) continue
    try {
      if (key !== DEMO_KEY) await migrateStudio(client, key)
      const d = dbOf(client)
      const cols = { id: members.id, role: members.role, isActive: members.isActive, welcomedAt: members.welcomedAt }
      const [m] = c.kind === 'phone'
        ? await d.select(cols).from(members).where(eq(members.phone, c.value)).limit(1)
        : await d.select(cols).from(members).where(sql`lower(${members.email}) = ${c.value}`).limit(1)
      if (!m) continue
      const [inv] = await d.select({ status: studioInvitations.status, expiresAt: studioInvitations.expiresAt }).from(studioInvitations)
        .where(eq(studioInvitations.memberId, m.id)).orderBy(desc(studioInvitations.createdAt)).limit(1)
      const joining = inv?.status === 'pending' && !m.welcomedAt
      const name = (await summaryOf(key))?.name ?? 'A studio'
      out.push({ key, name, memberId: m.id, role: m.role, isActive: m.isActive, joining, expired: joining && inv!.expiresAt.getTime() <= now, open: key === open })
    } catch { /* a studio that can't be read is skipped */ }
  }
  return out
}
/** The studios a person may open — any of their sign-in keys (a mobile, an email), each studio once, the open one first. */
export async function placesOfPerson(contacts: Contact[], now = Date.now()): Promise<StudioPlace[]> {
  const seen = new Map<string, StudioPlace>()
  for (const c of contacts) for (const p of await studiosOfContact(c, now)) if (p.isActive && !p.expired && !seen.has(p.key)) seen.set(p.key, p)
  return [...seen.values()].sort((a, b) => Number(b.open) - Number(a.open))
}
/** The other studios a mobile number or an email belongs to, by name only — Add member says so before it adds them (never anything else of the
    other studio). */
export async function otherStudiosOf(contacts: Contact[]): Promise<string[]> {
  const names = new Set<string>()
  /* (the studio switch 2026-11-24) the demo and Urban Home Design are one team's copies — never "another studio" to each other */
  const base = isBaseStudio(openStudioKey())
  for (const c of contacts) for (const p of await studiosOfContact(c)) if (!p.open && p.isActive && !(base && isBaseStudio(p.key))) names.add(p.name)
  return [...names]
}

/** Reset prototype to base: the demo opens for the rest of this request and the studios started here go (their files). (the studio switch
    2026-11-24) The personas stay where they are — the restore writes the base into them in place (lib/studios/personas.ts), so a browser that
    has one open keeps it. */
export async function clearPrototypeStudios(): Promise<number> {
  setOpenStudioUrl(null)
  setServerStudioUrl(null)
  const home = studiosHome()
  if (!home) return 0
  const keys = await madeStudioKeys()
  for (const k of keys) { forgetStudioClient(studioUrlOf(home, k)); await dropStudioFile(home, k) }
  return keys.length
}

/** A studio file that failed half-way through being made goes, with its journal. */
export async function dropStudioFile(home: string, key: string): Promise<void> {
  for (const f of [fileOf(home, key), `${fileOf(home, key)}-wal`, `${fileOf(home, key)}-shm`, `${fileOf(home, key)}-journal`]) await rm(f, { force: true })
}
