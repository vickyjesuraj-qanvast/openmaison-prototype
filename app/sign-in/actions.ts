'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members } from '@/lib/db/schema'
import { CODE_LENGTH, SIGN_IN, codeWentTo, contactsOf, isContact, readContact, type Contact } from '@/lib/auth/model'
import { SESSION_COOKIE, parseSessionCookie, safeStudioNext } from '@/lib/auth/paths'
import { takeTry } from '@/lib/auth/limit'
import { visitorTry } from '@/lib/auth/visitor'   // (pending modules S34)
import { signInProvider, type ProvisionedMember } from '@/lib/auth/provider'
import { endStudioSession, leaveThisStudio, readStudioSession, startStudioSession } from '@/lib/auth/session'
import { dropPick, holdPick, readPick, rememberStudio, rememberedStudio } from '@/lib/auth/studio-pick'   // (UAT round 2026-11-02, row 648)
import { claimTrialWork } from '@/lib/trial/claim'   // (pending modules S41b-3)
import type { WorkCount } from '@/lib/trial/policy'
import { acceptInvitationOf, homeOf } from '@/lib/company/invitations-server'
import { openStudio, openStudioKey, placesOfPerson, studiosOfContact, type StudioPlace } from '@/lib/studios/registry'
import { createStudio } from '@/lib/studios/create'
import { readSignUp } from '@/lib/studios/model'
import { nextTint } from '@/lib/company/member-rules'
import { lookUnder } from '@/lib/company/member-photo'
import { titleCaseName } from '@/lib/format'

/*
 * (pending modules S30 — his "build all of them" 2026-10-11; card onboarding:studio-sign-in; 1.0's api/auth/login · verify · logout) Signing in
 * to the studio, on the server. Step one asks for a code for a mobile number or an email; step two checks it and starts the session. 1.0's
 * refusals, in 2.0's words: a number nobody in the studio has ("No account found…"), a deactivated member, an invitation that ran out (an open
 * one joins the team on this sign-in — 1.0's verify route accepted every pending invitation for that number); and five tries a minute.
 * Nothing names the studio or anyone in it before the code is checked — anyone can type a number. The code itself is the provider's
 * (lib/auth/provider.ts): the prototype's sends nothing and takes any six digits, and the page says so.
 * (UAT round 2026-11-02, rows 648 + 344 — one person, several studios) A mobile or an email that belongs to members of more than one studio
 * signs in to the one this browser opened for them last, else asks which after the code — "Choose a studio", the studios' names and the
 * person's role in each (lib/studios/registry.ts `studiosOfContact`, lib/auth/studio-pick.ts); Switch studio in the studio menu moves them later.
 */

type Refusal = { error: string; /** "No account found" — the page adds who to ask */ noAccount?: true }

/** (UAT round 2026-11-02, row 648) Every studio this person may open — one, or several (the next step asks which) — or the provider's new
    member (the Qanvast line), or why they can't come in. */
type Who = { places: StudioPlace[] } | { provisioned: ProvisionedMember } | Refusal

/** Who this mobile number or email signs in as — or why it can't. (pending modules S31) Signing in finds your studio: the open one, the demo's
    or one started here. (UAT round 2026-11-02, rows 648 + 344) …and every one of them: a person in several studios picks after the code. The
    refusals are the open studio's first (a deactivated member, an invitation that ran out), when no studio lets them in. */
async function whoSignsIn(c: Contact, now = Date.now()): Promise<Who> {
  const all = await studiosOfContact(c, now)
  if (!all.length) {
    /* the Qanvast line (the developers' provider): someone the provider knows becomes a member on their first sign-in */
    const p = await signInProvider().provision?.(c) ?? null
    if (p) return { provisioned: p }
    return { error: c.kind === 'phone' ? SIGN_IN.noAccountPhone : SIGN_IN.noAccountEmail, noAccount: true }
  }
  const places = all.filter((p) => p.isActive && !p.expired)
  if (!places.length) return { error: !all[0]!.isActive ? SIGN_IN.deactivated : SIGN_IN.inviteExpired }
  return { places }
}
/** (row 648) A studio to choose, as the step shows it — its name and the person's role there; nothing else of it. */
export type StudioChoice = { key: string; name: string; role: string; joining: boolean }
const choiceOf = (p: StudioPlace): StudioChoice => ({ key: p.key, name: p.name, role: p.role, joining: p.joining })

/** Sign-in, step one: a code to the mobile or the email. Answers where it went (as the page says it) and whether this sign-in joins the team. */
export async function requestSignInCode(input: { contact: string }): Promise<Refusal | { to: string; joining: boolean }> {
  const c = readContact(input?.contact)
  if (!isContact(c)) return c
  if (!takeTry(`send:${c.kind}:${c.value}`) || !(await visitorTry('send'))) return { error: SIGN_IN.tooMany }   // (pending modules S34) and per visitor, with a real provider
  const who = await whoSignsIn(c)
  if ('error' in who) return who
  const sent = await signInProvider().sendCode(c)
  if ('error' in sent) return { error: SIGN_IN.couldntSend }
  return { to: codeWentTo(c), joining: 'places' in who && who.places.length === 1 && who.places[0]!.joining }
}

/** A provider's new member (the Qanvast line): added as Add member adds one — owed the first-visit welcome — with the provider's role.
    (pending modules S31) A provider's person whose company has no studio yet (`p.studio` — 1.0's auto-provision made it on the first sign-in)
    gets the studio made for them, as signing up makes one, and is its Owner: answers the studio to open with them. */
async function addProvisionedMember(p: ProvisionedMember): Promise<string | { studio: string; ownerId: string } | Refusal> {
  if (p.studio) {
    const r = readSignUp({ kind: 'studio', studioName: p.studio.name, ownerName: p.name, phone: p.phone ?? '', email: p.email ?? '' })
    if ('errors' in r) return { error: SIGN_IN.couldntSend }
    const made = await createStudio(r.studio, { via: 'qanvast' })
    return 'error' in made ? made : { studio: made.key, ownerId: made.ownerId }
  }
  const team = await db.select({ color: members.color }).from(members)
  const id = randomUUID()
  await db.insert(members).values({ id, name: titleCaseName(p.name).slice(0, 60) || 'New member', role: p.role, color: nextTint(team.map((m) => lookUnder(m.color))), standingYou: false, email: p.email, phone: p.phone, isActive: true, managerId: null, welcomeDue: true })
  return id
}

type Landed = { to: string; /** (S31) another studio opened — the page loads in full */ switched?: true; /** (pending modules S41b-3) what came over from the website's free trial */ claimed?: WorkCount }

/**
 * Sign-in, step two: the code. Checked by the provider; the number or email is looked up again (it may have changed since). An open
 * invitation is accepted on this first sign-in (whoever invited them hears it); the session starts — 24 hours, or 30 days with Keep me signed
 * in — and the member lands where they asked to go, else on their home (Accounting's is Finance).
 * (UAT round 2026-11-02, rows 648 + 344) A person in several studios lands in the one this browser opened for them last; else the answer is
 * the studios to choose from, and `chooseSignInStudio` takes the pick — the code is not asked again.
 */
export async function signInWithCode(input: { contact: string; code: string; remember: boolean; next?: string | null
  /** (the studio switch 2026-11-24 — lane PU) a studio's own sign-in address (`/sign-in?studio=urban-home`): the person goes straight to it when
      they belong there — remembered on this browser as a pick of theirs is — else as any sign-in */
  studio?: string | null }): Promise<Refusal | Landed | { /** (row 648) several studios: which one */ choose: StudioChoice[] }> {
  const c = readContact(input?.contact)
  if (!isContact(c)) return c
  const code = typeof input?.code === 'string' ? input.code.replace(/\D/g, '') : ''
  if (code.length !== CODE_LENGTH) return { error: SIGN_IN.codeShort }
  if (!takeTry(`check:${c.kind}:${c.value}`) || !(await visitorTry('check'))) return { error: SIGN_IN.tooMany }
  const who = await whoSignsIn(c)
  if ('error' in who) return who
  if (!(await signInProvider().checkCode(c, code))) return { error: SIGN_IN.codeWrong }
  const remember = input?.remember === true
  if ('provisioned' in who) {
    let switched = false
    let memberId: string
    const added = await addProvisionedMember(who.provisioned)
    if (typeof added === 'object' && 'error' in added) return added
    if (typeof added === 'object') {
      await leaveThisStudio()
      if (!(await openStudio(added.studio))) return { error: SIGN_IN.couldntSend }
      memberId = added.ownerId
      switched = true
    } else memberId = added
    return landIn(memberId, who.provisioned.studio ? 'Owner' : who.provisioned.role, false, c, { remember, next: input?.next, switched })
  }
  /* (UAT round 2026-11-02, rows 648 + 344) one studio: straight in. Several: the one this browser opened for them last, else they choose —
     the checked code is held for the pick (lib/auth/studio-pick.ts); nothing of the other studios is said but their names */
  const places = who.places
  const wanted = typeof input?.studio === 'string' ? places.find((p) => p.key === input.studio) ?? null : null
  if (wanted) { await rememberStudio(c, wanted.key); return enterStudio(wanted, c, { remember, next: input?.next }) }
  const kept = places.length > 1 ? await rememberedStudio(c) : null
  const place = places.length === 1 ? places[0]! : places.find((p) => p.key === kept) ?? null
  if (!place) { await holdPick(c, remember); return { choose: places.map(choiceOf).sort((a, b) => a.name.localeCompare(b.name)) } }   // by name — which studio the server has open means nothing to them
  return enterStudio(place, c, { remember, next: input?.next })
}

/** (UAT round 2026-11-02, row 648) The "Choose a studio" step: the studio picked opens for the contact whose code was checked a moment ago — no
    second code. Remembered on this browser; Switch studio in the studio menu changes it later. */
export async function chooseSignInStudio(input: { key: string; next?: string | null }): Promise<Refusal | Landed> {
  const held = await readPick()
  if (!held) return { error: CHOOSE.ranOut }
  const place = (await studiosOfContact(held.contact)).find((p) => p.key === input?.key && p.isActive && !p.expired)
  if (!place) return { error: CHOOSE.notThere }
  await dropPick()
  await rememberStudio(held.contact, place.key)
  return enterStudio(place, held.contact, { remember: held.remember, next: input?.next })
}
/** The step's refusals *(invented copy)*. */
const CHOOSE = {
  ranOut: 'Your code has timed out — send a new one',
  notThere: 'That studio no longer has you — pick another, or ask its Owner',
} as const

/** A studio picked (or the only one): (pending modules S31) another of this prototype's opens first — this browser leaves the one open — then the
    sign-in goes on there as it would have from the start: an open invitation is accepted, the session starts. */
async function enterStudio(place: StudioPlace, c: Contact, o: { remember: boolean; next?: string | null }): Promise<Refusal | Landed> {
  let at = place
  let switched = false
  if (!place.open) {
    const before = openStudioKey()
    await leaveThisStudio()
    if (!(await openStudio(place.key))) return { error: SIGN_IN.couldntSend }
    const again = (await studiosOfContact(c)).find((p) => p.key === place.key && p.isActive && !p.expired)   // read again, in the studio now open
    if (!again) { await openStudio(before); return { error: SIGN_IN.couldntSend } }
    at = again
    switched = true
  }
  return landIn(at.memberId, at.role, at.joining, c, { remember: o.remember, next: o.next, switched })
}
async function landIn(memberId: string, role: string, joining: boolean, c: Contact, o: { remember: boolean; next?: string | null; switched: boolean }): Promise<Landed> {
  if (joining) await acceptInvitationOf(memberId)
  await startStudioSession(memberId, { remember: o.remember, via: 'code', channel: c.kind })
  /* (pending modules S41b-3 — 1.0's claim-on-login: "logging into an existing account still claims — it is their work and their studio")
     what this browser made in the website's free trial comes into the studio signed in to (never the demo's own, on this prototype) */
  const claimed = await claimTrialWork({ into: openStudioKey(), memberId })
  if (!o.switched) revalidatePath('/', 'layout')   // (S31) another studio that opened loads in full — no refresh in place
  /* a studio that opened here is a new one for this browser: it goes to that studio's front door, never a page asked for in the other */
  return { to: o.switched ? await homeOf(role) : safeStudioNext(o.next) ?? await homeOf(role), ...(o.switched ? { switched: true as const } : {}), ...(claimed ? { claimed } : {}) }
}

/**
 * (UAT round 2026-11-02, rows 648 + 344) Switch studio — the studio menu's Your studios, for someone who belongs to more than one: the studio
 * picked opens for their member there, found by the same mobile or email (never another person's member). This browser leaves the open one,
 * its session starts there (kept as long as the one it leaves), and the pick is remembered for their next sign-in.
 */
export async function switchMyStudio(input: { key: string }): Promise<{ error: string } | { to: string; name: string }> {
  const s = await readStudioSession()
  if (!s.in) return { error: 'Sign in again to carry on' }
  const [me] = await db.select({ phone: members.phone, email: members.email }).from(members).where(eq(members.id, s.memberId)).limit(1)
  const keys = me ? contactsOf(me) : []
  const place = (await placesOfPerson(keys)).find((p) => p.key === input?.key)
  if (!place) return { error: SWITCH_NOT_YOURS }
  if (place.open) return { to: await homeOf(place.role), name: place.name }
  const remember = parseSessionCookie((await cookies()).get(SESSION_COOKIE)?.value)?.remember ?? true
  const before = openStudioKey()
  await leaveThisStudio()
  if (!(await openStudio(place.key))) { await openStudio(before); return { error: 'That studio is no longer on this prototype' } }
  const again = (await placesOfPerson(keys)).find((p) => p.key === place.key)
  if (!again) { await openStudio(before); return { error: SWITCH_NOT_YOURS } }
  if (again.joining) await acceptInvitationOf(again.memberId)
  await startStudioSession(again.memberId, { remember, via: 'switch', channel: keys[0]?.kind ?? 'email' })
  for (const k of keys) await rememberStudio(k, again.key)
  /* no revalidatePath: the page loads in full next (a new document — nothing cached of the studio before), as the Studios group's switch */
  return { to: await homeOf(again.role), name: again.name }
}
const SWITCH_NOT_YOURS = 'You’re not a member of that studio'   // (invented copy)

/** Sign out — the studio block's menu, the phone's You sheet. The session ends on the server, not only in the browser (1.0's logout). */
export async function signOut(): Promise<{ to: string }> {
  await endStudioSession()
  revalidatePath('/', 'layout')
  return { to: '/sign-in?reason=out' }
}
