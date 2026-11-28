'use client'

import { useCallback } from 'react'
import type { KeyboardEvent, MouseEvent, PointerEvent, FocusEvent } from 'react'
import { useRouter } from 'next/navigation'
import { PHONE_SIDEWAYS, screenOnly } from '@/lib/breakpoint'
import { SETTINGS_FIRST_ROW, SETTINGS_LIST, settingsDoorHref } from '@/lib/settings/door'
import { opensPath } from '@/lib/settings/roles'
import { leaveThen } from '@/components/company/leave-guard'

/**
 * (One Settings 2026-11-27 — Vicky's marks C2 · C3 · C13, "as recommended") **Settings' door**, for every place that opens it: the menu's Settings
 * (the rail, the phone's More), the studio menu's Settings row (the rail's studio block, the phone's You sheet) and G then S. The contract is
 * lib/settings/door.ts: on a desk the row this browser last opened, else Profile; on a phone the list. Two additions, for a member's own reach:
 *   · a row the member can't open (Accounting and Marketing don't open Profile; a role the studio unticked for the menu's Settings doesn't open
 *     Company's old pages) lands on `/settings`, which every role opens — Roles & access on a desk, a role's own module (Accounting: Finance rules,
 *     Marketing: Lead management), the list on a phone;
 *   · a phone held sideways takes the phone's list, as Settings' frame does (lib/breakpoint.ts PHONE_SIDEWAYS).
 * Browser storage is read at the press, never while drawing — the link's own address (what the server draws, and a new tab before the pointer
 * reached it) is Profile, or `/settings` for a member who can't open Profile.
 */

/** Whether this browser is a phone (upright, or held sideways) — read at the press. */
export const onPhone = (): boolean =>
  typeof window !== 'undefined' && (window.matchMedia(screenOnly('(max-width: 767px)')).matches || window.matchMedia(PHONE_SIDEWAYS).matches)

/** The address Settings' link draws for a member: Profile, or `/settings` where their role doesn't open Profile. Pure — safe while drawing. */
export const settingsLinkFor = (role: string | null | undefined): string => (opensPath(role, SETTINGS_FIRST_ROW) ? SETTINGS_FIRST_ROW : SETTINGS_LIST)

/** Where Settings' door takes a member now — the door's row if they open it, else `/settings`. Reads browser storage: call it at the press. */
export function settingsDoorFor(role: string | null | undefined, phone: boolean = onPhone()): string {
  const to = settingsDoorHref(phone)
  return opensPath(role, to) ? to : SETTINGS_LIST
}

type Anchor = HTMLAnchorElement
/**
 * The props that make a house `Link` Settings' door: its drawn address, and at the press the door's own — the anchor's address is brought up to
 * date when the pointer reaches it or it takes focus (so a new tab, and the unsaved-edits guard, which reads the anchor, go there too), and a
 * plain press goes through the guard (`leaveThen`). `onDone` runs on a plain press first (a menu closing).
 */
export function useSettingsDoor(role: string | null | undefined, onDone?: () => void) {
  const router = useRouter()
  const freshen = useCallback((e: { currentTarget: Anchor }) => { e.currentTarget.href = new URL(settingsDoorFor(role), window.location.href).href }, [role])
  const onClick = useCallback((e: MouseEvent<Anchor>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return   // a new tab, a download: the anchor's own address
    e.preventDefault()
    onDone?.()
    const to = settingsDoorFor(role)
    leaveThen(() => router.push(to))
  }, [role, router, onDone])
  return {
    href: settingsLinkFor(role),
    onClick,
    onPointerEnter: freshen as (e: PointerEvent<Anchor>) => void,
    onPointerDown: freshen as (e: PointerEvent<Anchor>) => void,
    onFocus: freshen as (e: FocusEvent<Anchor>) => void,
    onKeyDown: ((e: KeyboardEvent<Anchor>) => { if (e.key === 'Enter') freshen(e) }) as (e: KeyboardEvent<Anchor>) => void,
  }
}
