import { existsSync } from 'node:fs'
import path from 'node:path'
import { createClient, type Client, type InArgs, type InStatement, type ResultSet, type Transaction, type TransactionMode } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate as migrateFolder } from 'drizzle-orm/libsql/migrator'
/* (the studio switch 2026-11-24 — lane PU) the request's own store, read synchronously where a query picks its database: what `cookies()` reads
   (next/headers), without its promise — a query can't wait on one. Next's `.external` modules are shared by every bundle of the server. */
import { workUnitAsyncStorage } from 'next/dist/server/app-render/work-unit-async-storage.external'
import { OPEN_STUDIO_COOKIE } from '@/lib/auth/paths'
import { scopeSlotsBy } from '@/lib/studios/scope'
import { DEMO_PORTAL_SLUG, PERSONAS } from '@/lib/studios/personas'
import { BUSY_WAIT_MS, forgetReads, guardLocalFile } from './local-file'
import * as schema from './schema'

/*
 * The demo file is the default ONLY outside production (REG-285). It used to be the default everywhere, so a
 * deploy with a missing or misspelled DATABASE_URL did not fail — it booted happily against `file:./local.db`,
 * which in a container is an empty database and on a machine with the repo checked out is the DEMO data. Both
 * look like a working app serving the wrong records, which is the worst way for this to go wrong. In
 * production the variable is required and its absence stops the process with a message that names the fix.
 */
/* `next build` compiles route modules with NODE_ENV=production but no runtime config, so the check must not
   fire during the build — only when the server actually serves. */
const isBuild = process.env.NEXT_PHASE === 'phase-production-build'
const mustHaveConfig = process.env.NODE_ENV === 'production' && !isBuild
if (mustHaveConfig && !process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Point it at your libSQL/Turso database (and set DATABASE_AUTH_TOKEN for a remote one).')
}
const url = process.env.DATABASE_URL ?? 'file:./local.db'
const authToken = process.env.DATABASE_AUTH_TOKEN || undefined
/* A remote libSQL URL without a token authenticates as nobody and fails at the first query with an opaque
   error; say so at boot instead. A local `file:` URL needs no token. */
if (mustHaveConfig && !authToken && /^libsql:|^wss?:|^https?:/.test(url)) {
  throw new Error(`DATABASE_AUTH_TOKEN is not set, but DATABASE_URL (${url.split('?')[0]}) is a remote database.`)
}

/**
 * Next dev reloads modules on every edit; without this the process leaks a new
 * libSQL connection per reload until it runs out of file handles.
 */
/* (pending modules S08b) a new key: a dev server reloading this file keeps no client made before the busy wait and the guard below */
const globalForDb = globalThis as unknown as {
  __openmaisonDbClientGuarded?: Client
  /** (pending modules S31) which studio this server has open, and the clients of the studios started on it — (the studio switch 2026-11-24)
      `open` is now the studio of work done outside a request (a script); a request's is its browser's */
  __openmaisonOpenStudio?: { open: string | null; clients: Map<string, Client> }
  /** (the studio switch 2026-11-24) the studio files known to be there, the ones migrated by this process, and a request's own pick */
  __openmaisonStudioFiles?: { seen: Set<string>; migrated: Set<string>; ready: Map<string, Promise<void>>; picked: WeakMap<object, string | null> }
}

/* (pending modules S08b) A local file waits up to BUSY_WAIT_MS for another process's lock and never keeps a lock after a failed statement
   (lib/db/local-file.ts); `timeout` is ignored by a remote client. */
const demoClient = globalForDb.__openmaisonDbClientGuarded ?? guardLocalFile(createClient({ url, authToken, timeout: BUSY_WAIT_MS }), url)

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__openmaisonDbClientGuarded = demoClient
}

/*
 * (pending modules S31 — his "build all of them" 2026-10-11; card onboarding:studio-sign-up) A STUDIO IS A DATABASE OF ITS OWN, ON THIS PROTOTYPE.
 * 2.0 keeps one studio per database (no table carries a studio id — REG-667's model: each tester runs their own). A studio that signs up on
 * this prototype is made in a database of its own, beside the demo's (`<DATABASE_URL's file>.studios/<key>.db`, lib/studios/registry.ts),
 * and every read and write below goes to the open studio's database; the demo's file is never touched by another studio.
 * (the studio switch 2026-11-24 — lane PU, Vicky: "two people — Vicky in the demo, Urban Home in theirs — must be able to look at once") THE OPEN
 * STUDIO CAN BE THE BROWSER'S. It was the server process's — every tab followed one switch. Between the demo and its personas (Urban Home
 * Design — one set of records, two studios' settings) a browser now names its studio in its own cookie (`OPEN_STUDIO_COOKIE`: the studio
 * menu's switch, a persona's own sign-in), and each query reads the request's cookie and goes to that studio's file. A browser with no
 * cookie of its own — and every studio started here (sign-up, as S31 built it) — follows the server's own pick (`setServerStudioUrl`: the
 * demo's after a restart or a Reset). Work outside a request (a script, the repair, a job with no browser) uses the server's pick too. Rules
 * a studio puts in place once a request (the menu, the roles table, the journey) keep one value per studio (lib/studios/scope.ts), keyed
 * here. PRODUCTION: each studio is its own tenant; the developers replace this switch with their tenancy (the session names the studio) —
 * nothing else reads it.
 * Kept on globalThis in every mode, so one process has one answer even if a bundle carries this module twice.
 */
const studios = (globalForDb.__openmaisonOpenStudio ??= { open: null, clients: new Map<string, Client>() })
const files = (globalForDb.__openmaisonStudioFiles ??= { seen: new Set<string>(), migrated: new Set<string>(), ready: new Map<string, Promise<void>>(), picked: new WeakMap<object, string | null>() })

/** (the studio switch 2026-11-24) Where this prototype keeps its other studios — beside the demo's database file; null for a remote database. */
const STUDIOS_HOME: string | null = url.startsWith('file:') ? `${path.resolve(url.slice('file:'.length).split('?')[0]!)}.studios` : null
export const studiosHomeOf = (): string | null => STUDIOS_HOME
/** A studio's database address in that folder. */
export const studioFileUrl = (home: string, key: string): string => `file:${path.join(home, `${key}.db`)}`
const KEY_RE = /^[a-z0-9-]{1,49}$/
const DEMO = 'demo'   // lib/studios/model.ts `DEMO_KEY` — the demo studio's key, never a file's

/** The studio a browser's cookie names: null for the demo's, its file for a studio this prototype holds, undefined for no cookie — or a key
    this prototype doesn't hold (any more), or a remote database — so the browser follows the server's own pick. */
function urlOfKey(key: string | undefined): string | null | undefined {
  if (!key) return undefined
  if (key === DEMO) return null
  if (!STUDIOS_HOME || !KEY_RE.test(key)) return undefined
  const u = studioFileUrl(STUDIOS_HOME, key)
  if (files.seen.has(u)) return u
  if (!existsSync(u.slice('file:'.length))) return undefined
  files.seen.add(u)
  return u
}

/** (the studio switch 2026-11-24) A persona's own client-portal address opens that persona, whatever the browser holds — the link Urban Home
    Design sends a client names it (`/my/urban-home-design`), and a client's phone has never picked a studio. Anything else: undefined. */
function addressedStudio(pathname: string | undefined): string | null | undefined {
  const m = pathname ? /^\/my\/([^/?#]+)/.exec(pathname) : null
  if (!m) return undefined
  let slug = m[1]!
  try { slug = decodeURIComponent(slug) } catch { /* as typed */ }
  /* (the consistency round 2026-11-25 — REG-6391, A2-12) the demo's own portal address opens the demo, as Urban Home Design's opens theirs — a UH
     browser's `/my/demo-studio` read UH's retired copy of it and redirected to UH's portal */
  if (slug.toLowerCase() === DEMO_PORTAL_SLUG) return null
  const p = PERSONAS.find((x) => x.portalSlug === slug.toLowerCase())
  return p ? urlOfKey(p.key) : undefined
}

/** The request being served, when there is one (a page, an action, a route) — a script, a prerender or a job has none. */
type RequestStore = { type: string; url?: { pathname?: string }; cookies?: { get(name: string): { value: string } | undefined } }
function requestStore(): RequestStore | null {
  try {
    const s = workUnitAsyncStorage.getStore() as RequestStore | undefined
    return s && s.type === 'request' ? s : null
  } catch { return null }
}

/** The studio this request reads and writes: what it picked itself (signing in, a switch — before the cookie travels back), else the persona
    its address names (its client portal), else its browser's cookie, else the server's own pick (S31's: the studio last started, signed in to or switched to there — the demo's after a
    restart or a Reset); outside a request, the server's pick. null = the demo's. */
function openUrl(): string | null {
  const s = requestStore()
  if (!s) return studios.open
  if (files.picked.has(s)) return files.picked.get(s) ?? null
  const addressed = addressedStudio(s.url?.pathname)
  if (addressed !== undefined) return addressed
  const own = urlOfKey(s.cookies?.get(OPEN_STUDIO_COOKIE)?.value)
  return own === undefined ? studios.open : own
}
/* the rules a studio puts in place once a request keep one value per studio (lib/studios/scope.ts) */
scopeSlotsBy(() => openUrl() ?? DEMO)

/** A studio's own database client (a file beside the demo's) — made once per process. */
export function studioClient(studioUrl: string): Client {
  let c = studios.clients.get(studioUrl)
  if (!c) { c = guardLocalFile(createClient({ url: studioUrl, timeout: BUSY_WAIT_MS }), studioUrl); studios.clients.set(studioUrl, c) }
  return c
}
/** (the studio switch 2026-11-24) A studio's database brought up to this build's schema — additive migrations, once per process. A browser
    may come back to a studio after a restart, before anything opened it on this process: its first query waits for this. */
export function studioReady(studioUrl: string): Promise<void> {
  if (files.migrated.has(studioUrl)) return Promise.resolve()
  let p = files.ready.get(studioUrl)
  if (!p) {
    p = migrateFolder(drizzle(studioClient(studioUrl)), { migrationsFolder: path.join(process.cwd(), 'drizzle') }).then(() => { files.migrated.add(studioUrl) })
    files.ready.set(studioUrl, p)
    p.catch(() => files.ready.delete(studioUrl))
  }
  return p
}
/** A studio's database is gone (Reset prototype to base): its client closes and is forgotten. */
export function forgetStudioClient(studioUrl: string): void {
  const c = studios.clients.get(studioUrl)
  studios.clients.delete(studioUrl)
  files.seen.delete(studioUrl); files.migrated.delete(studioUrl); files.ready.delete(studioUrl)
  forgetReads()   // (the speed pass 2026-11-28) a studio file dropped (Reset prototype to base): this request's held answers go with it
  try { c?.close() } catch { /* already closed */ }
}

/** The open studio's client — the demo's, or a studio's once its database is up to this build's schema. */
function current(): Client | Promise<Client> {
  const u = openUrl()
  if (!u) return demoClient
  const c = studioClient(u)
  return files.migrated.has(u) ? c : studioReady(u).then(() => c)
}
const now = (): Client => { const u = openUrl(); return u ? studioClient(u) : demoClient }
function via<T>(run: (c: Client) => Promise<T>): Promise<T> {
  const c = current()
  return c instanceof Promise ? c.then(run) : run(c)
}

/** The client the app's queries run on: whichever studio is open (the demo's unless this browser opened another). */
class OpenStudioClient implements Client {
  get closed(): boolean { return now().closed }
  get protocol(): string { return now().protocol }
  execute(stmt: InStatement): Promise<ResultSet>
  execute(sql: string, args?: InArgs): Promise<ResultSet>
  execute(stmtOrSql: InStatement | string, args?: InArgs): Promise<ResultSet> {
    return via((c) => (typeof stmtOrSql === 'string' ? c.execute(stmtOrSql, args) : c.execute(stmtOrSql)))
  }
  batch(stmts: Array<InStatement | [string, InArgs?]>, mode?: TransactionMode): Promise<ResultSet[]> { return via((c) => c.batch(stmts, mode)) }
  transaction(mode?: TransactionMode): Promise<Transaction> { return via((c) => c.transaction(mode)) }
  migrate(stmts: InStatement[]): Promise<ResultSet[]> { return via((c) => c.migrate(stmts)) }
  executeMultiple(sql: string): Promise<void> { return via((c) => c.executeMultiple(sql)) }
  sync() { return via((c) => c.sync()) }
  close(): void { now().close() }
  reconnect(): void { now().reconnect() }
}

const client: Client = new OpenStudioClient()

export const db = drizzle(client, { schema, logger: process.env.DB_LOGGING === 'true' })

/** (pending modules S31) The demo's own database — DATABASE_URL — whichever studio is open. */
export const demoDatabase = { url, client: demoClient }
/** (pending modules S31) The open studio's database address — null while the demo's is open. (the studio switch 2026-11-24) This request's. */
export const openStudioUrl = (): string | null => openUrl()
/** (pending modules S31) Open a studio's database (null = the demo's). lib/studios/registry.ts `openStudio` is the one caller (it also sets the
    browser's cookie). (the studio switch 2026-11-24) Inside a request it is this request's pick — the rest of it reads that studio, and its
    browser's cookie carries the pick to the next; outside one (a script), the server's. */
export function setOpenStudioUrl(next: string | null): void {
  const s = requestStore()
  if (next) files.seen.add(next)
  if (s) { files.picked.set(s, next); return }
  studios.open = next
}
/** (the studio switch 2026-11-24) The server's own pick — the studio a browser with no studio of its own reads: S31's one open studio, moved
    when a studio is started, signed in to or switched to from a studio started here (lib/studios/registry.ts `openStudio`). */
export function setServerStudioUrl(next: string | null): void {
  if (next) files.seen.add(next)
  studios.open = next
}

export { client, schema }
export type Db = typeof db
