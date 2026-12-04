import { money2 } from '@/lib/quotes/math'

/**
 * (round 19, ST-19 — REG-8332) One money voice on Finance's lists: a row, a card, a tile and a line under a list say "S$ 4,888.00" — the house space
 * of `moneyCard` ("S$ 5,530" on Needs your attention), REG-1388's cents kept — so a bill reads as one figure on every tab. Documents (a PO's paper, a credit
 * note's, a vendor's link) keep `money2`'s own "S$4,888.00".
 */
export const money2s = (minor: number): string => money2(minor).replace('S$', 'S$ ')
