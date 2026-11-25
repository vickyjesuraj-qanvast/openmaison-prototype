import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members } from '@/lib/db/schema'
import { StudioSignIn } from '@/components/auth/studio-sign-in'
import { contactsOf } from '@/lib/auth/model'
import { isSignInReason, safeStudioNext, signInHref } from '@/lib/auth/paths'
import { isStandInProvider } from '@/lib/auth/provider'
import { readStudioSession } from '@/lib/auth/session'
import { homeOf } from '@/lib/company/invitations-server'
import { phoneTyped } from '@/lib/format'
import { signUpsPaused } from '@/lib/studios/create'
import { openStudioKey, personaKeys } from '@/lib/studios/registry'
import { personaOf } from '@/lib/studios/personas'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: false } }

/** The demo's line under the form: who to try — the studio's first Owner, by their mobile, else their email. Never in a real build.
    (the restore 2026-10-31 — R-27) the whole sentence again, its own line under the demo's first (the calm UI build had made the two one box) */
async function demoHint(memberId?: string): Promise<string | null> {
  /* (the consistency round 2026-11-25 — REG-6392, A2-19) a studio's own sign-in page names the member its people try first, by mobile — "Germaine
     signs in with 9661 4208" — never the demo's Owner by email */
  if (memberId) {
    const [m] = await db.select({ name: members.name, phone: members.phone }).from(members).where(and(eq(members.id, memberId), eq(members.isActive, true))).limit(1)
    if (m?.phone) return `${m.name.split(/\s+/)[0]} signs in with ${phoneTyped(m.phone).replace(' ', '\u00a0')}.`
  }
  const [o] = await db.select({ name: members.name, phone: members.phone, email: members.email }).from(members)
    .where(and(eq(members.role, 'Owner'), eq(members.isActive, true))).orderBy(asc(members.name)).limit(1)
  const key = o ? contactsOf(o)[0] : null
  return o && key ? `${o.name}, the studio’s Owner, signs in with ${key.kind === 'phone' ? phoneTyped(key.value).replace(' ', '\u00a0') : key.value}.` : null   // a number never breaks across lines
}

/**
 * (pending modules S30 — his "build all of them" 2026-10-11; card onboarding:studio-sign-in; 1.0's /login) Sign in to the studio's app. Already
 * signed in, it is never shown: you go where you asked to go, else home (1.0's `getDefaultRoute` — Accounting's is Finance). `?next=` is the
 * studio page a signed-out visit asked for; `?reason=` says why the page is showing (signed out · the session ended · deactivated · the
 * Qanvast connection timed out).
 */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; reason?: string | string[]; studio?: string | string[] }> }) {
  const q = await searchParams
  const next = safeStudioNext(typeof q.next === 'string' ? q.next : null)
  const s = await readStudioSession()
  const asked = typeof q.reason === 'string' && isSignInReason(q.reason) ? q.reason : null
  /* (the studio switch 2026-11-24 — lane PU) a studio's own sign-in address (`?studio=urban-home`, the link Urban Home's people are given) signs in
     straight to that studio; a key this prototype doesn't hold is the plain sign-in */
  const persona = typeof q.studio === 'string' && (await personaKeys()).includes(q.studio) ? personaOf(q.studio) : null
  const studio = persona ? { key: persona.key, name: persona.name } : null
  /* signed in: straight on (proxy.ts already did this for an address with no reason) — except the Qanvast line's "session expired", which asks
     to sign in again over a live session (1.0's escape), and a studio's own address while this browser is in another */
  if (s.in && asked !== 'qanvast' && (!studio || studio.key === openStudioKey())) redirect(next ?? await homeOf(s.role))
  /* why it shows: the address's reason — and what the record says (a session that ran out, an account switched off) goes into the address
     first, so the ghost that paints before the page reads the same notice */
  const known = !s.in && (s.reason === 'ended' || s.reason === 'deactivated') ? s.reason : null
  if (!asked && known) redirect(signInHref({ next, reason: known, studio: studio?.key }))
  const notice = asked
  const demo = isStandInProvider()
  return <StudioSignIn next={next} notice={notice} hint={demo ? await demoHint(persona?.signInAs) : null} demo={demo} signUps={signUpsPaused() ? 'paused' : 'open'} studio={studio} />
}
