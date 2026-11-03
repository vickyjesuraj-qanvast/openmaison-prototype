'use server'

import { digitsOnly, isSgPhone } from '@/lib/format'
import { isStandInProvider, signInProvider } from '@/lib/auth/provider'
import { takeTry } from '@/lib/auth/limit'
import { visitorTry } from '@/lib/auth/visitor'
import { quoteByConfirmKey } from '@/lib/quotes/client-quote'
import { quoteByViewToken } from '@/lib/quotes/view-link-queries'
import { codeNumbersOf, rememberCode } from '@/lib/quotes/link-code'
import { CODE_LENGTH, phoneEnding } from '@/lib/portal/model'
import type { Refusal } from '@/lib/company/template-rules'

/**
 * (the pending calls build 2026-11-03 — card p1-c5) The code step of a quote's client link (lib/quotes/link-code.ts): send the code to one of the
 * numbers the studio added for the quote's lead, then check it and open the link for this browser. Public endpoints keyed by the link's own
 * token — never the quote's id — that say nothing of the quote; every input is bounded, and with a real sign-in provider 1.0's limits hold (five
 * tries a minute for a number and for a visitor — never on the stand-in, as the portal's).
 */
export type QuoteCodeVia = 'view' | 'confirm'
const NOT_ADDED = 'Only the numbers your studio has added can open this quote'   // (invented copy — the portal's sentence, for a quote)
const TOO_MANY = 'Too many tries — wait a minute and try again'
const GONE = 'This link doesn’t open a quote any more — ask your designer for a new one'

async function quoteOfLink(token: unknown, via: unknown): Promise<string | null> {
  const t = typeof token === 'string' ? token.slice(0, 200) : ''
  if (via === 'view') return (await quoteByViewToken(t))?.quoteId ?? null
  if (via === 'confirm') return (await quoteByConfirmKey(t))?.id ?? null
  return null
}
async function codeTry(step: 'send' | 'check', phone: string): Promise<boolean> {
  if (isStandInProvider()) return true
  return takeTry(`quote-code-${step}:${phone}`) && (await visitorTry(step))
}

/** Step one: the code to a number the studio added (the lead's mobile when none is named). Answers the number it went to, as the page shows it. */
export async function sendQuoteCode(input: { token: string; via: QuoteCodeVia; phone?: string | null }): Promise<Refusal | { phone: string; ending: string; demo: boolean }> {
  const quoteId = await quoteOfLink(input?.token, input?.via)
  if (!quoteId) return { error: GONE }
  const numbers = await codeNumbersOf(quoteId)
  const asked = input?.phone ? digitsOnly(String(input.phone)).slice(0, 8) : null
  if (asked !== null && !isSgPhone(asked)) return { error: 'Enter your 8-digit mobile number' }
  const phone = asked ?? numbers[0] ?? null
  if (!phone || !numbers.includes(phone)) return { error: NOT_ADDED }
  if (!(await codeTry('send', phone))) return { error: TOO_MANY }
  const sent = await signInProvider().sendCode({ kind: 'phone', value: phone }).catch(() => ({ error: 'unsent' }))
  if ('error' in sent) return { error: 'Couldn’t send the code — please try again' }
  return { phone, ending: phoneEnding(phone), demo: isStandInProvider() }
}

/** Step two: the code — checked by the sign-in provider (the stand-in takes any six digits); the number is checked again. This browser then opens
    the quote's client links (30 days). */
export async function openQuoteWithCode(input: { token: string; via: QuoteCodeVia; phone: string; code: string }): Promise<Refusal | { ok: true }> {
  const quoteId = await quoteOfLink(input?.token, input?.via)
  if (!quoteId) return { error: GONE }
  const code = String(input?.code ?? '').replace(/\D/g, '')
  if (code.length !== CODE_LENGTH) return { error: 'Enter all 6 digits of the code' }
  const phone = digitsOnly(String(input?.phone ?? '')).slice(0, 8)
  if (!(await codeNumbersOf(quoteId)).includes(phone)) return { error: NOT_ADDED }
  if (!(await codeTry('check', phone))) return { error: TOO_MANY }
  if (!(await signInProvider().checkCode({ kind: 'phone', value: phone }, code).catch(() => false))) return { error: 'That code isn’t right — check it and try again' }
  await rememberCode(quoteId, phone)
  return { ok: true }
}
