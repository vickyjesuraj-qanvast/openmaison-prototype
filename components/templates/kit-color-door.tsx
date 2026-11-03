'use client'

import { createContext, useContext } from 'react'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/om/icon'
import { DropdownItem } from '@/components/leads/dropdown'
import { ADD_KIT_COLOR } from '@/lib/quotes/items-model'
import styles from './kit-color-door.module.css'

/**
 * (pending calls 2026-11-03 — card v1-hex, his "As recommended") Every kit colour menu — a line's Highlight ›, Words on this line, a template's
 * text box and its Tinted fill — ends with "Add a colour to the kit…": the door to Company › Templates › Brand kit › Colours for an Owner or an
 * Admin, and for anyone else the rule, said in the row (REG-728). The page that knows who is looking provides it (the quote editor, the
 * template editor); a menu without a provider draws no door.
 */
export type KitColorDoor = { href: string } | { refused: string }
export const KitColorDoorContext = createContext<KitColorDoor | null>(null)
export const useKitColorDoor = () => useContext(KitColorDoorContext)

/** The menu row. `onPick` closes the menu it sits in before the page moves. */
export function KitColorDoorItem({ onPick }: { onPick?: () => void }) {
  const door = useKitColorDoor()
  const router = useRouter()
  if (!door) return null
  const refused = 'refused' in door ? door.refused : null
  return (
    <DropdownItem testId="add-kit-colour" disabled={!!refused} help={refused ?? undefined} onSelect={() => { onPick?.(); if ('href' in door) router.push(door.href) }}>
      <span className={styles.icon}><Icon name="add" size={20} /></span>{ADD_KIT_COLOR}
    </DropdownItem>
  )
}
