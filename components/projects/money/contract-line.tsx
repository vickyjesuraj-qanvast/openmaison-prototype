'use client'

import { useRef, useState, type ReactNode } from 'react'
import NextLink from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/om/icon'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { useProjectContext } from '@/components/projects/project-context'
import { displayDateNear, moneyCard as moneyCardSpaced } from '@/lib/format'
/** (the consistency round 2026-11-25, R3) the record cards' shape with a no-break space — a figure never splits across two lines */
const moneyCard = (minor: number) => moneyCardSpaced(minor).replace(' ', '\u00a0')
import { withFrom } from '@/lib/nav'
import { linesWord } from '@/lib/projects/money'
import { opensPath } from '@/lib/settings/roles'
import { contractStatusLabel } from '@/lib/contracts/status-words'
import { quoteStatusLabel } from '@/lib/quotes/status-words'
import type { ProjectDetail } from '@/lib/projects/queries'
import type { MoneyData } from './use-invoices'
import styles from './money.module.css'

/**
 * (the project page 2026-11-24 — Vicky's "go with your recommendations and build it", P12's moved items) **Payments' contract line**, under the
 * tab's title: what the contract is worth and where that comes from — "Contract value S$69,283.13 · from the signed quote OM-10005, 19 lines ↗ ·
 * contract signed 18 Sep ↗ · its quotes and contracts ↗". It takes in what the Overview's Project info rows and the page ⋮ said (*Signed quote*,
 * *Contract*, *Open the signed quote*, *Open the contract*, *Open the lead's record · Its quotes and contracts*) and the Overview's Payments card
 * (the value, *From the signed quote · n lines*, *Agreed value · Change the value*). The figure is said only where no tile says it (a Designer's
 * Contract value tile does). Each record opens itself with the way back (REG-465); the line's words are quiet (secondary ink, a record's name in
 * ink, ↗ after it) — purple is the page's actions'. A direct project (its client has no lead page) lists its other quotes and contracts in a
 * small menu instead.
 * INVENTED COPY: *from the signed quote …* · *agreed outside a quote* · *the agreed value* · *contract signed …* · *contract sent …, not signed yet*
 * · *the signed copy, in Files* · *its quotes and contracts* · *Change* · *Add the value*.
 */
export function ContractLine({ data, d, showValue }: { data: MoneyData; d: ProjectDetail; /** no tile says the figure (an Owner's, an Admin's, a Manager's) */ showValue: boolean }) {
  const ctx = useProjectContext()
  const router = useRouter()
  const m = data.money
  const here = ctx.href('money')
  const back = (to: string) => withFrom(to, here)
  const [docsOpen, setDocsOpen] = useState(false)
  const docsAt = useRef<HTMLButtonElement | null>(null)
  const keeper = d.viewer.role === 'Accounting'   // the quote opens as its paper for Accounting (Payments' own empty state's rule)
  /* `lead` — the door begins its part (a row of its own under a finger, where its first letter rises — money.module.css `.docLead`) */
  const doc = (words: string, to: string, testId: string, lead = false) => (
    <NextLink href={back(to)} className={`${styles.docLink}${lead ? ` ${styles.docLead}` : ''}`} data-testid={testId}>{words}<Icon name="arrow_outward" size={16} className={styles.docArrow} /></NextLink>
  )
  const approvedVos = m.variations.filter((v) => v.approved).length
  const vos = approvedVos ? ` + ${approvedVos} variation order${approvedVos === 1 ? '' : 's'}` : ''
  const parts: ReactNode[] = []
  /* the value — only where no tile says it */
  if (showValue) parts.push(<span key="value" className={styles.docValue} data-testid="money-contract-value">{m.contractMinor ? `Contract value ${moneyCard(m.contractMinor)}` : 'No contract value yet'}</span>)
  /* where it comes from — (the consistency round 2026-11-25, A3-03) a line that starts with it starts with a capital */
  const from = showValue ? 'from' : 'From'
  if (data.quote) parts.push(<span key="quote">{from} the signed quote {doc(`${data.quote.number}${data.quote.lines ? `, ${linesWord(data.quote.lines)}` : ''}`, `/quotes/${data.quote.id}${keeper ? '/preview' : ''}`, 'money-contract-quote')}{vos}</span>)
  else if (d.quoteFile) parts.push(<span key="quote">{from} the signed quote — {doc('the uploaded copy', `/projects/${d.project.id}/files/${d.quoteFile.id}`, 'money-contract-quote')}{vos}</span>)
  else if (m.source === 'agreed' || m.contractMinor) parts.push(<span key="quote">{showValue ? (d.lead.direct ? 'agreed outside a quote' : 'the agreed value') : (d.lead.direct ? 'Agreed outside a quote' : 'The agreed value')}{vos}</span>)
  /* a value agreed outside a quote changes here (the Overview's Payments card's Change the value) */
  const changes = m.source !== 'quote' && !data.quote && d.mayChange && d.project.stage !== 'completed'
  /* (the Projects polish 2026-11-26 — REG-6796, R6) a press, so the house text link's purple — in the line's ink it read as one more word, and under a finger
     (no hover) nothing said it could be pressed */
  if (changes) parts.push(<button key="change" type="button" className={`${styles.docButton} ${styles.docAction}`} onClick={(e) => ctx.run({ run: 'value' }, e.currentTarget)} data-testid="money-contract-change">{m.contractMinor ? 'Change' : 'Add the value'}</button>)
  /* the contract */
  const c = d.contract
  if (c) parts.push(<span key="contract">{doc(c.signedAt ? `contract signed ${displayDateNear(c.signedAt, d.now)}` : c.status === 'Sent to Client' ? `contract sent${c.sentAt ? ` ${displayDateNear(c.sentAt, d.now)}` : ''}, not signed yet` : `contract ${contractStatusLabel(c.status).toLowerCase()}`, `/contracts/${c.id}`, 'money-contract-contract', true)}</span>)
  else if (d.contractFile) parts.push(<span key="contract">signed contract — {doc('the signed copy, in Files', `/projects/${d.project.id}/files/${d.contractFile.id}`, 'money-contract-contract')}</span>)
  /* its quotes and contracts: the lead's record keeps them — a direct project's are listed here */
  const leadQuotes = `/leads/${d.lead.id}/quotes`
  if (!d.lead.direct && opensPath(d.viewer.role, leadQuotes)) parts.push(<span key="docs">{doc('its quotes and contracts', leadQuotes, 'money-contract-docs', true)}</span>)
  else if (d.lead.direct && d.documents.length) {
    parts.push(
      <span key="docs">
        <button ref={docsAt} type="button" className={styles.docButton} aria-haspopup="menu" aria-expanded={docsOpen} onClick={() => setDocsOpen((o) => !o)} data-testid="money-contract-docs">
          {`${d.documents.length} other ${d.documents.length === 1 ? (d.documents[0]!.kind === 'quote' ? 'quote' : 'contract') : 'quotes and contracts'}`}<Icon name="keyboard_arrow_down" size={16} />
        </button>
        <PortalMenu open={docsOpen} anchor={docsAt} onClose={() => setDocsOpen(false)} align="left" width={MENU_WIDTH.detail} role="menu" sheetTitle="Quotes and contracts">
          {d.documents.map((x) => (
            <DropdownItem key={`${x.kind}:${x.id}`} help={x.kind === 'quote' ? quoteStatusLabel(x.status) : contractStatusLabel(x.status)}
                          onSelect={() => { setDocsOpen(false); router.push(back(`/${x.kind === 'quote' ? 'quotes' : 'contracts'}/${x.id}`)) }}>{`${x.kind === 'quote' ? 'Quote' : 'Contract'} · ${x.caption}`}</DropdownItem>
          ))}
        </PortalMenu>
      </span>,
    )
  }
  if (!parts.length) return null
  return (
    <p className={styles.contractHead} data-testid="money-contract">
      {parts.map((p, i) => <span key={i} className={styles.docPart}>{i ? <span className={styles.docDot} aria-hidden>·</span> : null}{p}</span>)}
    </p>
  )
}
