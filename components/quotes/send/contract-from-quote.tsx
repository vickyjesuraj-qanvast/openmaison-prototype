'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { withFrom } from '@/lib/nav'
import { createContractDoc } from '@/app/contracts/actions'
import { orThrow } from '@/lib/company/template-rules'   // (S44Z) an action's refusal into the caller's own failure line
import { draftContractOfQuoteAction, fetchContractTemplateOptionsAction } from '@/app/contracts/read-actions'
import { Button } from '@/components/ds'
import { Dialog, DialogMessage } from '@/components/om/dialog'
import { ContractTemplatePicker } from '@/components/contracts/contract-template-picker'
import { useRun } from '@/components/leads/tasks/use-run'

/**
 * (REG-534 → REG-538; UX audit C6 — the quote side) "Create contract from this quote": the contract template picker, then the contract
 * reads this quote and opens in its editor — the quote editor's kebab, its Send ▾ › Send for signature, and the Quotes rows' own menu,
 * all through this one piece. `from` is where the contract's close comes back to.
 */
export function useContractFromQuote(from: string) {
  const router = useRouter()
  const { run } = useRun()
  const [quote, setQuote] = useState<{ id: string; leadId: string; number: string } | null>(null)
  /* (Dane UAT 8.02, REG-659) The picker stays, reading "Creating…", until the contract exists and its editor takes over; a refusal leaves it open. */
  const [busy, setBusy] = useState(false)
  /* (the sales demo 2026-11-30, Q6) a quote that already has a draft contract offers that draft first; a second only on the member's choice */
  const [draft, setDraft] = useState<{ id: string; title: string } | null>(null)
  const create = (templateId?: string) => {
    const q = quote
    if (!q || busy) return
    setBusy(true)
    void run('create the contract', async () => {
      const id = await orThrow(createContractDoc({ leadId: q.leadId, fromQuoteId: q.id, ...(templateId ? { templateId } : {}) }))
      router.push(withFrom(`/contracts/${id}`, from))
    }, `Contract created from ${q.number}`).then((ok) => { if (!ok) setBusy(false) })
  }
  return {
    open: (q: { id: string; leadId: string; number: string }) => {
      setBusy(false)
      void draftContractOfQuoteAction(q.id).then((d) => { if (d) { setQuote(q); setDraft(d) } else setQuote(q) }, () => setQuote(q))   // a failed read just opens the picker, as before
    },
    dialog: (
      <>
        <Dialog open={!!quote && !!draft} onClose={() => { setDraft(null); setQuote(null) }} title="A draft contract is waiting" width={400}
                footer={<>
                  <Button variant="secondary" appearance="outlined" onPress={() => setDraft(null)} data-testid="contract-make-another">Make another</Button>
                  <Button onPress={() => { const d = draft; setDraft(null); setQuote(null); if (d) router.push(withFrom(`/contracts/${d.id}`, from)) }} data-testid="contract-open-draft">Open the draft</Button>
                </>}>
          <DialogMessage>{quote ? `${draft?.title ?? 'A contract'} is already drafted from ${quote.number}. Open it, or make another one?` : ''}</DialogMessage>
        </Dialog>
        <ContractTemplatePicker open={!!quote && !draft} onClose={() => setQuote(null)} load={fetchContractTemplateOptionsAction} busy={busy} onUse={(t) => create(t)} onStarter={() => create()} />
      </>
    ),
  }
}
