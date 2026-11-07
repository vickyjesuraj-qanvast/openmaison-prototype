import { homeShort, isExclusion, measuresOf, toUnit, valueOf, type HomeAreas } from '@/lib/areas/model'
import styles from './home-rooms.module.css'

/**
 * (UAT round 2026-11-01, wave B — item 2, his answer b: "the lead page shows the rooms read-only") The home's areas key in the lead's info column
 * (and a project's Project info — the same column, the same key, "for the site team"): "6 rooms · 776 ft²" — the page's line — then each room
 * with its measures in ft² (the lead's own unit), read-only. The rooms are worked in a quote's Home & areas, and the line says so.
 */
export function HomeRooms({ home, where = true }: { home: HomeAreas; /** (Cut 9 2026-11-07 — G1) off inside that section itself */ where?: boolean }) {
  const ms = measuresOf(home.shape)
  return (
    <span className={styles.home} data-testid="info-home-areas">
      <span className={styles.total}>{homeShort(home.rooms)}</span>
      <ul className={styles.rooms}>
        {home.rooms.map((r) => {
          const parts = ms.map((m) => { const v = valueOf(r, m.key, home.shape); return v === null ? null : `${m.name} ${isExclusion(m) ? '−\u00a0' : ''}${Math.round(toUnit(v, 'ft2')).toLocaleString('en-SG')}\u00a0ft²` }).filter(Boolean)   // (Dane, 2026-11-06) Floor / Wall after exclusions; an exclusion with its minus; (Cut 9) a measure of its own, none   // whole ft², the lead's own unit ("776 ft²")
          return (
            <li key={r.id} className={styles.room}>
              <span className={styles.name}>{r.name}{r.level ? ` · ${r.level}` : ''}</span>
              {parts.length ? <span className={styles.figures}>{parts.join(' · ')}</span> : null}
            </li>
          )
        })}
      </ul>
      {where ? <span className={styles.where}>Changed in a quote’s Measurements section</span> : null}
    </span>
  )
}
