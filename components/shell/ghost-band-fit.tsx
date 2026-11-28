/**
 * (Vicky's fixes 2026-11-26, F1 — round 12's "your call" 5, his "fix these") A ghost's band casts its mirrored shadow only below the width its
 * page's table needs — `fit`, the columns' floors and the band — never at a width where the page draws none (every list's default set fits 1440
 * now). A container query can't read a number from the page, so the rule is written for the width (React hoists and dedupes it by `href`):
 * inside `container`, an element marked `data-band-fit={fit}` gives its `data-ghost-band` cells the shadow while the container is narrower.
 */
export function GhostBandFit({ fit, container }: { fit: number; container: string }) {
  /* …and a ghost drawn on a real table's own rows (`data-ghost-band-after`: a library's list, whose frame is drawn as a scroller) loses the core's
     band shadow (a layered rule — this one is not) once the container holds the whole table */
  /* (the Projects polish 2026-11-26, D2) the page's band draws nothing at rest now (components/om/table-core.module.css) — its ghost casts no shadow
     at any width; only the core's own band on a real table's rows is quietened, as before */
  const css = `@media (hover: hover) and (min-width: 768px) { @container ${container} (min-width: ${fit}px) { [data-band-fit='${fit}'] [data-ghost-band-after]::after { box-shadow: none; } } }`
  return <style href={`om-ghost-band-${container}-${fit}`} precedence="default">{css}</style>
}
