'use client'

import { useRouter } from 'next/navigation'
import { useSnackbar, useSnackbarDismiss } from '@/components/om/snackbar'
import { printPaperAway } from '@/lib/paper-print'
import { withFrom } from '@/lib/nav'
import { useMediaQuery } from '@/lib/breakpoint'

/**
 * (UAT round 2026-11-01, row 612) A list's **Download as PDF** for a paper (a quote's Preview, a contract's Preview): the record stays shut.
 * At a desk the paper prints out of sight (`printPaperAway`): a renderer's file once one is plugged in, else the browser's print over the list —
 * "Preparing … as a PDF…" while it lays out, and a way to the paper when it couldn't. A touch device prints only what it shows: there the paper
 * opens printing (`?print=1`) and Back comes home (`here`). One press for every list that downloads a paper.
 */
export function usePaperDownload(here: string): (paper: { path: string; id: string; name: string }) => void {
  const router = useRouter()
  const snackbar = useSnackbar()
  const dismiss = useSnackbarDismiss()
  const touch = useMediaQuery('(hover: none)')
  return ({ path, id, name }) => {
    if (touch) { router.push(withFrom(`${path}?print=1`, here)); return }
    const key = `paper-pdf-${id}`
    snackbar({ key, message: `Preparing ${name} as a PDF…` })   // (invented copy) a wait says what it waits for
    void printPaperAway(path, { onPrinting: () => dismiss(key) })
      .catch(() => snackbar({ key, message: `Couldn’t prepare ${name} as a PDF — open it and use Download PDF`, actionLabel: 'Open', onAction: () => router.push(withFrom(`${path}?print=1`, here)) }))   // (invented copy)
  }
}
