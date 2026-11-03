# Builds the questions page from questions.json + cards.json → site/index.html (+ img/)
import json, os, shutil, html, sys
Q = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(os.path.dirname(Q), 'proposal')
qs = json.load(open(f'{Q}/questions.json')); cards = json.load(open(f'{Q}/cards.json'))
site = f'{Q}/site'; os.makedirs(f'{site}/img', exist_ok=True)
e = lambda s: html.escape(str(s), quote=True)
AREA_ORDER = ['Quotes', 'Templates', 'Price book', 'Contracts', 'Money', 'Projects', 'Leads', 'Data', '3D planner', 'Dashboard', 'Shell', 'Settings', 'Company', 'Marketplace', 'Qanvast Ops', 'Website', 'Roles']
for c in cards.values():
    if c['img']: shutil.copy(f"{P}/site/{c['img']}", f"{site}/{c['img']}")

def card(n, q):
    c = cards[q['card']]
    letters = 'AB'
    opts = ''.join(f'''<button type="button" class="opt" role="radio" aria-checked="false" data-v="{letters[i]}"><span class="ol">{letters[i]}</span><span class="ot">{e(o)}</span>{'<span class="recb">Recommended</span>' if i == q['rec'] else ''}</button>''' for i, o in enumerate(q['opts']))
    pic = f'''<button type="button" class="pic" data-src="{e(c['img'])}" aria-label="See the card's picture larger"><img src="{e(c['img'])}" alt="{e(c['cap'])}" loading="lazy"></button>''' if c['img'] else ''
    return f'''<article class="q" id="{e(q['id'])}" data-id="{e(q['id'])}" data-rec="{letters[q['rec']]}" data-build="{'1' if q.get('build') else ''}">
  <div class="qhead"><span class="n">{n}</span><span class="area">{e(q['area'])}</span>{'<span class="bt">Builds something if you agree</span>' if q.get('build') else ''}</div>
  <div class="qbody">
    <div class="qtext">
      <h3>{e(q['q'])}</h3>
      <p class="from">From card <b>{e(c['title'])}</b> <code>{e(q['card'])}</code></p>
      <p class="now"><span class="lab">Built now</span>{e(q['now'])}</p>
      <p class="ask">{e(q['ask'])}</p>
    </div>
    {pic}
  </div>
  <div class="opts" role="radiogroup" aria-label="Your answer to question {n}">{opts}<button type="button" class="opt other" role="radio" aria-checked="false" data-v="other"><span class="ol">…</span><span class="ot">Something else (say what in the note)</span></button></div>
  <label class="note"><span>Note</span><textarea id="note-{e(q['id'])}" rows="1" placeholder="Optional: anything to add"></textarea></label>
  <span class="saved" aria-live="polite"></span>
</article>'''

groups = {}
for q in qs: groups.setdefault(q['area'], []).append(q)
body, nav, n = '', [], 0
for a in sorted(groups, key=lambda x: AREA_ORDER.index(x) if x in AREA_ORDER else 99):
    items = ''
    for q in groups[a]:
        n += 1; items += card(n, q)
    slug = a.lower().replace(' ', '-')
    nav.append(f'<a href="#{slug}">{e(a)} <span>{len(groups[a])}</span></a>')
    body += f'<section id="{slug}"><h2>{e(a)}</h2>{items}</section>'
builds = sum(1 for q in qs if q.get('build'))
tpl = open(f'{Q}/page.tpl.html').read()
out = (tpl.replace('<!--NAV-->', ''.join(nav)).replace('<!--BODY-->', body).replace('<!--N-->', str(len(qs))).replace('<!--BUILDS-->', str(builds)))
open(f'{site}/index.html', 'w').write(out)
print(len(qs), 'questions,', builds, 'that build;', len(out) // 1024, 'KB')
