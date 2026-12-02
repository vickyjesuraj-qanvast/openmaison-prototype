import { COLOR_KEYS, COLOR_LABEL, FONT_ROLES, FONT_ROLE_LABEL, type BrandOverrides } from './model'

/* (the sales demo 2026-12-02 — pm2-s17) Moved out of components/company/templates/brand-kit-view.tsx unchanged, so the Brand kit's ghost can be told the
   page's own sentence by its layout's seed (app/company/templates/brand/layout.tsx) — a server component never calls a 'use client' module's function. */
const listOf = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
/**
 * (Dane UAT · Figma 1517:11, keeps REG-554) What the previewed template sets for itself, so the kit's edits to it don't show on that page —
 * a template's brand is an override drawn over the kit (REG-487, `mergeBrand`). Names only what it overrides: its logo, which colours
 * (all six = "its own colours"), which type roles (all four = "its own fonts"). Null when it follows the kit throughout.
 */
export function ownBrandNote(name: string, o: BrandOverrides | undefined): string | null {
  if (!o) return null
  const colours = COLOR_KEYS.filter((k) => o.colors?.[k] !== undefined)
  const fonts = FONT_ROLES.filter((r) => Object.keys(o.fonts?.[r] ?? {}).length > 0)
  const parts = [
    o.logo !== undefined ? 'its own logo' : '',
    colours.length === COLOR_KEYS.length ? 'its own colours' : colours.length ? `its own ${listOf(colours.map((k) => COLOR_LABEL[k]))} ${colours.length === 1 ? 'colour' : 'colours'}` : '',
    fonts.length === FONT_ROLES.length ? 'its own fonts' : fonts.length ? `its own ${listOf(fonts.map((r) => FONT_ROLE_LABEL[r]))} ${fonts.length === 1 ? 'font' : 'fonts'}` : '',
  ].filter(Boolean)
  if (!parts.length) return null
  /* (the calm UI build 2026-10-27, the UI audit's 4-35) the preview draws the template in the kit now — its own settings cleared for the preview —
     so the note no longer admits a preview that doesn't move; it says, once and quietly, what the template keeps when it prints */
  return `When it prints, ${name} keeps ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}` : parts[0]}.`
}

