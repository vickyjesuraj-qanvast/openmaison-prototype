'use client'

import { useEffect, useState } from 'react'
import { lineCount } from '@/lib/areas/model'
import { typicalWords, type TypicalLine } from '@/lib/quotes/send-checks'
import { fetchTypicalLinesAction } from '@/app/contracts/read-actions'

/** (Cut 9 2026-11-07 — Dane's Q-05) "Before it goes" on a document's Send: the quotes it names, read as the dialog opens — "2 lines follow rooms on typical
    measurements — measure them on site", or nothing. A warning, never a block; a failed read says nothing rather than holding the send. */
export function useTypicalNote(open: boolean, quoteIds: readonly (string | null | undefined)[]): string[] {
  const key = open ? [...new Set(quoteIds.filter((x): x is string => !!x))].sort().join('|') : ''
  const [read, setRead] = useState<{ key: string; lines: TypicalLine[] } | null>(null)
  useEffect(() => {
    if (!key) return
    let live = true
    void fetchTypicalLinesAction(key.split('|')).then((lines) => { if (live) setRead({ key, lines }) }, () => { if (live) setRead({ key, lines: [] }) })
    return () => { live = false }
  }, [key])
  const n = read && read.key === key ? lineCount(read.lines) : 0
  return n ? [typicalWords(n)] : []
}
