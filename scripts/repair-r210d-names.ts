/*
 * ── R210 d · The team has full names (round 17 — audit row D-20: "members are first names only except Priya Tan and Nurul Huda; Dane has two
 *    surnames as fallbacks in the code ('Dane Tan' · 'Dane Lim')") ──
 * One surname for Dane — Lim — and a full name for everyone the studio has. The names a member left on chat messages, issues, answers and renders
 * ride along (they are kept as written, as the name stood then). A signed contract's kept copy and a quote's prepared snapshot keep what was
 * signed. The two bios already agree (R209 g).
 */
import type { R209Ctx } from './r209-kit'

export const FULL_NAMES: Record<string, [first: string, full: string]> = {
  dane: ['Dane', 'Dane Lim'], james: ['James', 'James Wong'], sarah: ['Sarah', 'Sarah Chua'], michelle: ['Michelle', 'Michelle Sim'],
  germaine: ['Germaine', 'Germaine Yeo'], alex: ['Alex', 'Alex Lau'], huimin: ['Hui Min', 'Hui Min Seah'],
}
const KEPT: [string, string][] = [['conversation_messages', 'author_name'], ['project_messages', 'author_name'], ['question_answer_history', 'by_name'], ['render_annotations', 'author_name'], ['notification_outbox', 'to_name']]

export async function repairNames({ client, note }: R209Ctx): Promise<void> {
  let n = 0
  for (const [id, [first, full]] of Object.entries(FULL_NAMES)) {
    n += (await client.execute({ sql: `UPDATE members SET name = ? WHERE id = ? AND name = ?`, args: [full, id, first] })).rowsAffected
    await client.execute({ sql: `UPDATE members SET signature_name = ? WHERE id = ? AND signature_name = ?`, args: [full, id, first] })
    for (const [t, c] of KEPT) await client.execute({ sql: `UPDATE ${t} SET ${c} = ? WHERE ${c} = ?`, args: [full, first] })
  }
  note(n ? `d · ${n} members have their full names` : 'd · every member has a full name')
}

export function namesChecks(): [string, string][] {
  return [
    ['the sales demo (R210 d): every member has a first and a last name', `SELECT id FROM members WHERE instr(trim(name), ' ') = 0`],
    ['the sales demo (R210 d): a member’s typed signature is their full name', `SELECT id FROM members WHERE signature_kind = 'type' AND signature_name IS NOT NULL AND instr(trim(signature_name), ' ') = 0`],
  ]
}
