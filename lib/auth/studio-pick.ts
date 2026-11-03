import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import type { Contact } from './model'
import { COOKIE_SECURE } from './paths'

/*
 * (UAT round 2026-11-02, rows 648 + 344 — one person, several studios) Sign-in's "Choose a studio" step, on the server.
 *
 * The code is checked once (a real provider's code is single-use): when the mobile or the email belongs to members of more than one studio, the
 * sign-in holds the checked contact for ten minutes against a random token in this browser's cookie (`om_pick`), and the studio picked next
 * redeems it — no second code, nothing named before the code was checked. The pick is then remembered on this browser (`om_studio_choice`: a
 * hash of the contact, never the contact itself, and the studio's key), so the next sign-in by the same person opens that studio straight away;
 * Switch studio in the studio menu moves it.
 *
 * PRODUCTION: one account per person with a membership per studio (the developers' tenancy, lib/services/registry.ts `studios`) — the account's
 * own session carries the person between studios and this in-memory hold goes. Until then it lives in this server's memory, like the tries'
 * count (lib/auth/limit.ts).
 */

export const PICK_COOKIE = 'om_pick'
export const CHOICE_COOKIE = 'om_studio_choice'
const PICK_MS = 10 * 60_000
const CHOICE_DAYS = 400
const base = { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: COOKIE_SECURE }

type Held = { contact: Contact; remember: boolean; until: number }
const held = ((globalThis as unknown as { __openmaisonStudioPicks?: Map<string, Held> }).__openmaisonStudioPicks ??= new Map<string, Held>())

/** A contact as the remembered choice keys it — never the number or the address itself. */
export const contactKey = (c: Contact) => createHash('sha256').update(`${c.kind}:${c.value}`).digest('hex').slice(0, 16)

/** The code was right and the person is in several studios: hold the checked contact for the next step (an action only — it sets a cookie). */
export async function holdPick(contact: Contact, remember: boolean, now = Date.now()): Promise<void> {
  for (const [k, v] of held) if (v.until <= now) held.delete(k)
  const token = randomBytes(18).toString('base64url')
  held.set(token, { contact, remember, until: now + PICK_MS })
  ;(await cookies()).set(PICK_COOKIE, token, { ...base, maxAge: PICK_MS / 1000 })
}
/** The contact this browser checked a code for, while its ten minutes last — else null. */
export async function readPick(now = Date.now()): Promise<Held | null> {
  const token = (await cookies()).get(PICK_COOKIE)?.value
  const h = token ? held.get(token) : undefined
  return h && h.until > now ? h : null
}
/** The pick is made (or abandoned): the hold goes. */
export async function dropPick(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(PICK_COOKIE)?.value
  if (token) held.delete(token)
  jar.delete({ name: PICK_COOKIE, path: '/' })
}

/** The studio this browser last opened for this person, if any (its key). */
export async function rememberedStudio(c: Contact): Promise<string | null> {
  const v = (await cookies()).get(CHOICE_COOKIE)?.value ?? ''
  const [who, key] = v.split('.')
  return who && key && who === contactKey(c) ? key : null
}
/** Remember the studio a person opened on this browser — their next sign-in opens it straight away. */
export async function rememberStudio(c: Contact, key: string): Promise<void> {
  ;(await cookies()).set(CHOICE_COOKIE, `${contactKey(c)}.${key}`, { ...base, maxAge: CHOICE_DAYS * 86_400 })
}
