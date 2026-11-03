import 'server-only'
import { randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import { and, eq, gt, lt } from 'drizzle-orm'
import { db } from '@/lib/db'
import { leads, quoteLinkSessions, quotes } from '@/lib/db/schema'
import { COOKIE_SECURE } from '@/lib/auth/paths'
import { isStudioVisit } from '@/lib/auth/studio-visit'
import { fetchQuoteRules } from '@/lib/settings/queries'
import { digitsOnly, isSgPhone } from '@/lib/format'

/**
 * (the pending calls build 2026-11-03 — card p1-c5; PLG's `/quote/<token>` asked for an SMS code before the quote opened; FROM-1.0-TO-2.0 Q5)
 * A CODE BEFORE A QUOTE OPENS — Settings › Quotes & pricing › A code before a quote opens (`quote_rules.askCode`, off by default). While it is on,
 * the client's quote links — the view-only link (`/quote/<token>`) and the confirmation link (`/confirm/<token>`) — first show the client portal
 * sign-in's own code step: a 6-digit code goes to the lead's mobile (or, from "Use another number", its second client's — only the numbers the
 * studio added), through the one sign-in provider (lib/auth/provider.ts — the prototype's stand-in sends nothing and takes any six digits, and the
 * page says so). A browser that typed it opens that quote's links for 30 days: this browser's own cookie (`om_qcode`, a random token) and a row
 * in `quote_link_sessions`. The studio's own browser (`isStudioVisit`, the rule "Viewed" reads) is never asked. The links, Stop the link,
 * Viewed and Confirm work as before; the signing link's own code is unchanged. Nothing of the quote reaches a browser before its code.
 */

export const QUOTE_CODE_COOKIE = 'om_qcode'
const DAYS = 30
const OPEN_MS = DAYS * 86_400_000

const browserOf = async () => (await cookies()).get(QUOTE_CODE_COOKIE)?.value ?? null

/** Whether this browser may open the quote's client links now: the studio asks no code, the studio's own browser, or a code typed for it. */
export async function codeOpens(quoteId: string): Promise<boolean> {
  if (!(await fetchQuoteRules()).askCode) return true
  if (await isStudioVisit()) return true
  const browser = await browserOf()
  if (!browser) return false
  const [hit] = await db.select({ id: quoteLinkSessions.id }).from(quoteLinkSessions)
    .where(and(eq(quoteLinkSessions.browser, browser), eq(quoteLinkSessions.quoteId, quoteId), gt(quoteLinkSessions.expiresAt, new Date()))).limit(1)
  return !!hit
}

/** The numbers a code may go to for this quote — the lead's mobile first, then its second client's (the bare 8 digits). */
export async function codeNumbersOf(quoteId: string): Promise<string[]> {
  const [r] = await db.select({ phone: leads.phone, phone2: leads.client2Phone }).from(quotes).innerJoin(leads, eq(leads.id, quotes.leadId)).where(eq(quotes.id, quoteId)).limit(1)
  if (!r) return []
  return [...new Set([r.phone, r.phone2].map((p) => digitsOnly(p ?? '').slice(-8)).filter((p) => isSgPhone(p)))]
}

/** What the code step shows before anything of the quote: the quote's number and the number the code went to first (the lead's mobile). */
export type CodeAsk = { number: string; phone: string | null }
export async function codeAskOf(quoteId: string): Promise<CodeAsk | null> {
  const [q] = await db.select({ number: quotes.number }).from(quotes).where(eq(quotes.id, quoteId)).limit(1)
  if (!q) return null
  return { number: q.number, phone: (await codeNumbersOf(quoteId))[0] ?? null }
}

/** The code typed and checked: this browser opens the quote's links from now on (30 days). Old rows for it go. */
export async function rememberCode(quoteId: string, phone: string): Promise<void> {
  const jar = await cookies()
  let browser = jar.get(QUOTE_CODE_COOKIE)?.value ?? null
  if (!browser || !/^[0-9a-f-]{36}$/.test(browser)) browser = randomUUID()
  const now = new Date()
  const expires = new Date(now.getTime() + OPEN_MS)
  await db.delete(quoteLinkSessions).where(lt(quoteLinkSessions.expiresAt, now))
  await db.insert(quoteLinkSessions).values({ id: randomUUID(), browser, quoteId, phone, createdAt: now, expiresAt: expires })
  jar.set(QUOTE_CODE_COOKIE, browser, { httpOnly: true, sameSite: 'lax', path: '/', expires, secure: COOKIE_SECURE })
}
