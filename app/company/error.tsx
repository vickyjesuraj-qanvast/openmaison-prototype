'use client'

import { usePathname } from 'next/navigation'
import { RouteError } from '@/components/shell/route-error'

/** (gaps build, package A — 11) A page under /company that failed: the shell stays, the notice says so, Try again and the way back (RouteError).
    (One Settings 2026-11-27, REG-7166) named for the place it belongs to now — Reports (a place of its own; Finance has its own error page), else
    Settings, whose rows Company's pages are; the way back is that place, never /company (it redirects into Templates). */
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const reports = /^\/company\/reports(\/|$)/.test(usePathname() ?? '')
  return <RouteError error={error} retry={retry} section={reports ? 'Reports' : 'Settings'} back={reports ? '/company/reports' : '/settings'} />
}
