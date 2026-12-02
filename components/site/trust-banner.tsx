import { Container, Display, Lede, Section } from './primitives'
import { Reveal } from './reveal'
import s from './site.module.css'
import t from './trust-banner.module.css'

/*
 * (pending modules S35 — 1.0's trust-banner.tsx) "Built by the team behind Qanvast": the lineage, Qanvast's track record and the studios' logo
 * wall (a slow marquee, still with reduced motion). ONE implementation for the home page and Story, as 1.0 kept it. Each logo carries its own
 * height (1.0 normalised them by area, not by height — a tall lockup and an ultra-wide wordmark read the same size).
 */
const LOGOS = [
  /* (the sales demo 2026-11-30, REG-7473 — Vicky: "replace all eleven logos with random studios") the wall holds eleven INVENTED studios, each a drawn
     wordmark — no real studio stands on the prototype's site. Placeholders: the developers put consenting studios' logos here before the site is public. */
  { name: 'Meranti Studio', src: 'meranti-studio', h: 40 }, { name: 'Loft & Lumen', src: 'loft-and-lumen', h: 26 }, { name: 'Kiln & Timber', src: 'kiln-and-timber', h: 32 },
  { name: 'Atelier Senja', src: 'atelier-senja', h: 42 }, { name: 'Northbeam Interiors', src: 'northbeam-interiors', h: 28 }, { name: 'Studio Halia', src: 'studio-halia', h: 38 },
  { name: 'Plumb Line Design', src: 'plumb-line-design', h: 32 }, { name: 'Rumah Nine', src: 'rumah-nine', h: 38 }, { name: 'Tidewood', src: 'tidewood', h: 26 },
  { name: 'Open Grain Co.', src: 'open-grain', h: 34 }, { name: 'Sixth Storey', src: 'sixth-storey', h: 32 },
] as const
const FIGURES = [{ value: '10+', label: 'years in interior design' }, { value: '3M+', label: 'homeowners connected' }, { value: '500+', label: 'studios on the platform' }] as const

function Logo({ l, hidden = false }: { l: (typeof LOGOS)[number]; hidden?: boolean }) {
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img src={`/site/logos/${l.src}.svg`} alt={hidden ? '' : l.name} className={t.logo} style={{ height: l.h }} loading="lazy" />
}

export function TrustBanner({ surface = 'white' }: { surface?: 'white' | 'sunk' }) {
  return (
    <Section surface={surface} ruled="both" className={t.band} label="Built by the team behind Qanvast">
      <Container>
        <Reveal className={s.center}>
          <Display size="l" className={s.centerBlock}>
            <span className={t.noWrap}>Built by the team behind</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className={t.qanvast}><img src="/site/logos/qanvast.svg" alt="Qanvast" className={t.qanvastLogo} /></span>
          </Display>
          <Lede className={`${s.centerBlock} ${t.lede}`}>Asia’s largest interior design and renovation platform.</Lede>
        </Reveal>
        <Reveal delay={80} className={t.figures}>
          {FIGURES.map((f) => <div key={f.value} className={t.figure}><span className={t.value}>{f.value}</span><span className={s.label}>{f.label}</span></div>)}
        </Reveal>
        <Reveal delay={90} className={t.wall}>
          <div className={t.marquee} data-testid="trust-logos">
            <div className={t.track}>
              <div className={t.group}>{LOGOS.map((l) => <Logo key={l.src} l={l} />)}</div>
              <div className={t.group} aria-hidden>{LOGOS.map((l) => <Logo key={l.src} l={l} hidden />)}</div>
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  )
}
