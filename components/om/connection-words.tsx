'use client'

import { useCallback, useSyncExternalStore, type ReactNode } from 'react'
import { connectionWords } from '@/lib/offline-words'

/*
 * (the pending pass 2026-11-03, B-H2 — SH's held question 2) An inline failure — a dialog's line under its fields, a sheet's refusal, a page's
 * notice — says why the way a snackbar does: while the browser is offline "<what> — please try again" reads "<what> — you’re offline", and it
 * reads again the moment the connection comes back (the browser's `online` / `offline` events). Online, the words are the line's own, letter
 * for letter (lib/offline-words.ts — the one rule; the snackbar host applies it to every snackbar).
 *
 * The store is the browser's own `navigator.onLine` (SH's call 3: Wi-Fi with no internet reads online — never a false "offline"). The server and
 * the first paint read online, so a page never hydrates with other words.
 */
const subscribe = (on: () => void) => {
  window.addEventListener('online', on)
  window.addEventListener('offline', on)
  return () => { window.removeEventListener('online', on); window.removeEventListener('offline', on) }
}
/** Whether the browser says it is online — re-read on its `online` / `offline` events; online on the server and while hydrating. */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine !== false, () => true)
}

/** `say(line)` — the line as it reads now (offline: "— you’re offline"; online: its own words). For a component that says a failure in more
    than one place, or inside a template string. */
export function useConnectionWords(): (line: string) => string {
  const online = useOnline()
  return useCallback((line: string) => connectionWords(line, online), [online])
}

/** `<ConnectionWords>{error}</ConnectionWords>` — an inline failure line as it reads now. No element of its own: the text lands where `{error}`
    did, so nothing on the page moves. Anything but a string (a node, null) is rendered as it is. */
export function ConnectionWords({ children }: { children: ReactNode }): ReactNode {
  const online = useOnline()
  return typeof children === 'string' ? connectionWords(children, online) : children
}
