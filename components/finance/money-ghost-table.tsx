import { GhostTable, type Col, type PhoneRows } from '@/components/shell/ghost-kit'
import fin from './finance.module.css'

/**
 * (Projects on the move 2026-11-02, P-16 · P-18 — REG-708, the loader and the reveal draw the page's own shape) A money list's ghost: the desk's
 * table and a phone's cards (the house GhostTable), and — under a finger at a tablet's width — the tablet's own set (money-form.ts `tabletSet`):
 * the columns `tablet` keeps, by their place in `cols`. CSS picks one (finance.module.css `.ghostTableDesk` · `.ghostTableTablet`), as the page's
 * own switch does once it knows the width; the desk's ghost is the one it always drew.
 */
export function MoneyGhostTable({ cols, tablet, rows, head = 56, row = 64, phone }: { cols: Col[]; tablet: readonly number[]; rows: number; head?: number; row?: number; phone?: PhoneRows }) {
  return (
    <>
      <GhostTable cols={cols} rows={rows} head={head} row={row} phone={phone} className={fin.ghostTableDesk} />
      <GhostTable cols={tablet.map((i) => cols[i]!).filter(Boolean)} rows={rows} head={head} row={row} className={fin.ghostTableTablet} />
    </>
  )
}
