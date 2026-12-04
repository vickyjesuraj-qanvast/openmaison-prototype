import type { Client } from '@libsql/client'

/*
 * (Round 19, ST-07 — REG-8369 · the landing) Urban Home Design's own facts. The persona is made from the demo's rows (personas-make.ts), so its
 * Profile carried Demo Studio's email, website, socials, review link, UEN and address — a prospect shown the second studio saw one studio twice.
 * Invented, believable, no real firm. ONE function, two callers:
 * - personas-make.ts `applyUrbanHome`: every time the persona is made or restored (Reset prototype to base, a restore), so a reset keeps them;
 * - scripts/repair-r211-urban-home-facts.ts (R211): an existing persona file.
 * Only a value that still equals Demo Studio's is replaced, so a fact the studio typed itself is kept; a second run changes nothing.
 * Moves `settings` keys `brand` (details, socials, entities) and `studio` (its phone) in the persona's own file only.
 */
export const DEMO_FACTS = { phone: '6222 0188', fax: '+65 6222 0189', licence: 'HB-09-1234A', gstReg: 'M90371234', tagline: 'Homes that still work ten years on', accountNo: '072-904418-3', email: 'hello@demostudio.sg', website: 'www.demostudio.sg', uen: '201234567M', address: '12 Jalan Besar #03-01, Singapore 208789',
  site: 'https://www.demostudio.sg', instagram: 'https://www.instagram.com/demostudio.sg', facebook: 'https://www.facebook.com/demostudio.sg', whatsapp: 'https://wa.me/6580305129',
  review: 'https://g.page/r/demo-studio/review' }
export const URBAN_HOME_FACTS = { phone: '6791 4420', fax: '+65 6791 4421', licence: 'HB-11-2287C', gstReg: 'M90614782', tagline: 'Rooms made for the way you live', accountNo: '028-518846-7', email: 'hello@urbanhomedesign.sg', website: 'www.urbanhomedesign.sg', uen: '201845219K', address: '27 Kampong Bahru Road #01-04, Singapore 169355',
  site: 'https://www.urbanhomedesign.sg', instagram: 'https://www.instagram.com/urbanhomedesign.sg', facebook: 'https://www.facebook.com/urbanhomedesign.sg', whatsapp: 'https://wa.me/6591823407',
  review: 'https://g.page/r/urban-home-design/review' }

const swap = (o: Record<string, unknown>, key: string, was: string, now: string): boolean => {
  if (o[key] !== was) return false
  o[key] = now
  return true
}

/** Give the persona's own file Urban Home Design's facts. Answers what it did, for the repair's note. */
export async function applyUrbanHomeFacts(c: Client, at: Date = new Date()): Promise<'changed' | 'kept' | 'no-brand'> {
  const sec = Math.floor(at.getTime() / 1000)
  let changed = false
  /* the studio's phone also lives in the `studio` setting (name · GST · phone), and wins over the brand's on every page */
  const [studioRow] = (await c.execute({ sql: `SELECT value FROM settings WHERE key = 'studio'` })).rows
  if (studioRow) {
    try {
      const st = JSON.parse(String(studioRow.value)) as Record<string, unknown>
      if (st && typeof st === 'object' && swap(st, 'phone', DEMO_FACTS.phone, URBAN_HOME_FACTS.phone)) {
        await c.execute({ sql: `UPDATE settings SET value = ?, updated_at = ? WHERE key = 'studio'`, args: [JSON.stringify(st), sec] })
        changed = true
      }
    } catch { /* a value that is not JSON is left as it is */ }
  }
  const [row] = (await c.execute({ sql: `SELECT value FROM settings WHERE key = 'brand'` })).rows
  if (!row) return changed ? 'changed' : 'no-brand'
  let brand: Record<string, unknown> | null = null
  try { const v = JSON.parse(String(row.value)); brand = v && typeof v === 'object' ? (v as Record<string, unknown>) : null } catch { brand = null }
  const details = brand && typeof brand.details === 'object' && brand.details ? (brand.details as Record<string, unknown>) : null
  if (!brand || !details) return changed ? 'changed' : 'no-brand'
  const was = JSON.stringify(details)
  const D = DEMO_FACTS, F = URBAN_HOME_FACTS
  swap(details, 'email', D.email, F.email)
  swap(details, 'phone', D.phone, F.phone); swap(details, 'fax', D.fax, F.fax); swap(details, 'licence', D.licence, F.licence); swap(details, 'gstReg', D.gstReg, F.gstReg); swap(details, 'tagline', D.tagline, F.tagline)
  swap(details, 'website', D.website, F.website)
  swap(details, 'uen', D.uen, F.uen)
  swap(details, 'address', D.address, F.address)
  swap(details, 'reviewLink', D.review, F.review)
  const socials = typeof details.socials === 'object' && details.socials ? (details.socials as Record<string, unknown>) : null
  if (socials) { swap(socials, 'website', D.site, F.site); swap(socials, 'instagram', D.instagram, F.instagram); swap(socials, 'facebook', D.facebook, F.facebook); swap(socials, 'whatsapp', D.whatsapp, F.whatsapp) }
  if (Array.isArray(details.entities)) for (const e of details.entities as Record<string, unknown>[]) {
    if (!e || typeof e !== 'object') continue
    swap(e, 'uen', D.uen, F.uen); swap(e, 'payNow', D.uen, F.uen); swap(e, 'accountNo', D.accountNo, F.accountNo); swap(e, 'gstReg', D.gstReg, F.gstReg); swap(e, 'address', D.address, F.address)
  }
  if (JSON.stringify(details) !== was) {
    await c.execute({ sql: `UPDATE settings SET value = ?, updated_at = ? WHERE key = 'brand'`, args: [JSON.stringify(brand), sec] })
    changed = true
  }
  return changed ? 'changed' : 'kept'
}
