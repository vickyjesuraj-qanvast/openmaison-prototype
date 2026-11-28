
/** On a blocked row's `error`, so it is findable (1.0's words). */
export const ALLOWLIST_BLOCK_REASON = 'recipient not in NOTIFY_ALLOWLIST'
/** Two numbers match on their last eight digits at least — a short fragment never matches half the list (1.0's rule). */
const MIN_PHONE_DIGITS = 8

export type Allowlist = { active: boolean; emails: Set<string>; phones: string[] }

export function parseAllowlist(raw: string | null | undefined): Allowlist {
  const entries = (raw ?? '').split(/[,;\n]+/).map((e) => e.trim()).filter(Boolean)
  const emails = new Set<string>()
  const phones: string[] = []
  for (const e of entries) {
    if (e.includes('@')) emails.add(e.toLowerCase())
    else { const d = e.replace(/\D+/g, ''); if (d.length >= MIN_PHONE_DIGITS) phones.push(d) }
  }
  return { active: emails.size + phones.length > 0, emails, phones }
}

/** Whether `address` (an email, or a number as the outbox writes it) may get a real send under `list`. */
export function allowedBy(list: Allowlist, address: string): boolean {
  if (!list.active) return true
  if (address.includes('@')) return list.emails.has(address.trim().toLowerCase())
  const d = address.replace(/\D+/g, '')
  return d.length >= MIN_PHONE_DIGITS && list.phones.some((p) => p.endsWith(d) || d.endsWith(p))
}
