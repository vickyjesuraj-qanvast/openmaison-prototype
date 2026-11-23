'use client'

import { createContext, useContext, type MouseEvent } from 'react'
import { Tooltip } from '@/components/om/tooltip'
import type { QuoteItem } from '@/lib/db/schema'
import type { PicturePlace } from '@/lib/templates/item-sections'
import { holdsPicture, pictureMarkWords } from '@/lib/quotes/section-picture'
import styles from './items-table.module.css'

/**
 * (Urban Home's sheet 2026-11-21 — UHD-154, Urban Home's row 518; Vicky: "go with your recommendations and build them") What the Items table and its
 * cards know about a section's one picture: where each top section's picture stands on the paper the quote prints through (the quote editor works it
 * out with the print's own `sections()` — `sectionPicturePlaces`), read by the mark beside the section's name and by the ⋮'s snackbars.
 */
export const SectionPicturesContext = createContext<Readonly<Record<string, PicturePlace>>>({})

/** A section's picture place; a section not in it (just added) reads as printing — the next render has it. */
export const usePicturePlace = (id: string): PicturePlace => useContext(SectionPicturesContext)[id] ?? 'prints'

/**
 * The section's picture beside its name while it holds one — a small square of the picture itself; the house tooltip says whether it prints
 * ("Prints its picture beside its lines", or what keeps it off the paper) on a hover, a keyboard stop or a finger's tap. A section without a
 * picture keeps its name's room (Dane UAT 6.11, g-photowell: no well on a section row). `inButton`: on the phone's card the name sits in the
 * card's press (a section folds on the tap), so the mark takes no tab stop there and its tap opens the bubble without folding the section.
 */
export function SectionPictureMark({ item, inButton = false }: { item: QuoteItem; inButton?: boolean }) {
  const place = usePicturePlace(item.id)
  if (!holdsPicture(item) || !item.thumb) return null
  const words = pictureMarkWords(place)
  const mark = (
    <Tooltip label={words} tap={inButton}>
      <span className={styles.sectionPicture} data-testid="section-picture-mark" data-prints={place === 'prints' || undefined} {...(inButton ? { 'aria-hidden': true } : { tabIndex: 0, role: 'img', 'aria-label': words })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.thumb} alt="" />
      </span>
    </Tooltip>
  )
  if (!inButton) return mark
  return <span className={styles.noteMarkHold} onClick={(e: MouseEvent) => e.stopPropagation()}>{mark}</span>
}
