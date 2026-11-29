'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type InputHTMLAttributes } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { SavePair } from '@/components/om/save-bar'
import { IconButton } from '@/components/om/icon-button'
import { TextField } from '@/components/om/text-field'
import { Tooltip } from '@/components/om/tooltip'
import { useSnackbar } from '@/components/om/snackbar'
import { CompanyShell, templateTabs } from '../company-shell'
import { BrandKitGhost } from '@/components/company/company-ghosts'
import { TemplateThumb } from '@/components/templates/render/document'
import { TemplatePreviewPages } from '@/components/templates/template-preview-dialog'
import { Dialog } from '@/components/om/dialog'
import { saveBrand } from '@/app/company/templates-actions'
import { reasonOf, settle } from './refusal'
import { couldnt } from '@/components/leads/tasks/use-run'
import { COLOR_KEYS, COLOR_LABEL, FONT_ROLES, FONT_ROLE_LABEL, OWN_COLORS_MAX, fontOptions, fontStack, type BrandKit, type BrandOverrides, type ColorKey, type FontFace, type FontRole, type OwnColor, type OwnColorKey, type TemplateDesign } from '@/lib/templates/model'
import { freeOwnSlot, OWN_NAME_MAX } from '@/lib/templates/brand'   // (pending calls 2026-11-03, v1-hex)
import { MSG } from '@/lib/forms'
import type { StudioFontsData } from '@/lib/company/studio-fonts'
import { StudioFontFaces } from '@/components/templates/render/studio-font-faces'
import { OwnFonts } from './brand-fonts'
import Link from 'next/link'
import { withFrom } from '@/lib/nav'
import type { BrandSetting } from '@/lib/templates/brand'
import { DEMO_BADGES, stampSvg } from '@/lib/templates/assets'
import type { DocData } from '@/lib/templates/data'
import { readFileAsDataUrl } from '@/lib/templates/files'
import { hexOf, hexTyped } from '@/lib/format'
import styles from '../profile-view.module.css'
import { ReadOnlyScope } from '@/components/om/read-only'
import { FoldPress } from '@/components/om/phone-fold'   // (the phone pass 2026-11-29 — REG-7390) the preview line's notes fold on a phone
import { ReadOnlyNote } from '@/components/company/read-only-note'
import { LeaveGuard } from '@/components/company/leave-guard'

const subscribeNoop = () => () => {}
const WEIGHTS: { label: string; value: 400 | 600 | 700 }[] = [{ label: 'Regular', value: 400 }, { label: 'Semibold', value: 600 }, { label: 'Bold', value: 700 }]

const listOf = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
/**
 * (Dane UAT · Figma 1517:11, keeps REG-554) What the previewed template sets for itself, so the kit's edits to it don't show on that page —
 * a template's brand is an override drawn over the kit (REG-487, `mergeBrand`). Names only what it overrides: its logo, which colours
 * (all six = "its own colours"), which type roles (all four = "its own fonts"). Null when it follows the kit throughout.
 */
function ownBrandNote(name: string, o: BrandOverrides | undefined): string | null {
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

/**
 * Company › Templates › Brand kit (REG-487 → REG-554, owner 2026-09-23: "inside the template is better"): the kit every
 * template starts from — logo, stamp, accreditation badges, the seven named colours, the four type roles — as the first tab
 * of Templates, beside the kinds that inherit it. The company details it prints stay under Company › Profile. Saved as
 * one record with them (`settings` key `brand`); the default template's first page on the right redraws as you edit.
 */
export function BrandKitView({ brand, previewDesign, previewName, sample, from, canRun = true, ownFonts = { fonts: [], uses: {} }, addColour = false }: { brand: BrandSetting; previewDesign: TemplateDesign | null; previewName: string | null; sample: DocData; from?: string; /** (REG-646, settings parity Q-07) */ canRun?: boolean; /** (pending modules S11) the studio's uploaded fonts */ ownFonts?: StudioFontsData
  /** (pending calls 2026-11-03 — card v1-hex) arrived from a menu's "Add a colour to the kit…": the new colour's dialog opens */ addColour?: boolean }) {
  const snackbar = useSnackbar()
  const [kit, setKit] = useState<BrandKit>(brand.kit)
  const [saved, setSaved] = useState<BrandKit>(brand.kit)
  /* (pending modules S11) the studio's own fonts: kept apart from the kit's draft (they save on upload, not with Save changes) and laid over it
     wherever the page draws type — the role boxes' lists, the samples, the preview */
  const [faces, setFaces] = useState<FontFace[]>(brand.kit.faces ?? [])
  const shownKit = useMemo<BrandKit>(() => ({ ...kit, faces }), [kit, faces])
  /* (v1-hex) arrived from "Add a colour to the kit…": the Colours card in view under its dialog */
  useEffect(() => { if (addColour) document.getElementById('colours')?.scrollIntoView({ block: 'start' }) }, [addColour])
  const [busy, setBusy] = useState(false)
  const details = brand.details
  const logoInput = useRef<HTMLInputElement>(null)
  const stampInput = useRef<HTMLInputElement>(null)
  const badgeInput = useRef<HTMLInputElement>(null)

  /* (UX audit S2) true when the kit landed — the leave guard's Save goes on only then */
  const save = async (): Promise<boolean> => {
    /* (F121) a colour box still holding a half-typed value says so rather than saving the colour it had before */
    const bad = Object.keys(colorDraft).filter((k) => !hexOf(colorDraft[k]!))
    if (bad.length) { setColorShown((d) => ({ ...d, ...Object.fromEntries(bad.map((k) => [k, true])) })); return false }
    setBusy(true)
    try { const { faces: _own, ...kitOnly } = kit; void _own; await settle(saveBrand({ kit: kitOnly }));   /* (REG-646) its own half only */ setSaved(kit); snackbar({ message: 'Brand kit saved' }); return true }   /* saveBrand revalidates the layout; a refresh here rendered twice */
    catch (e) { snackbar({ message: couldnt('save the brand kit', reasonOf(e)) }); return false }   /* (wave E, E7) a refusal answers { error: the rule } — said, never "saved" */
    finally { setBusy(false) }
  }
  const discard = () => { setKit(saved); setColorDraft({}); setColorShown({}) }
  const pick = async (input: HTMLInputElement | null, apply: (urls: string[]) => void, max = 1600) => {
    const files = Array.from(input?.files ?? [])
    if (input) input.value = ''
    if (!files.length) return
    apply(await Promise.all(files.map((f) => readFileAsDataUrl(f, max))))
  }
  /* Drafts for the typed fields: the kit only takes a valid value, the box keeps what was typed until then. (F121) A colour is typed as
     the house reads one (`hexTyped` drops what isn't hex; `hexOf` reads three or six digits), the same way as the Materials colour field;
     a half-typed colour stays in its box with its error once the box is left, rather than jumping back. */
  const [colorDraft, setColorDraft] = useState<Record<string, string>>({})
  const [colorShown, setColorShown] = useState<Record<string, boolean>>({})
  /* (audit 2026-09-26) a half-typed colour is an unsaved change — Discard clears it and Save shows the field's error */
  const dirty = JSON.stringify(kit) !== JSON.stringify(saved) || Object.keys(colorDraft).length > 0
  const setColour = (key: ColorKey, h: string) => {
    setKit((k) => ({ ...k, colors: { ...k.colors, [key]: h } }))
    setColorDraft((d) => { const n = { ...d }; delete n[key]; return n })
    setColorShown((d) => { const n = { ...d }; delete n[key]; return n })
  }
  /* (pending calls 2026-11-03 — card v1-hex, his "As recommended"; keeps REG-556) The studio's own named colours, up to six beside the seven:
     "+ Add a colour" names one and gives its hex ("Gold, #B8860B"); every kit colour menu then lists it by name, and a change here is followed by
     every line, word and template using it. Like the rest of the kit they save with Save changes; a remove takes Undo. In the Colours card each
     follows the seven — its swatch and hex as theirs, then Rename and Remove — and "+ Add a colour" stands under them; a seventh of the studio's
     own says why it can't (invented copy). (No comment inside that card's JSX: the lint reads `accept="image/*"` above it as a comment's start.) */
  const own = kit.own ?? []
  const [ownDialog, setOwnDialog] = useState<{ key: OwnColorKey | null; name: string; hex: string; tried: boolean } | null>(() => (addColour && canRun && freeOwnSlot(brand.kit) ? { key: null, name: '', hex: '', tried: false } : null))
  /* the dialog an arrival asks for opens once the page is live in the browser — the server's page never draws it (a hydration-safe flag, as the
     house date picker reads one) */
  const isClient = useSyncExternalStore(subscribeNoop, () => true, () => false)
  const ownHex = ownDialog ? hexOf(ownDialog.hex) : null
  const ownNameTaken = !!ownDialog && [...COLOR_KEYS.map((k) => COLOR_LABEL[k]), ...own.filter((c) => c.key !== ownDialog.key).map((c) => c.name)].some((n) => n.toLowerCase() === ownDialog.name.trim().toLowerCase())
  const saveOwn = () => {
    const d = ownDialog; if (!d) return
    if (!d.name.trim() || !ownHex || ownNameTaken) { setOwnDialog({ ...d, tried: true }); return }
    const name = d.name.trim().slice(0, OWN_NAME_MAX)
    if (d.key) setKit((k) => ({ ...k, own: (k.own ?? []).map((c) => (c.key === d.key ? { ...c, name, hex: ownHex } : c)) }))
    else { const slot = freeOwnSlot(kit); if (!slot) return; setKit((k) => ({ ...k, own: [...(k.own ?? []), { key: slot, name, hex: ownHex }] })) }
    setOwnDialog(null)
  }
  const removeOwn = (c: OwnColor) => {
    const before = kit.own ?? []
    setKit((k) => ({ ...k, own: (k.own ?? []).filter((x) => x.key !== c.key) }))
    snackbar({ message: `${c.name} removed from the kit`, actionLabel: 'Undo', onAction: () => setKit((k) => ({ ...k, own: before })) })   // (invented copy)
  }
  const setOwnHex = (key: OwnColorKey, h: string) => {
    setKit((k) => ({ ...k, own: (k.own ?? []).map((c) => (c.key === key ? { ...c, hex: h } : c)) }))
    setColorDraft((d) => { const n = { ...d }; delete n[key]; return n })
    setColorShown((d) => { const n = { ...d }; delete n[key]; return n })
  }
  const [sizeDraft, setSizeDraft] = useState<Record<string, string>>({})
  /* (Dane UAT 2.01 · 3.34) Preview: every page of the default template, large, drawn with the kit as it stands — saved or not. */
  const [previewOpen, setPreviewOpen] = useState(false)
  const [pageCount, setPageCount] = useState<number | null>(null)
  const previewData = useMemo(() => ({ ...sample, studio: details }), [sample, details])
  const ownNote = previewDesign && previewName ? ownBrandNote(previewName, previewDesign.brand) : null
  /* (the calm UI build 2026-10-27, the UI audit's 4-35) the default template drawn with the kit alone — its own brand settings cleared for the
     preview — so a colour, a font or the logo changed here moves the preview at once (the note below says what the template keeps on paper) */
  const kitDesign = useMemo<TemplateDesign | null>(() => (previewDesign ? { ...previewDesign, brand: {} } : null), [previewDesign])

  const [notesOpen, setNotesOpen] = useState(false)   // (REG-7390) the preview line's notes on a phone
  return (
    <CompanyShell title="Templates" tabs={templateTabs()} from={from} skeleton={<BrandKitGhost />} actions={!canRun ? null : <>
      {/* (the phone pass 2026-11-29 — REG-7389 · REG-7204) the pair as before at a desk; a phone's sticky save bar while there is something to save */}
      <SavePair dirty={dirty} busy={busy} onSave={() => { void save() }} onDiscard={discard} />
    </>}>
      {canRun ? null : <ReadOnlyNote />}
      <StudioFontFaces faces={faces} />
      {/* (UX audit S2) Unsaved edits are not lost to a move inside the app — a tab, the rail, a card — nor to a tab or a reload. */}
      <LeaveGuard dirty={dirty && canRun} what="the brand kit" onSave={save} onDiscard={discard} />
      <div className={styles.layout} data-testid="brand-kit">
        {/* (Dane UAT 2.01) The scope holds the kit's fields only: the preview and its Preview stay pressable for a member who may only read. */}
        <ReadOnlyScope readOnly={!canRun}>
        <div className={styles.form}>
          <p className={styles.lead}>Your logo, colours and fonts — every template uses them. A template can still differ on its own Brand tab.</p>   {/* (the calm UI build 2026-10-27, W-184) — (the restore 2026-10-31, R-235) its last sentence back */}
          {/* (the restore 2026-10-31, R-234) each card's helper under its head again, as before the calm build */}
          <section id="marks" className={styles.card} aria-labelledby="brand-marks">
            <div className={styles.cardHead}><h2 id="brand-marks" className={styles.cardTitle}>Logo and marks</h2><p className={styles.cardHelp}>The logo, the company stamp and the accreditation badges a template can place. PNG, JPG or SVG.</p></div>
            <div className={styles.marks}>
              <div className={styles.mark}>
                <span className={styles.markLabel}>Logo</span>
                <button type="button" className={styles.well} onClick={() => logoInput.current?.click()} aria-label="Change logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {kit.logo ? <img src={kit.logo} alt="" /> : <span className={styles.wellEmpty}><Icon name="add_photo_alternate" size={24} weight={300} />Add logo</span>}
                </button>
                <input ref={logoInput} type="file" accept="image/*" hidden onChange={() => { void pick(logoInput.current, ([u]) => setKit((k) => ({ ...k, logo: u ?? k.logo }))) }} />
                <div className={styles.markActions}>
                  <Button appearance="text" onPress={() => logoInput.current?.click()}>Upload</Button>
                  {kit.logo && kit.logo !== '/figma-assets/logo.svg' ? <Button appearance="text" onPress={() => setKit((k) => ({ ...k, logo: '/figma-assets/logo.svg' }))}>Reset</Button> : null}
                </div>
              </div>
              <div className={styles.mark}>
                <span className={styles.markLabel}>Stamp</span>
                <button type="button" className={styles.well} onClick={() => stampInput.current?.click()} aria-label="Change stamp">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={kit.stamp ?? stampSvg(details.name, details.uen)} alt="" />
                </button>
                <input ref={stampInput} type="file" accept="image/*" hidden onChange={() => { void pick(stampInput.current, ([u]) => setKit((k) => ({ ...k, stamp: u ?? k.stamp })), 800) }} />
                <div className={styles.markActions}>
                  <Button appearance="text" onPress={() => stampInput.current?.click()}>Upload</Button>
                  {kit.stamp ? <Button appearance="text" onPress={() => setKit((k) => ({ ...k, stamp: null }))}>Use generated</Button> : null}
                </div>
              </div>
              <div className={`${styles.mark} ${styles.markWide}`}>
                <span className={styles.markLabel}>Badges</span>
                <div className={styles.badges}>
                  {kit.badges.map((b, i) => (
                    <span key={i} className={styles.badge}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={b} alt="" />
                      <span className={styles.badgeRemove}><IconButton icon="close" label="Remove badge" size={24} variant="bare" iconSize={16} onClick={() => setKit((k) => ({ ...k, badges: k.badges.filter((_, j) => j !== i) }))} /></span>
                    </span>
                  ))}
                  <button type="button" className={styles.badgeAdd} onClick={() => badgeInput.current?.click()} aria-label="Add badge"><Icon name="add" size={20} weight={300} /></button>
                </div>
                <input ref={badgeInput} type="file" accept="image/*" multiple hidden onChange={() => { void pick(badgeInput.current, (urls) => setKit((k) => ({ ...k, badges: [...k.badges, ...urls] })), 400) }} />
                <div className={styles.markActions}>
                  <Button appearance="text" onPress={() => badgeInput.current?.click()}>Upload</Button>
                  {kit.badges.length === 0 ? <Button appearance="text" onPress={() => setKit((k) => ({ ...k, badges: DEMO_BADGES }))}>Use the demo badges</Button> : <Button appearance="text" onPress={() => setKit((k) => ({ ...k, badges: [] }))}>Clear</Button>}
                </div>
              </div>
            </div>
          </section>

          <section id="colours" className={styles.card} aria-labelledby="brand-colours">
            <div className={styles.cardHead}><h2 id="brand-colours" className={styles.cardTitle}>Colours</h2><p className={styles.cardHelp}>Seven named colours every template refers to by name, and your own — change one here and every template, line and text box that uses it follows.</p></div>
            <div className={styles.colours}>
              {COLOR_KEYS.map((key: ColorKey) => (
                <div key={key} className={styles.colour}>
                  <label className={styles.swatch} style={{ background: kit.colors[key] }}>
                    <input type="color" value={kit.colors[key]} aria-label={`${COLOR_LABEL[key]} colour`} onChange={(e) => setColour(key, e.target.value.toUpperCase())} />
                  </label>
                  <div className={styles.colourField}>
                    <TextField label={COLOR_LABEL[key]} value={colorDraft[key] ?? kit.colors[key]} maxLength={7}
                               error={colorShown[key] && colorDraft[key] !== undefined && !hexOf(colorDraft[key]!) ? 'Six hex digits, like #5500FF' : undefined}
                               onChange={(v) => {
                                 const t = hexTyped(v), h = hexOf(t)
                                 if (h && t.replace('#', '').length === 6) setColour(key, h)   // six digits land at once; three wait for the box to be left
                                 else setColorDraft((d) => ({ ...d, [key]: t }))
                               }}
                               onBlur={() => {
                                 const t = colorDraft[key]; if (t === undefined) return
                                 const h = hexOf(t)
                                 if (h) setColour(key, h)
                                 else setColorShown((d) => ({ ...d, [key]: true }))
                               }} />
                  </div>
                </div>
              ))}
              {own.map((c) => (
                <div key={c.key} className={styles.colour} data-testid="own-colour" data-key={c.key}>
                  <label className={styles.swatch} data-sw="" style={{ ['--sw' as string]: c.hex }}>
                    <input type="color" value={c.hex} aria-label={`${c.name} colour`} onChange={(e) => setOwnHex(c.key, e.target.value.toUpperCase())} />
                  </label>
                  <div className={styles.colourField}>
                    <TextField label={c.name} value={colorDraft[c.key] ?? c.hex} maxLength={7}
                               error={colorShown[c.key] && colorDraft[c.key] !== undefined && !hexOf(colorDraft[c.key]!) ? 'Six hex digits, like #5500FF' : undefined}
                               onChange={(v) => { const t = hexTyped(v), h = hexOf(t); if (h && t.replace('#', '').length === 6) setOwnHex(c.key, h); else setColorDraft((d) => ({ ...d, [c.key]: t })) }}
                               onBlur={() => { const t = colorDraft[c.key]; if (t === undefined) return; const h = hexOf(t); if (h) setOwnHex(c.key, h); else setColorShown((d) => ({ ...d, [c.key]: true })) }} />
                  </div>
                  {canRun ? <>
                    <Tooltip label={`Rename ${c.name}`}><IconButton icon="edit" label={`Rename ${c.name}`} size={36} variant="bare" iconSize={20} onClick={() => setOwnDialog({ key: c.key, name: c.name, hex: c.hex, tried: false })} /></Tooltip>
                    <Tooltip label={`Remove ${c.name}`}><IconButton icon="close" label={`Remove ${c.name}`} size={36} variant="bare" iconSize={20} onClick={() => removeOwn(c)} /></Tooltip>
                  </> : null}
                </div>
              ))}
            </div>
            {canRun ? (
              <div className={styles.ownAdd}>
                {own.length < OWN_COLORS_MAX
                  ? <Button appearance="text" iconStart={<Icon name="add" size={20} />} onPress={() => setOwnDialog({ key: null, name: '', hex: '', tried: false })} data-testid="add-own-colour">Add a colour</Button>
                  : <span className={styles.cardHelp} data-testid="own-colours-full">Six of your own is the most — remove one to add another.</span>}
              </div>
            ) : null}
          </section>

          <section id="type" className={styles.card} aria-labelledby="brand-type">
            <div className={styles.cardHead}><h2 id="brand-type" className={styles.cardTitle}>Fonts</h2><p className={styles.cardHelp}>Four roles a template’s text takes. Sizes are in points, as on paper.</p></div>
            <div className={styles.roles}>
              {FONT_ROLES.map((role: FontRole) => {
                const f = kit.fonts[role]
                const set = (patch: Partial<typeof f>) => setKit((k) => ({ ...k, fonts: { ...k.fonts, [role]: { ...k.fonts[role], ...patch } } }))
                return (
                  <div key={role} className={styles.role}>
                    <span className={styles.roleLabel}>{FONT_ROLE_LABEL[role]}</span>
                    <div className={styles.roleFamily}><TextField label="Font" value={f.family} mode="select" options={fontOptions({ faces }, f.family)} onChange={(v) => set({ family: v })} /></div>
                    <div className={styles.roleSize}><TextField label="Size" value={sizeDraft[role] ?? String(f.size)} numeric="digits" maxLength={3} onChange={(v) => { setSizeDraft((d) => ({ ...d, [role]: v })); const n = Number(v); if (n > 0) set({ size: n }) }} onBlur={() => setSizeDraft((d) => { const n = { ...d }; delete n[role]; return n })} /></div>
                    <div className={styles.roleWeight}><TextField label="Weight" value={WEIGHTS.find((w) => w.value === f.weight)?.label ?? 'Regular'} mode="select" options={WEIGHTS.map((w) => w.label)} onChange={(v) => set({ weight: WEIGHTS.find((w) => w.label === v)?.value ?? 400 })} /></div>
                    <span className={styles.roleSample} style={{ fontFamily: fontStack(f.family), fontWeight: f.weight, fontSize: Math.max(11, Math.min(22, f.size * 1.5)) }}>Aa</span>   {/* (pending modules S11) the face's own stack — the self-hosted file, or the studio's upload */}
                  </div>
                )
              })}
            </div>
            {/* (pending modules S11 — card held:quote-templates) the studio's own fonts, under the four roles that use them */}
            <OwnFonts fonts={ownFonts.fonts} uses={ownFonts.uses} canRun={canRun} onFaces={setFaces} />
          </section>

          {/* (pending modules S11 — card held:quote-templates, "Invoice and PO paper live in Settings › Finance, not Templates"; as recommended:
              their one home stays Settings › Finance, beside their numbers and money rules, and this is the door from where a studio looks for
              how its documents look) */}
          <Link href={`${withFrom('/settings?section=finance', '/company/templates/brand')}#invoice-paper`} className={styles.kitLink} data-testid="paper-door">
            <span className={styles.kitLinkIcon}><Icon name="receipt_long" size={24} weight={300} /></span>
            <span className={styles.kitLinkText}><span className={styles.kitLinkTitle}>Invoices, receipts and purchase orders</span><span className={styles.cardHelp}>They print with this kit’s logo and accent colour. Their own words — notes, terms, the acceptance block — are set in Settings › Finance rules.</span></span>
            <Icon name="chevron_right" size={24} weight={300} />
          </Link>
        </div>
        </ReadOnlyScope>
        {/* (the phone pass 2026-11-29 — REG-7390, rule 5) on a phone the line above the kit reads its label and Preview; its two notes (how it redraws,
            what the default template keeps of its own) wait behind More, so "Your logo, colours and fonts…" is the first words under the tabs */}
        <aside className={styles.preview} aria-label="Preview" data-testid="brand-kit-preview" data-fold={notesOpen ? 'open' : 'shut'}>
          <span className={styles.previewLabel}>{previewName ? `Default template · ${previewName}` : 'Sample quote'}</span>
          <div className={styles.previewPage}>
            {kitDesign ? <TemplateThumb design={kitDesign} brand={shownKit} data={previewData} width={276} /> : <span className={styles.cardHelp}>Publish a template to see it here.</span>}
          </div>
          {/* (Dane UAT 2.01 · 3.34) Every page, large — at every width; ≤1024 the first page steps out and this stays beside the label. */}
          {previewDesign ? <span className={styles.previewOpen}><Button appearance="text" iconStart={<Icon name="visibility" size={20} weight={300} />} onPress={() => setPreviewOpen(true)} data-testid="brand-kit-preview-open">Preview</Button></span> : null}
          <span className={styles.previewFold}><FoldPress open={notesOpen} onToggle={() => setNotesOpen((o) => !o)} /></span>
          <Tooltip label="The first page of the studio's default template, drawn with the kit as you edit it">
            {/* (Dane UAT · Figma 1517:11) the stamp is a mark a template places — Letter places none, Form does */}
            <span className={styles.previewHint}><Icon name="info" size={16} weight={300} /><span>Redraws as you edit. The stamp prints only where a template places it.</span></span>
          </Tooltip>
          {ownNote ? <p className={styles.previewNote} data-testid="brand-kit-own-note">{ownNote}</p> : null}
        </aside>
      </div>
      {previewDesign ? (
        <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} size="modal" width={1200} height="xl" title={previewName ?? 'Sample quote'}
                subtitle={`${previewDesign.page.paper}${pageCount ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : ''} · drawn with this brand kit and a sample quote`}>
          <TemplatePreviewPages paper={previewDesign.page.paper} design={kitDesign ?? previewDesign} brand={shownKit} sample={previewData} onPages={(n) => setPageCount((c) => (c === n ? c : n))} />
        </Dialog>
      ) : null}
      {/* (v1-hex) a colour of the studio's own: its name, as every menu will say it ("Gold text"), and its hex (invented copy) */}
      <Dialog open={isClient && !!ownDialog} onClose={() => setOwnDialog(null)} title={ownDialog?.key ? `Rename ${own.find((c) => c.key === ownDialog.key)?.name ?? 'the colour'}` : 'Add a colour'} size="form" width={400} portal
              footer={<><Button variant="secondary" appearance="outlined" onPress={() => setOwnDialog(null)}>Cancel</Button><Button onPress={saveOwn} data-testid="own-colour-save">{ownDialog?.key ? 'Save' : 'Add'}</Button></>}>
        {ownDialog ? (
          <div className={styles.ownForm}>
            <TextField label="Name" required autoFocus value={ownDialog.name} maxLength={OWN_NAME_MAX} onChange={(v) => setOwnDialog((d) => (d ? { ...d, name: v } : d))}
                       error={ownDialog.tried && !ownDialog.name.trim() ? MSG.required : ownDialog.tried && ownNameTaken ? 'The kit already has a colour by that name' : undefined}
                       helper={`Menus list it as “${ownDialog.name.trim() || 'Gold'} text”`} inputProps={{ 'data-testid': 'own-colour-name' } as InputHTMLAttributes<HTMLInputElement>} />
            <div className={styles.colour}>
              <label className={styles.swatch} data-sw="" style={{ ['--sw' as string]: ownHex ?? 'transparent' }}>
                <input type="color" value={ownHex ?? '#888888'} aria-label="Pick the colour" onChange={(e) => setOwnDialog((d) => (d ? { ...d, hex: e.target.value.toUpperCase() } : d))} />
              </label>
              <div className={styles.colourField}>
                <TextField label="Colour" required value={ownDialog.hex} maxLength={7} onChange={(v) => setOwnDialog((d) => (d ? { ...d, hex: hexTyped(v) } : d))}
                           error={ownDialog.tried && !ownHex ? 'Six hex digits, like #B8860B' : undefined} inputProps={{ 'data-testid': 'own-colour-hex' } as InputHTMLAttributes<HTMLInputElement>} />
              </div>
            </div>
          </div>
        ) : null}
      </Dialog>
    </CompanyShell>
  )
}
