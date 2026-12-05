'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { MetaChip } from '@/components/om/meta-chip'
import { Avatar } from '@/components/om/avatar'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { ColumnSettingsDrawer } from '@/components/om/column-settings'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { gridTemplateFor, useColumnLayout, useTableColumns, type TableColumn, type TableColumnDef } from '@/components/om/table-columns'
import { useColumnDrag } from '@/components/om/column-drag'
import { ChipRail } from '@/components/om/chip-rail'
import { Chips } from '@/components/om/chips'
import { StatTile, StatTiles } from '@/components/om/stat-tile'
import { useSnackbar } from '@/components/om/snackbar'
import { Button, SegmentedButton, SegmentedButtonItem } from '@/components/ds'
import { ExportDialog } from '@/components/leads/export-dialog'
import { useMaisonAi, type MaisonSuggestion } from '@/lib/maison-ai'
import { MOBILE, useMediaQuery } from '@/lib/breakpoint'
import { withFrom } from '@/lib/nav'
import { dayWords, durationWords, spanWords } from '@/lib/format'
import { money2 } from '@/lib/quotes/math'
import { BLANK } from '@/lib/leads/row-text'
import { buildTable, downloadBlob, type ExportFormat } from '@/lib/leads/export'
import { DEFAULT_RANGE, INSIGHTS_SHAPE, LEGS, MEDIANS_NOTE, RANGES, insightsReport, insightsSheet, periodLabel, periodWords, tatGrade, type MemberRow, type Period, type Range, type Span } from '@/lib/leads/tat'
import { customStart, filtersLine, narrowLeads, narrowTeam, readReportView, reportFilterCount, spanOf, writeReportView, type ReportFilters, type ReportView } from '@/lib/leads/report-view'   // (UAT round 2026-11-02, rows 597 · 608)
import { DateField } from '@/components/om/date-field'
import { FiltersModal } from '@/components/leads/filters-modal'
import { EMPTY_FILTERS } from '@/lib/leads/filters'
import { MSG } from '@/lib/forms'
import { setCountPref, setFlagPref } from '@/lib/prefs'
import type { InsightsData } from '@/lib/leads/insights'
import { LEAD_REPORTS, QUIET_DAYS, defaultGranularity, pctWords, readLeadReport, salesReport, salesSheet, type Granularity, type LeadReportKey, type SalesData } from '@/lib/leads/sales'
import { SalesReportBody } from '@/components/company/reports/sales-report'
import { RESPONSE_FOOT } from './insights-ghost'
import styles from './insights-view.module.css'
import { GateNotice } from '@/components/shell/access-gate'   // (the consistency round 2026-11-25 — REG-6381) one gate look
import { stageLabel } from '@/lib/leads/enums'   // (Vicky's pending calls 2026-11-25, R10-6) "On hold" on screen
import { sourceWords } from '@/lib/studios/partner-words'   // (round 18 lane F, REG-7980) the source in a non-partner studio's words
import { useScrollEdgesRef } from '@/components/om/scroll-edges'   // (round 19, F-1) the one edges hook

/*
 * (REG-611, parity Q-24 · R-01) Leads › Insights — 1.0's Performance view, no mock: built on 2.0's own pieces as the owner asked
 * (the L2 header, the Filters modal's chips, the X-Ray's tiles, the DS MetaChip, the listing's table model with Column settings).
 * Every number is derived per range in the browser from the facts the loader hands over (lib/leads/tat.ts). Owners and Admins;
 * anyone else meets the gate.
 */
const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`
/** (REG-1361) Where this page lives — what a link from it carries as `from`. */
const HERE = '/company/reports/leads'
/** (UAT round 2026-11-02, rows 597 · 608) the period's fifth chip, and the Filters' groups a report narrows by (invented copy: "Custom" is the
    listing's Dates chip's own word) */
export const CUSTOM_LABEL = 'Custom'
const REPORT_FILTER_GROUPS = ['assignees', 'sources', 'propertyTypes'] as const

const MEMBER_COLUMN_DEFS: readonly TableColumnDef[] = [
  { key: 'member', label: 'Member', track: 'minmax(220px, 220fr)', locked: true },
  { key: 'leads', label: 'Leads', track: 'minmax(96px, 96fr)' },
  /* (the calm UI build 2026-10-27 — 5-09, T-09) the heads in a studio owner's words — the keys (and so Column settings' memory) are unchanged */
  { key: 'outreach', label: 'Time to first contact', track: 'minmax(220px, 220fr)' },
  { key: 'won', label: 'First contact to Won', track: 'minmax(200px, 200fr)' },
  { key: 'wonCount', label: 'Won', track: 'minmax(88px, 88fr)' },
  { key: 'awaiting', label: 'Not contacted yet', track: 'minmax(180px, 180fr)' },   /* (REG-723) each floor holds its label with the listing's 16 + 24 of padding */
]
/** (the calm UI build 2026-10-27 — 5-09) a figure's average, said as a studio owner says it — the median is the figure ("usually") */
const onAverage = (ms: number | null) => `${durationWords(ms)} on average`

/** (REG-1361) Company › Reports › Leads — this body inside the Reports frame (components/company/reports/reports-workspace.tsx), which draws the
    header, the tab strip and the page's ghost. */
export function InsightsView({ data, sales = null, initialRange = DEFAULT_RANGE, initialReport = null }: { data: InsightsData | null; /** (pending modules S39) the address's `?range=` */ initialRange?: Range
  /** (pending modules S45A — H-UHD-1) the Sales report's facts — an Owner's or an Admin's; null for anyone else (they read Response time alone, no chips) */ sales?: SalesData | null
  /** (S45A) the address's `?report=` */ initialReport?: string | null }) {
  const [range, setRange] = useState<Range>(initialRange)   // (parity P-31 · Q-16) both reports open on 90 days — (pending modules S39) or on the address's range
  /* (UAT round 2026-11-02 — rows 597 · 608, Urban Home) the period's fifth chip, Custom — from one day to another — and Filters (members ·
     sources · property types) narrowing both reports, every section, Maison AI's answers and the Export; all of it in the address */
  const params = useSearchParams()
  const [opened] = useState<ReportView>(() => readReportView(params))
  const [custom, setCustom] = useState(opened.range === 'custom')
  const [start, setStart] = useState(opened.start)
  const [end, setEnd] = useState(opened.end)
  const [goodSpan, setGoodSpan] = useState<Span | null>(() => spanOf(opened.start, opened.end))
  const [filters, setFilters] = useState<ReportFilters>(opened.filters)
  const [filtersOpen, setFiltersOpen] = useState(false)
  /* the custom span shown: the two days picked, else the last good pair (an inverted pair waits — its field says why); none yet = the range */
  const period: Period = custom && goodSpan ? goodSpan : range
  const narrowed = reportFilterCount(filters) > 0
  /* (S45A) the tab's two reports — Response time (REG-611) and Sales (1.0's six) — as Reports › Finance picks its reports: chips, the address keeping the pick */
  const [kind, setKind] = useState<LeadReportKey>(sales ? readLeadReport(initialReport) : 'response')
  const [granularity, setGranularity] = useState<Granularity | null>(null)   // the flow's own pick, else the range's default
  const report = useMemo(() => (data ? insightsReport(narrowLeads(data.facts, filters), narrowTeam(data.team, filters), data.now, period) : null), [data, period, filters])
  const sold = useMemo(() => (sales && kind === 'sales' ? salesReport({ ...sales, facts: narrowLeads(sales.facts, filters), team: narrowTeam(sales.team, filters) }, period, granularity ?? defaultGranularity(period)) : null), [sales, kind, period, granularity, filters])
  /* (S45A) the report and the range ride in the address (Studio health's rule), so a reload and Back land on the same view — (rows 597 · 608)
     with the custom span and the Filters, in the listing's own keys */
  const viewOf = (o: Partial<{ range: Range; custom: boolean; start: string; end: string; filters: ReportFilters }> = {}): ReportView => {
    const c = o.custom ?? custom
    return { range: c ? 'custom' : o.range !== undefined ? o.range : range, start: o.start ?? start, end: o.end ?? end, filters: o.filters ?? filters }
  }
  const remember = (k: LeadReportKey, v: ReportView = viewOf()) => {
    try {
      const u = new URL(window.location.href)
      if (k === 'sales') u.searchParams.set('report', 'sales'); else u.searchParams.delete('report')
      u.search = writeReportView(v, u.searchParams)
      window.history.replaceState(window.history.state, '', u.toString())
    } catch { /* the address is a convenience */ }
  }
  const pickRange = (r: Range) => { setRange(r); setCustom(false); remember(kind, viewOf({ range: r, custom: false })) }
  /* Custom opens on the period on screen (its start to today), so the figures don't jump; the two fields move it */
  const first = useMemo(() => (data?.facts.length ? Math.min(...data.facts.map((f) => f.createdAt)) : null), [data])
  const pickCustom = () => {
    if (custom || !data) return
    const s0 = start && end && spanOf(start, end) ? { start, end } : customStart(range, data.now, first)
    setCustom(true); setStart(s0.start); setEnd(s0.end); setGoodSpan(spanOf(s0.start, s0.end))
    remember(kind, viewOf({ custom: true, start: s0.start, end: s0.end }))
  }
  const pickDay = (which: 'start' | 'end', v: string) => {
    const a = which === 'start' ? v : start, b = which === 'end' ? v : end
    if (which === 'start') setStart(v); else setEnd(v)
    const sp = spanOf(a, b)
    if (sp) setGoodSpan(sp)
    remember(kind, viewOf({ custom: true, start: a, end: b }))
  }
  const rangeBad = custom && !!start && !!end && !spanOf(start, end)
  const applyFilters = (f: typeof EMPTY_FILTERS) => {
    const next: ReportFilters = { members: f.assignees, sources: f.sources, propertyTypes: f.propertyTypes }
    /* (Dane's review 2026-12-05, a bug fix) the modal's live apply (REG-464) hands back what it already applied whenever `value` is a new object —
       and `value` is built afresh each render — so a filter set the same filters again, render after render (React's "maximum update depth";
       a warning until the report switch's toolbar made it a crash). The same filters apply nothing. */
    const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i])
    if (same(next.members, filters.members) && same(next.sources, filters.sources) && same(next.propertyTypes, filters.propertyTypes)) return
    setFilters(next); remember(kind, viewOf({ filters: next }))
  }
  const filterCount = reportFilterCount(filters)
  const filterLabel = filterCount ? `Filters (${filterCount} active)` : 'Filters'
  const nameOf = (id: string) => data?.team.find((m) => m.id === id)?.name ?? id
  const typesOnLeads = useMemo(() => [...new Set((data?.facts ?? []).map((f) => f.propertyType ?? '').filter(Boolean))], [data])
  /* (S45A · REG-708 · REG-817) the ghost's blocks next time: what Response time drew on the range it opens on */
  useEffect(() => {
    if (!report || period !== DEFAULT_RANGE || narrowed) return   // (rows 597 · 608) the ghost draws the page as it opens — never a narrowed one
    for (const { key } of LEGS) setFlagPref(INSIGHTS_SHAPE.delta(key), report.legs[key].delta !== null)
    setFlagPref(INSIGHTS_SHAPE.assign, report.awaitingAssignment > 0); setFlagPref(INSIGHTS_SHAPE.outreach, report.awaitingOutreach > 0)
    setCountPref(INSIGHTS_SHAPE.members, report.members.length)
  }, [report, period, narrowed])
  const pickReport = (k: LeadReportKey) => { setKind(k); remember(k) }
  const mobile = useMediaQuery(MOBILE)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const snackbar = useSnackbar()
  const columnPrefs = useTableColumns('insights-members', MEMBER_COLUMN_DEFS, mobile)
  /* (parity P-33 · Q-02, C-08) Maison AI answers from the report on screen — the Projects report's contract (lib/maison-ai.ts); they said
     "Coming soon" though the page held every number. Nothing metered (Q-30). Invented copy. */
  const ai = useMemo<MaisonSuggestion[]>(() => {
    if (!report || !data) return []
    const span = periodWords(period)
    const slow = report.members.filter((m) => m.outreachMedian !== null).sort((a, b) => b.outreachMedian! - a.outreachMedian!)
    return [
      { label: 'Who is slowest to make first contact?', answer: {
        title: slow.length ? `${slow[0]!.name} is slowest to first contact` : 'No first contact logged in this period',
        text: slow.length ? `The usual time from being given a lead to the first contact, per member, ${span}.` : 'Pick a longer period to look further back.',
        rows: slow.map((m) => ({ id: m.id, label: m.name, meta: `usually ${durationWords(m.outreachMedian)} · ${plural(m.outreachCount, 'lead')}` })) } },
      { label: 'Which leads have no member yet?', answer: {
        title: report.unassigned.length ? `${plural(report.unassigned.length, 'lead')} waiting for a member` : 'Every lead in this period has a member',
        text: report.unassigned.length ? 'Open one to assign a member.' : undefined,
        rows: report.unassigned.map((l) => ({ id: l.id, label: l.name, meta: `${stageLabel(l.stage)} · added ${spanWords(l.createdAt, data.now)} ago`, href: withFrom(`/leads/${l.id}`, HERE) })) } },
      { label: 'Summarise the turnaround', answer: {
        title: `Turnaround · ${span}`,
        text: `${plural(report.inRange, 'lead')} added in this period.`,
        rows: LEGS.map(({ key, label }) => { const s = report.legs[key]; return { id: key, label, meta: s.count ? `usually ${durationWords(s.median)} · ${onAverage(s.mean)} · ${plural(s.count, 'lead')}` : 'None yet' } }) } },
    ]
  }, [report, data, period])
  const salesQuery = writeReportView(viewOf(), 'report=sales')
  /* (S45A) Sales answers from its own report — who is quiet, where leads stop, which sources pay; each lead row opens the lead (invented copy) */
  const salesAi = useMemo<MaisonSuggestion[]>(() => {
    if (!sold) return []
    const span = periodWords(period)
    const here = `${HERE}?${salesQuery}`   // (rows 597 · 608) a lead opened from an answer comes back to this view
    const quiet = sold.quietest.filter((l) => l.days > QUIET_DAYS)
    return [
      { label: 'Which leads are going quiet?', answer: {
        title: quiet.length ? `${plural(quiet.length, 'lead')} with no contact for over ${QUIET_DAYS} days` : `No open lead has gone ${QUIET_DAYS} days without a contact`,
        text: quiet.length ? 'Open one to log a contact or move it on.' : sold.quietest.length ? 'The open leads, longest without a contact first.' : undefined,
        rows: (quiet.length ? quiet : sold.quietest).slice(0, 12).map((l) => ({ id: l.id, label: l.name, meta: `${stageLabel(l.stage)} · ${l.contacted ? `last contact ${dayWords(l.days)} ago` : `never contacted · added ${dayWords(l.days)} ago`}${l.members.length ? ` · ${l.members.join(', ')}` : ''}`, href: withFrom(`/leads/${l.id}`, here) })) } },
      { label: 'Where do leads stop?', answer: {
        title: sold.leak ? `Most leads stop before ${sold.leak.label}` : 'No drop between the steps yet',
        text: `Each step counts the leads added ${span} that reached at least that far.`,
        rows: sold.funnel.map((f) => ({ id: f.key, label: f.label, meta: `${f.leads} · ${pctWords(f.ofAll)} of leads`, share: sold.funnel[0]?.leads ? f.leads / sold.funnel[0].leads : 0 })) } },
      { label: 'Which sources win the most?', answer: {
        title: sold.sources[0]?.won ? `${sourceWords(sold.sources[0].source)} wins the most` : 'No source has won a lead in this range',
        text: `Won value before GST, leads added ${span}.`,
        rows: sold.sources.map((x) => ({ id: x.id, label: sourceWords(x.source), meta: `${x.won} of ${plural(x.leads, 'lead')} won${x.valueMinor ? ` · ${money2(x.valueMinor)}` : ''}` })) } },
    ]
  }, [sold, period, salesQuery])
  useMaisonAi(kind === 'sales' ? salesAi : ai)
  /* (parity Q-20) the house Export, as Finance's reports have it — the page's numbers as one sheet; (S45A) the report on screen */
  const download = (format: ExportFormat) => {
    const line = filtersLine(filters, nameOf)   // (row 608) the Export says what the Filters narrowed it to
    const slug = periodLabel(period).toLowerCase().replace(/[^a-z0-9]+/g, '-')
    if (sold) {
      const sheet = salesSheet(sold, line)
      return downloadBlob(buildTable(`Sales report — ${periodLabel(period)}`, sheet.head, sheet.body, format), `sales-report-${slug}.${format.toLowerCase()}`)
    }
    if (!report) return ''
    const sheet = insightsSheet(report, line)
    const name = `leads-report-${slug}.${format.toLowerCase()}`
    return downloadBlob(buildTable(`Leads report — ${periodLabel(period)}`, sheet.head, sheet.body, format), name)
  }
  const exportTitle = sold ? 'Sales report' : 'Leads report'

  return (
    <>
          {!data || !report ? (
            /* The gate (Q-41: Insights are Owners' and Admins'). Invented copy — (REG-1361) "Lead reports", the tab's own word. */
            /* (the consistency round 2026-11-25 — REG-6381, A4-02) the house gate's look, one outlined press home */
            <GateNotice testId="insights-gate" title="Lead reports are for Owners and Admins" help="Ask your studio’s owner for the turnaround numbers." />
          ) : (
            <>
              {/* (pending modules S45A — H-UHD-1) the tab's reports, picked as Reports › Finance picks its own — an Owner's and an Admin's (Marketing reads
                  Response time alone: no chips). (the restore 2026-10-31 — R-300 · R-298 · R-301) the report chips, then the range chips, and what the
                  range filters on with the count in it beside Export — as they were (the calm UI build had made them two pills, the line their tooltip) */}
              <div className={styles.bar}>
                {/* (Dane's review 2026-12-04, for Vicky) the report pick is the DS segmented button To-dos' All · Leads · Projects is, first in the range's row
                    (it was a row of chips above it); `leads-report-chips` stays its handle */}
                <span className={styles.barStart}>
                {sales ? (
                  <span className={styles.reportSwitch} data-testid="leads-report-chips">
                    <SegmentedButton aria-label="Report" selectedKeys={[kind]} onSelectionChange={(keys) => { const k = [...keys][0]; if (k === 'response' || k === 'sales') pickReport(k) }}>
                      {LEAD_REPORTS.map((r) => <SegmentedButtonItem key={r.key} id={r.key}>{r.label}</SegmentedButtonItem>)}
                    </SegmentedButton>
                  </span>
                ) : null}
                <ChipRail label="Range">
                  {/* (REG-614) The house chips (components/om/chips) — a radio group, as the Move stage window's ChoiceChips. */}
                  {/* (UAT round 2026-11-02, row 597) Custom, the fifth chip — from one day to another, the two fields under the bar */}
                  <Chips label="Range" testId="insights-range-chips" options={[...RANGES.map((r) => ({ value: r.key === null ? 'all' : String(r.key), label: r.label })), { value: 'custom', label: CUSTOM_LABEL }]}
                         value={custom ? 'custom' : range === null ? 'all' : String(range)} onChange={(v) => (v === 'custom' ? pickCustom() : pickRange(v === 'all' ? null : (Number(v) as Range)))} />
                </ChipRail>
                </span>
                <span className={styles.barEnd}>
                  <span className={styles.caption} data-testid="insights-range">Filtering on lead created date · {plural(report.inRange, 'lead')} in range</span>
                  {/* (UAT round 2026-11-02, row 608) the listing's Filters — Members · Source · Property type — its badge the groups in use */}
                  <span className={styles.filterWrap}>
                    <Tooltip label={filterLabel} shortcut="filters">
                      <IconButton icon="filter_list" label={filterLabel} onClick={() => setFiltersOpen(true)} selected={filterCount > 0} data-testid="insights-filters" data-kb="filters" data-kb-label="Filters" />
                    </Tooltip>
                    {filterCount > 0 ? <span className={styles.filterBadge} aria-hidden>{filterCount}</span> : null}
                  </span>
                  {/* (parity Q-20) the house Export — Finance's reports' button */}
                  <Button variant="secondary" appearance="outlined" iconStart={<Icon name="download" size={20} />} onPress={() => setExporting(true)} data-testid="insights-export">Export</Button>
                </span>
              </div>

              {custom ? (
                <div className={styles.custom} data-testid="insights-custom">
                  <DateField label="From date" value={start} today={new Date(data.now)} max={new Date(data.now)} error={rangeBad || undefined} onChange={(v) => pickDay('start', v)} />
                  <DateField label="To date" value={end} today={new Date(data.now)} max={new Date(data.now)} error={rangeBad ? MSG.dateRange : undefined} onChange={(v) => pickDay('end', v)} />
                </div>
              ) : null}

              {sold ? <SalesReportBody report={sold} range={period} narrowed={narrowed} onGranularity={setGranularity} /> : <>
              {/* The three legs: the median as the headline (robust to one long job), avg · count under it, the change vs the prior window —
                  (parity P-30) on the house tile row. */}
              <StatTiles className={styles.tiles} testId="insights-tiles">
                {LEGS.map(({ key, label }) => {
                  const s = report.legs[key]
                  const grade = key === 'outreach' ? tatGrade(s.median) : null
                  /* (the calm UI build 2026-10-27 — 5-09 · W-546) the figure is the usual time — (the restore 2026-10-31 — R-302) its average on the
                     tile's line again, as it was ("median · avg 52m"), in the calm build's words for it ("52 min on average") */
                  return (
                    <StatTile size="compact" key={key} testId={`tile-${key}`} label={label} value={durationWords(s.median)} grade={grade ?? undefined}
                              help={s.count ? `Usually · ${s.mean !== null ? `${onAverage(s.mean)} · ` : ''}${plural(s.count, 'lead')}` : 'None in this period yet'}>
                      {s.delta !== null ? (
                        <span className={styles.tileDelta}>
                          {/* A DECREASE is improving (1.0). */}
                          <MetaChip color={s.delta < 0 ? 'green' : 'red'} icon={s.delta < 0 ? 'arrow_downward' : 'arrow_upward'}>{`${Math.abs(s.delta)}% vs prior · ${s.delta < 0 ? 'improving' : 'slower'}`}</MetaChip>
                        </span>
                      ) : null}
                    </StatTile>
                  )
                })}
              </StatTiles>

              {report.awaitingAssignment > 0 || report.awaitingOutreach > 0 ? (
                <div className={styles.awaiting} data-testid="insights-awaiting">
                  {/* (the calm UI build 2026-10-27 — W-076 · W-087) */}
                  {report.awaitingAssignment > 0 ? <MetaChip color="yellow" icon="person_add">{`${plural(report.awaitingAssignment, 'lead')} waiting for a member`}</MetaChip> : null}
                  {report.awaitingOutreach > 0 ? <MetaChip color="yellow" icon="schedule">{`${report.awaitingOutreach} not contacted yet`}</MetaChip> : null}
                </div>
              ) : null}

              {/* (the calm UI build 2026-10-27 — 5-41 · W-036 · W-299) "Member", the house word; the help in plain words */}
              <section className={styles.section} aria-label="By member">
                <div className={styles.sectionHead}>
                  <div>
                    <span className={styles.sectionTitle}>By member</span>
                    <span className={styles.sectionHelp}>Counted for whoever logged the first contact</span>
                  </div>
                  {mobile ? null : (
                    <Tooltip label="Column settings">
                      <IconButton icon="tune" label="Column settings" onClick={() => setColumnsOpen(true)} />
                    </Tooltip>
                  )}
                </div>
                {report.members.length === 0 ? (
                  <p className={styles.empty}>No leads in this range.</p>
                ) : (
                  <MembersTable rows={report.members} columns={columnPrefs.columns} onReorder={columnPrefs.reorder} />
                )}
              </section>
              {/* (parity P-35 · C-13) the reports' one first sentence, then this page's own — (the restore 2026-10-31 — R-299) on the page again, as
                  it was (the calm UI build had folded it behind "How these are counted") */}
              <p className={styles.foot} data-testid="insights-foot">{`${MEDIANS_NOTE} ${RESPONSE_FOOT}`}</p>
              </>}
            </>
          )}
      <ColumnSettingsDrawer open={columnsOpen} onClose={() => setColumnsOpen(false)} pinning={{ max: 3 }} columns={columnPrefs.all} onSave={columnPrefs.save} onReset={columnPrefs.reset} />
      {data ? (
        /* (UAT round 2026-11-02, row 608) the Leads listing's own Filters, given the three groups a report narrows by — applied live (REG-464) */
        <FiltersModal open={filtersOpen} value={{ ...EMPTY_FILTERS, assignees: filters.members, sources: filters.sources, propertyTypes: filters.propertyTypes }}
                      team={data.team.map((m) => ({ id: m.id, name: m.name, color: m.color, role: m.role, isYou: false }))} sources={data.sources ?? []} propertyTypes={typesOnLeads}
                      now={data.now} withSort={false} only={REPORT_FILTER_GROUPS} resultCount={report?.inRange} onApply={applyFilters} onClose={() => setFiltersOpen(false)} />
      ) : null}
      <ExportDialog open={exporting} title={`Export ${exportTitle}`} onClose={() => setExporting(false)} download={(format) => download(format)}
                    onDone={(name, format) => snackbar({ message: `Exported ${exportTitle} as ${format} · ${name}` })} />
    </>
  )
}

/** The By member table — the Qanvast Ops table's structure (frozen Member, resizable and draggable heads, Column settings). */
function MembersTable({ rows, columns, onReorder }: { rows: MemberRow[]; columns: readonly TableColumn[]; onReorder: (keys: string[]) => void }) {
  const colWidths = useColumnWidths('insights-members')
  const tracks = gridTemplateFor(columns, colWidths)
  const edgesRef = useScrollEdgesRef({ axis: 'x' })   // (round 19, F-1)
  const headRow = useRef<HTMLDivElement>(null)
  const L0 = useColumnLayout(columns, headRow)
  const D = useColumnDrag(columns, onReorder)
  const L = { ...L0, style: (key: string) => ({ ...L0.style(key), ...D.style(key) }) }   /* (REG-614) every cell rides the drag's transform, so the whole column travels — the Items grid's rule (REG-572) */
  /* (REG-727) On a phone each row is a card and every line after the member names itself with its column's head ("Won · 3"). */
  const labelOf = (key: string) => { const c = columns.find((x) => x.key === key); return c && !c.locked ? c.label : undefined }
  const cell = (key: string, node: React.ReactNode) => (
    <div key={key} className={`${styles.cell} ${L.pinned(key) ? styles.pin : ''}`} role="cell" data-col={key} data-label={labelOf(key)} data-pin-edge={L.edge(key) || undefined} style={L.style(key)}>{node}</div>
  )
  const render = (r: MemberRow, key: string) => {
    switch (key) {
      case 'member': return cell(key, <span className={styles.memberCell}><Avatar name={r.name} color={r.color} size={36} tooltip={false} /><span className={styles.memberText}><span className={styles.memberName}>{r.name}</span><span className={styles.memberRole}>{r.role}</span></span></span>)
      case 'leads': return cell(key, <span className={styles.num}>{r.leads}</span>)
      /* (parity P-35 · C-11) a figure's second line spells "median" as the tiles do, and an empty figure is the house "--" with no line under
         it (it read "— / med") */
      /* (the calm UI build 2026-10-27 — 5-09) the usual time, its average under it in words */
      case 'outreach': return cell(key, <span className={styles.stat}><span className={styles.statValue} data-grade={tatGrade(r.outreachMedian) ?? undefined}>{durationWords(r.outreachMedian)}</span>{r.outreachMedian !== null ? <span className={styles.statHelp}>{onAverage(r.outreachMean)}</span> : null}</span>)
      case 'won': return cell(key, <span className={styles.stat}><span className={styles.statValue}>{durationWords(r.wonMedian)}</span>{r.wonMedian !== null ? <span className={styles.statHelp}>{onAverage(r.wonMean)}</span> : null}</span>)
      case 'wonCount': return cell(key, <span className={styles.num}>{r.won}</span>)
      case 'awaiting': return cell(key, r.awaitingOutreach > 0 ? <MetaChip color="yellow">{String(r.awaitingOutreach)}</MetaChip> : <span className={styles.num}>{BLANK}</span>)
      default: return cell(key, null)
    }
  }
  return (
    <div className={styles.card} role="table" data-drag-root="" aria-label="By member" data-testid="insights-members" data-cols="insights-members" ref={edgesRef} style={{ '--tracks': tracks } as React.CSSProperties}>
      <div ref={headRow} className={styles.head} role="row">
        {columns.map((c) => (
          <div key={c.key} className={`${styles.hCell} ${c.pinned ? styles.pin : ''}`} role="columnheader" data-col={c.key} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)} {...D.head(c.key)}>
            <span className={styles.hLabel}>{c.label}</span>
            <ColumnResizer table="insights-members" column={c.key} label={c.label} min={c.key === 'member' ? 160 : 72} />
          </div>
        ))}
      </div>
      {rows.map((r) => (
        <div key={r.id} className={styles.row} role="row" data-testid="insights-member-row">
          {columns.map((c) => render(r, c.key))}
        </div>
      ))}
    </div>
  )
}
