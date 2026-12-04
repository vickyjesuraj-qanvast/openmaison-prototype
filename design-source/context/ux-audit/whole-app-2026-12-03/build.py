#!/usr/bin/env python3
"""Builds the audit's review page: site/index.html + site/shots/** (resized). Run: python3 -I build.py"""
import json, glob, os, re, subprocess, runpy, html, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.dirname(HERE)
SITE = os.path.join(HERE, 'site')
C = runpy.run_path(os.path.join(HERE, 'content.py'))
AREAS, ASKS, FOUND, QUICK, MOVES = C['AREAS'], C['ASKS'], C['FOUNDATIONS'], C['QUICK_WINS'], C['MOVES']
ORDER = ['SH', 'LD', 'DOC', 'PRJ', 'ST', 'CODE']
SEV = {'blocker': 0, 'major': 1, 'minor': 2, 'polish': 3}

# ── findings ──
F = []
for lane in ORDER:
    p = os.path.join(AUD, 'findings', f'{lane}.json')
    if not os.path.exists(p): continue
    for x in json.load(open(p)):
        x['lane'] = lane
        x['shots'] = [s.split('/shots/')[-1] for s in (x.get('shots') or []) if '/shots/' in s or s.count('/') == 1]
        F.append(x)
ask_of = {}
for a in ASKS:
    for fid in a['closes']: ask_of.setdefault(fid, a['id'])
for x in F: x['ask'] = ask_of.get(x['id'])
F.sort(key=lambda x: (SEV.get(x['severity'], 9), ORDER.index(x['lane']), x['id']))

# ── shots: every one a finding or an ask names, resized ──
need = set(s for x in F for s in x['shots']) | set(s for a in ASKS for s in a['shots'])
os.makedirs(os.path.join(SITE, 'shots'), exist_ok=True)
have = set()
for s in sorted(need):
    src = os.path.join(AUD, 'shots', s); dst = os.path.join(SITE, 'shots', s)
    if not os.path.exists(src): continue
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if not os.path.exists(dst):
        subprocess.run(['sips', '-Z', '1200', '-s', 'format', 'jpeg', '-s', 'formatOptions', '58', src, '--out', dst], capture_output=True)
    have.add(s)
for x in F: x['shots'] = [s for s in x['shots'] if s in have]
for a in ASKS: a['shots'] = [s for s in a['shots'] if s in have]

keep = ['id', 'lane', 'module', 'surface', 'widths', 'studio', 'role', 'category', 'severity', 'title', 'what', 'why', 'fix', 'rule', 'decided', 'shots', 'code', 'ask']
data = {'findings': [{k: x.get(k) for k in keep} for x in F], 'areas': AREAS, 'order': ORDER,
        'asks': [{'id': a['id'], 'title': a['title']} for a in ASKS]}

counts = {s: sum(1 for x in F if x['severity'] == s) for s in SEV}
by_lane = {l: sum(1 for x in F if x['lane'] == l) for l in ORDER}
N = len(F)

def esc(s): return html.escape(str(s), quote=True)
def pick(id_):  # the mark control, filled by the script
    return f'<div class="pick" data-pick="{esc(id_)}"></div>'
def chips(ids): return ' '.join(f'<a class="fid" href="#f-{esc(i)}" data-open="{esc(i)}">{esc(i)}</a>' for i in ids)

# ── mini mocks (static HTML) ──
MOCKS = {
 'bell': '''<div class="mk mk-bell" aria-label="Proposed notifications panel">
  <div class="mk-rail"></div>
  <div class="mk-panel">
   <div class="mk-head"><b>Notifications</b><span class="mk-icons"><i>✓</i><i>⚙</i><i>✕</i></span></div>
   <div class="mk-chips"><span class="on">All · 45</span><span class="wait">Waiting on you · 9</span><span class="due">Due · 10</span><span>Mentions · 2</span><span>Leads</span><span>Projects</span><span>Money</span></div>
   <div class="mk-band">Waiting on you · 9</div>
   <div class="mk-row"><span class="dot wait"></span><div><b>OM-10010 waits for your approval</b><small>Sarah Chua · S$ 4,950 · waiting 2 days</small></div><em>Approve</em></div>
   <div class="mk-row"><span class="dot wait"></span><div><b>Bill KC-1009 to approve</b><small>Kallang Co-Work · S$ 2,180</small></div><em>Approve</em></div>
   <div class="mk-sub">Earlier</div>
   <div class="mk-row"><span class="dot"></span><div><b>New lead: Priya Nair</b><small>From the website · 9:40 AM</small></div></div>
   <div class="mk-row"><span class="dot"></span><div><b>Vivien Lee confirmed OM-10007</b><small>Yesterday</small></div></div>
   <div class="mk-end">Also by email and WhatsApp · Notification settings</div>
  </div></div>''',
 'settings': '''<div class="mk mk-set" aria-label="Proposed Settings list head">
  <div class="mk-cols">
   <div class="mk-list"><div class="mk-h"><b>Settings</b><i class="mk-btn">⌕</i></div><div class="mk-li on">Profile</div><div class="mk-li">Members</div><div class="mk-li">Roles &amp; access</div><div class="mk-li">Menu</div><div class="mk-li">Lead stages</div></div>
   <div class="mk-main"><div class="mk-h"><b>Profile</b><span class="mk-act">Save</span></div><div class="mk-body"><span></span><span></span><span class="s"></span></div></div>
  </div>
  <div class="mk-rule-note">One 1 px rule at y 75 runs across both heads · both heads 68 high</div>
  <div class="mk-cols open"><div class="mk-list"><div class="mk-h"><span class="mk-field">⌕ <b>memb</b>|</span><i class="mk-x">✕</i></div><div class="mk-li on"><mark>Memb</mark>ers</div><div class="mk-li">Roles &amp; access <small>· invite <mark>memb</mark>ers</small></div></div><div class="mk-main"><div class="mk-h"><b>Members</b></div></div></div>
 </div>''',
 'approval': '''<div class="mk mk-appr" aria-label="Proposed approval mark">
  <div class="mk-spec"><span class="tag wait-fill">◉ Waiting for you</span><em>Approve</em><small>you can approve it</small></div>
  <div class="mk-spec"><span class="tag wait-line">◉ Waiting for Dane</span><small>you sent it, or can’t approve it</small></div>
  <div class="mk-bar"><span>◉ <b>Sarah Chua</b> sent this quote for approval 2 days ago. “Please check the margin”</span><span class="mk-bar-act"><i>Request changes</i><b>Approve</b></span></div>
  <div class="mk-group"><div class="mk-gh">Approvals · 3 <small>never folds</small></div><div class="mk-gr"><span class="tag wait-fill">◉ Waiting for you</span> OM-10010 · Audit-Doc Tan <em>Approve</em></div><div class="mk-gr"><span class="tag wait-fill">◉ Waiting for you</span> VO-2 · Ryan D’Souza <em>Approve</em></div></div>
 </div>''',
 'scroll': '''<div class="mk mk-scroll" aria-label="Foot shadow while scrolling and at the end">
  <div class="mk-box"><div class="mk-cap">Scrolling — more below</div><div class="mk-lines"><span></span><span></span><span></span><span></span><span></span></div><div class="mk-foot shadow"><b>Save</b></div></div>
  <div class="mk-box"><div class="mk-cap">At the end — shadow lifts, 24 px of room</div><div class="mk-lines end"><span></span><span></span><span></span><i>24 px</i></div><div class="mk-foot"><b>Save</b></div></div>
 </div>''',
 'vo': '''<div class="mk mk-vo" aria-label="Variation order from a signed quote">
  <div class="mk-q"><div><b>OM-10010</b> · Benjamin Han<small>Signed 27 Sep · S$ 5,396</small></div><span class="tag ok">Signed</span><span class="mk-kebab">⋮</span>
   <div class="mk-menu"><div>Preview</div><div>Duplicate</div><div>Revise<small>Reopens the whole quote; Benjamin signs it again</small></div><div class="hi">Variation order<small>A change to what Benjamin signed; he approves just the change</small></div></div></div>
  <div class="mk-vorow"><span class="mk-l"></span><b>VO-1</b> · a change to OM-10010 · +S$ 1,134<span class="tag blue">With client</span></div>
  <div class="mk-flow"><span>Benjamin approves on his link</span><span>Contract S$ 6,529</span><span>Later: Won → the project</span><span>VO-1 joins it · next is VO-2</span></div>
 </div>''',
}

# ── the page ──
def ask_card(a, i):
    today = ''.join(f'<li>{t}</li>' for t in a['today'])
    rec = ''.join(f'<li>{t}</li>' for t in a['recommend'])
    shots = ''.join(f'<button class="shot" data-src="shots/{esc(s)}"><img loading="lazy" src="shots/{esc(s)}" alt="Today: {esc(a["title"])}"></button>' for s in a['shots'])
    return f'''<article class="ask" id="{esc(a['id'])}">
 <header><span class="ask-n">{chr(65+i)}</span><div><span class="ask-tag">{esc(a['tag'])}</span><h3>{esc(a['title'])}</h3></div>{pick(a['id'])}</header>
 <div class="ask-grid">
  <div class="ask-today"><h4>Today</h4><ul>{today}</ul><div class="shots">{shots}</div></div>
  <div class="ask-rec"><h4>Recommended</h4><ul>{rec}</ul>{MOCKS.get(a['mock'], '')}<p class="note">{a['note']}</p><p class="closes">Closes {chips(a['closes'])}</p></div>
 </div></article>'''

asks_html = ''.join(ask_card(a, i) for i, a in enumerate(ASKS))
found_html = ''.join(f'''<div class="fd" id="{esc(f['id'])}"><div class="fd-h"><span class="fd-n">{esc(f['id'])}</span><h3>{esc(f['title'])}</h3>{pick(f['id'])}</div><p>{f['line']}</p><p class="muted">{f['detail']}</p><p class="closes">Closes {chips(f['closes'])}</p></div>''' for f in FOUND)
quick_html = ''.join(f'<li><span class="qw">{esc(k)}</span><span>{v}</span></li>' for k, v in QUICK)
def area_block(l):
    mv = MOVES.get(l) or []
    if not mv: return ''
    rows = ''.join(f'''<div class="mv" id="{esc(i)}"><div class="mv-h"><b>{esc(t)}</b>{'<span class="mock">changes the mock</span>' if m else ''}{pick(i)}</div><p>{d}</p></div>''' for i, t, d, m in mv)
    return f'''<section class="area" id="area-{l}"><div class="area-h"><h3>{esc(AREAS[l]['name'])}</h3><span class="muted">{esc(AREAS[l]['holds'])} · {by_lane.get(l,0)} findings</span><button class="link" data-area="{l}">See its findings</button></div>{rows}</section>'''
areas_html = ''.join(area_block(l) for l in ORDER)

tpl = open(os.path.join(HERE, 'page.html')).read()
out = (tpl.replace('{{N}}', str(N)).replace('{{BLOCKER}}', str(counts['blocker'])).replace('{{MAJOR}}', str(counts['major']))
          .replace('{{MINOR}}', str(counts['minor'])).replace('{{POLISH}}', str(counts['polish']))
          .replace('{{ASKS}}', asks_html).replace('{{FOUND}}', found_html).replace('{{QUICK}}', quick_html).replace('{{AREAS}}', areas_html)
          .replace('{{DATA}}', json.dumps(data, ensure_ascii=False).replace('<', '\\u003c')))
open(os.path.join(SITE, 'index.html'), 'w').write(out)
size = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(SITE) for f in fs)
print(f'{N} findings · {counts} · shots {len(have)} · site {size/1e6:.1f} MB')
