import 'server-only'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members, settings, studioSessions } from '@/lib/db/schema'
import { browserSession } from '@/lib/db/session'
import { BRAND_KEY } from '@/lib/templates/brand'
import { parseStudio, shortStudioName } from '@/lib/settings/types'
import { displayDate } from '@/lib/format'
import { DEMO_CHROME, DEMO_KEY, ORIGIN_KEY, parseOrigin, type StudioChrome } from './model'
import { openStudioKey, placesOfPerson, prototypeStudios } from './registry'
import { readStudioSession } from '@/lib/auth/session'
import { contactsOf } from '@/lib/auth/model'
import { DEMO_LINE, isPersonaKey, personaOf } from './personas'   // (the studio switch 2026-11-24) Urban Home Design

/**
 * (pending modules S31) The studio block's words for the studio this prototype has open (the app shell reads it once a page): the demo keeps
 * the mock's block (REG-667 — "Demo Studio", "Dane Bruce Lee", its avatar), named from its record; a studio started here shows its own name,
 * its Owner and its logo (its initial until it has one). The Studios group lists every studio on this prototype once one was started.
 * (the studio switch 2026-11-24) …and always Urban Home Design, the demo's second studio, which wears its own name and its initial.
 */
export async function fetchStudioChrome(): Promise<StudioChrome> {
  const [rows, list, ownSession] = await Promise.all([
    db.select({ key: settings.key, value: settings.value }).from(settings).where(sql`${settings.key} in ('studio', ${ORIGIN_KEY}, ${BRAND_KEY})`),
    prototypeStudios().catch(() => []),
    signedInHere().catch(() => false),
  ])
  const read = (k: string): unknown => { const r = rows.find((x) => x.key === k); if (!r) return null; try { return JSON.parse(r.value) } catch { return null } }
  const name = shortStudioName(parseStudio(read('studio')).name)
  const origin = parseOrigin(read(ORIGIN_KEY))
  const open = openStudioKey()
  /* (UAT round 2026-11-02, row 648) the studios the signed-in person belongs to by their mobile or email — the menu's Your studios — read only
     while there is more than one studio here */
  const roles = list.length ? await yourRoles() : new Map<string, string>()
  /* (the studio switch 2026-11-24 — lane PU) the demo is "OpenMaison's standard", a persona says what it is ("Their settings"); a persona is the
     demo's own device, so it is never one of the person's Your studios (the menu's Studio group switches it) */
  const studios = list.map((s) => ({
    key: s.key, name: s.name, open: s.key === open,
    line: s.key === DEMO_KEY ? DEMO_LINE : personaOf(s.key)?.line ?? [s.origin ? `Started ${displayDate(new Date(s.origin.madeAt))}` : 'Started here', s.owner].filter(Boolean).join(' · '),
    role: isPersonaKey(s.key) ? null : roles.get(s.key) ?? null,
  }))
  const logo = (read(BRAND_KEY) as { kit?: { logo?: unknown } } | null)?.kit?.logo
  const mark = typeof logo === 'string' && logo ? logo : null
  /* (the studio switch 2026-11-24) a persona keeps the demo's block — its Owner signed in — with its own name and its own mark: its logo, else
     its initial, as a studio with no logo wears it. (Vicky's pending calls 2026-11-25, R10-18 — REG-6601, "the arch everywhere") …and so does the
     demo: its brand kit's logo (the arch, /demo-studio/logo.svg — the mark its quote papers, its portal and its signing pages wear), never the
     mocked cube the block drew alone; a demo whose kit has no logo wears its initial. One studio, one mark. */
  if (!origin) return { ...DEMO_CHROME, name, studios, ownSession, mark }
  const [owner] = await db.select({ name: members.name }).from(members).where(eq(members.id, origin.ownerId)).limit(1)
  return { name, owner: owner?.name ?? name, baseId: origin.ownerId, mark, solo: origin.kind === 'solo', studios, ownSession }
}

/** (the consistency round 2026-11-25 — REG-6390, A2-13) Whether this browser signed in by itself — a code or a join — rather than riding the
    demo's standing session (View as's) or a studio switch (which carries View as's pick across): such a browser is its member, never "viewing as". */
async function signedInHere(): Promise<boolean> {
  const s = await browserSession()
  if (s.kind !== 'live') return false
  const [r] = await db.select({ via: studioSessions.via }).from(studioSessions).where(eq(studioSessions.id, s.sessionId)).limit(1)
  return !!r && r.via !== 'switch'
}

/** (UAT round 2026-11-02, row 648) The signed-in person's role in each studio they belong to, by key. */
async function yourRoles(): Promise<Map<string, string>> {
  const s = await readStudioSession()
  if (!s.in) return new Map()
  const [me] = await db.select({ phone: members.phone, email: members.email }).from(members).where(eq(members.id, s.memberId)).limit(1)
  return new Map((await placesOfPerson(me ? contactsOf(me) : [])).map((p) => [p.key, p.role]))
}
