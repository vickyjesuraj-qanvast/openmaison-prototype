import 'server-only'
import { and, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { members } from '@/lib/db/schema'
import { fetchQuoteRules } from '@/lib/settings/queries'

/** (REG-604) Who approves quotes: Owners and Admins, plus the backup approvers (REG-590; the pending calls build 2026-11-03, card p1-c2: each
    one hears a quote that waits for approval) — active members only. */
export async function approverIds(): Promise<string[]> {
  const [rows, rules] = await Promise.all([db.select({ id: members.id }).from(members).where(and(inArray(members.role, ['Owner', 'Admin']), eq(members.isActive, true))), fetchQuoteRules()])   // (REG-646) a deactivated member is told nothing
  const backups = rules.backupApproverIds.length ? (await db.select({ id: members.id }).from(members).where(and(inArray(members.id, rules.backupApproverIds), eq(members.isActive, true)))).map((r) => r.id) : []
  return [...new Set([...rows.map((r) => r.id), ...rules.backupApproverIds.filter((id) => backups.includes(id))])]
}
