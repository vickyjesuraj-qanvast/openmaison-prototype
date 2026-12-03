"""The UAT's sample files (REG-669) → public/uat-files/. Spreadsheets, CSV and PDFs here; images in gen_images.cjs."""
import csv, io, os, sys
from openpyxl import Workbook
from openpyxl.styles import Font

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

def tsv(block):
    return [line.split('\t') for line in block.strip('\n').split('\n')]

def xlsx(name, rows, text=False):
    wb = Workbook(); ws = wb.active; ws.title = 'Sheet1'
    for r, row in enumerate(rows, start=1):
        for c, v in enumerate(row, start=1):
            if v is None or v == '': continue
            if not text and r > 1:
                try: v = int(v) if str(v).lstrip('-').isdigit() else float(v)
                except ValueError: pass
            cell = ws.cell(row=r, column=c, value=v)
            if text: cell.number_format = '@'
            cell.font = Font(name='Arial', bold=(r == 1))
    for c in range(1, len(rows[0]) + 1):
        ws.column_dimensions[chr(64 + c)].width = max(12, min(48, max(len(str(r[c - 1])) if c - 1 < len(r) else 0 for r in rows) + 2))
    wb.save(os.path.join(OUT, name))

# ── spreadsheets ────────────────────────────────────────────────────────────────────────────────
xlsx('new-leads.xlsx', [
    ['Lead Name', 'Lead Phone Number', 'Lead Email', 'Lead Source', 'Property Type', 'Property Address', 'District', 'Estimated Budget (S$)', 'Key Collection', 'Condition', 'Remarks'],
    ['Aaron Goh', '91335520', 'aaron.goh@example.com', 'Instagram', 'HDB 5-Room', 'Blk 812 Woodlands Street 81', 'North', '72000', 'in 6 months', 'Resale', 'Wants an open kitchen and more storage.'],
    ['Priscilla Low', '82661047', 'priscilla.low@example.com', 'Facebook', 'Condo 3-bedder', 'The Florence Residences, Hougang', 'North East', '110000', 'Collected', 'New', 'Prefers weekend calls.'],
    ['Hakim Salleh', '93802215', 'hakim.salleh@example.com', 'Qanvast', 'BTO 4-Room', 'Tengah Plantation Loop', 'West', '55000', 'in 3 months', 'New', 'Qanvast enquiry, BTO keys in December.'],
    ['Gerald Tan', '98873012', 'gerald.tan@example.com', 'Referral', 'Executive Condo', 'North Gaia, Yishun', 'North', '120000', '', '', 'Asked again through a friend.'],
    ['', '90012233', '', 'Website', '', '', '', '', '', '', 'Enquiry form left the name blank.'],
], text=True)
xlsx('sophia-items-to-paste.xlsx', tsv('''Item	Description	Qty	Unit	Cost	Unit Price	Category	Room
Hacking of kitchen floor and wall tiles	Hack and cart away existing tiles	1	Lot	1400	1800	Hacking	Kitchen
Waterproofing to bathroom floors	3-coat membrane with upturn	2	Lot	260	350	Masonry	Bathrooms
Homogeneous floor tiles, supply and lay	600 × 600 mm, kitchen and yard	140	sqft	8	11	Masonry	Kitchen
Kitchen top and bottom cabinets	Laminate finish, soft-closing hinges	22	ft run	190	250	Carpentry	Kitchen
Quartz countertop	With sink and hob cut-outs	11	ft run	120	170	Carpentry	Kitchen
Full-height wardrobe	Swing doors, master bedroom	10	ft run	240	330	Carpentry	Master Bedroom
Lighting points	New points with wiring	16	point	45	65	Electrical	Whole unit
Painting, whole unit	Brightcoat Vinyl Matt, two coats	1	Lot	1300	1800	Painting	Whole unit'''))
xlsx('gerald-tan-old-quote.xlsx', tsv('''Trade	Item	Qty	Unit	Rate	Amount
Carpentry	Kitchen cabinets, top and bottom	24	ft run	260	6240
Carpentry	Full-height wardrobe, master bedroom	12	ft run	320	3840
Electrical	Lighting points	20	point	60	1200
Electrical	Power points	12	point	70	840
Painting	Painting, whole unit	1	Lot	2200	2200
Plumbing	Kitchen sink and washer points	2	point	280	560'''))
rival = tsv('''Item	Qty	Unit	Rate	Amount	Trade	Area
Hack existing kitchen floor and wall tiles	1	Lot	1500	1500	Hacking	Kitchen
Supply and lay homogeneous floor tiles	140	sqft	10	1400	Masonry	Kitchen
Kitchen top and bottom cabinets with Hingewell soft-closing hinges	22	ft run	230	5060	Carpentry	Kitchen
Laminate countertop	11	ft run	90	990	Carpentry	Kitchen
Full-height wardrobe, swing doors	10	ft run	180	1800	Carpentry	Master Bedroom
Lighting points	16	point	60	960	Electrical	Whole unit
Windhaven ceiling fan points	2	point	130	260	Electrical	Living
Painting to the entire unit, Evercoat	1	Lot	1500	1500	Painting	Whole unit
Design and 3D drawings	1	Lot	0	0	Design
Haulage and disposal of debris	1	Lot	0	0	Hacking	Whole unit''')
xlsx('rival-quote-urban-nest.xlsx', rival)

# ── CSV ─────────────────────────────────────────────────────────────────────────────────────────
with open(os.path.join(OUT, 'supplier-price-list.csv'), 'w', newline='', encoding='utf-8') as fh:
    fh.write('''Item,Kind,Description,Unit,Cost,Markup,Category,Vendor
"Shower screen, tempered glass",Purchase,"10 mm clear tempered glass, fixed panel with hinged door",set,650.00,250.00,Glass & Mirror,Glass Studio SG
"Vinyl flooring, supply and install",Purchase,5 mm SPC vinyl planks with underlay,sqft,5.80,1.50,Flooring,Underfoot Flooring
Feature wall wallpaper,Purchase,"Textured vinyl wallpaper, supply and hang",sqft,3.20,1.30,Painting,Wallpaper Hub
"Shower screen, tempered glass",Purchase,"10 mm clear tempered glass, fixed panel with hinged door",set,640.00,260.00,Glass & Mirror,Glass Studio SG
''')

# ── A WhatsApp chat export (S43B · F1-01: Auto Fill reads its words by rule — 5.11) ──────────────────────────────────────
with open(os.path.join(OUT, 'sophia-whatsapp-chat.txt'), 'w', encoding='utf-8') as fh:
    fh.write('''8/10/2026, 6:58 pm - Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.
8/10/2026, 7:02 pm - Dane: Hi Sophia, this is Dane from Demo Studio — thanks for your enquiry about your home.
8/10/2026, 7:15 pm - Sophia Wong: Hi Dane! We collect the keys next month. Could we meet at your showroom on Saturday 3pm?
8/10/2026, 7:16 pm - Dane: Saturday 3pm works — see you at the showroom then.
''')

# ── PDFs (a minimal writer: Helvetica, WinAnsi text, lines and rectangles) ─────────────────────────
def esc(s):
    out = []
    for ch in s.encode('cp1252'):
        c = chr(ch)
        if c in '()\\': out.append('\\' + c)
        elif ch > 126 or ch < 32: out.append('\\%03o' % ch)
        else: out.append(c)
    return ''.join(out)

class Page:
    def __init__(self): self.ops = []
    def text(self, x, y, s, size=11, bold=False):
        self.ops.append(f'BT /{"F2" if bold else "F1"} {size} Tf {x} {y} Td ({esc(s)}) Tj ET')
    def rect(self, x, y, w, h, width=1):
        self.ops.append(f'{width} w {x} {y} {w} {h} re S')
    def line(self, x1, y1, x2, y2, width=0.5):
        self.ops.append(f'{width} w {x1} {y1} m {x2} {y2} l S')

def write_pdf(name, pages, title):
    objs = []
    def add(b): objs.append(b); return len(objs)
    font1 = add(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
    font2 = add(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
    pages_id = len(objs) + 1 + 2 * len(pages)   # placeholder index computed below
    kids = []
    content_ids = []
    for p in pages:
        stream = '\n'.join(p.ops).encode('latin-1')
        cid = add(b'<< /Length %d >>\nstream\n' % len(stream) + stream + b'\nendstream')
        content_ids.append(cid)
    pages_id = len(objs) + len(pages) + 1
    for cid in content_ids:
        kids.append(add(f'<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 {font1} 0 R /F2 {font2} 0 R >> >> /Contents {cid} 0 R >>'.encode()))
    assert add(f'<< /Type /Pages /Kids [{" ".join(f"{k} 0 R" for k in kids)}] /Count {len(kids)} >>'.encode()) == pages_id
    info = add(f'<< /Title ({esc(title)}) /Producer (OpenMaison UAT) >>'.encode('latin-1'))
    cat = add(f'<< /Type /Catalog /Pages {pages_id} 0 R >>'.encode())
    buf = io.BytesIO(); buf.write(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
    offs = []
    for i, o in enumerate(objs, start=1):
        offs.append(buf.tell()); buf.write(f'{i} 0 obj\n'.encode() + o + b'\nendobj\n')
    x = buf.tell()
    buf.write(f'xref\n0 {len(objs) + 1}\n0000000000 65535 f \n'.encode())
    for o in offs: buf.write(f'{o:010d} 00000 n \n'.encode())
    buf.write(f'trailer\n<< /Size {len(objs) + 1} /Root {cat} 0 R /Info {info} 0 R >>\nstartxref\n{x}\n%%EOF\n'.encode())
    open(os.path.join(OUT, name), 'wb').write(buf.getvalue())

# Homematch lead sheet — exactly the lines the reader expects, nothing else on the page.
p = Page(); y = 780
for line in ['Homematch', 'Lead sheet exported 25 September 2026', '',
             'Name: Vanessa Ho', 'Phone: 9451 7730', 'Email: vanessa.ho@example.com', 'Property type: HDB 3-Room', 'Address: Blk 45 Lorong 5 Toa Payoh',
             'District: Central', 'Budget (S$): 38,000', 'Key collection: Collected', 'Remarks: Kitchen and two bathrooms only', '',
             'Name: Samuel Yeo', 'Phone: 8732 9014', 'Email: samuel.yeo@example.com', 'Property type: Condo 2-bedder', 'Address: Treasure at Tampines',
             'District: East', 'Budget (S$): 68,000', 'Key collection: in 6 months', 'Remarks: New launch, wants a warm modern look']:
    if line: p.text(56, y, line, size=14 if line == 'Homematch' else 11, bold=(line == 'Homematch'))
    y -= 22 if line == '' else 17
write_pdf('homematch-lead-sheet.pdf', [p], 'Homematch lead sheet')

# One client's enquiry (S42F — Fill from a document reads the picked file's own words): labelled lines, one lead, nothing else that reads as a
# name, a phone or an email. Its values match no demo lead, member or other UAT file.
p = Page(); y = 780
for line in ['Website enquiry', 'Sent from the studio website contact form', '',
             'Name: Rachel Ong', 'Mobile: 9634 2817', 'Email: rachel.ong@example.com', 'Source: Instagram', 'Property type: Condo 3-bedder',
             'Address: 12 Simei Street 3', 'District: East', 'Budget (S$): 85,000', 'Remarks: Wants a brighter kitchen and a study nook for two']:
    if line: p.text(56, y, line, size=14 if line == 'Website enquiry' else 11, bold=(line == 'Website enquiry'))
    y -= 22 if line == '' else 17
write_pdf('rachel-ong-enquiry.pdf', [p], 'Website enquiry — Rachel Ong')

# Sophia's floor plan — a sketch.
p = Page()
p.text(56, 780, 'Sophia Wong — 4-room HDB, Blk 201 Tampines Street 21 — floor plan (sample)', size=12, bold=True)
p.rect(80, 300, 440, 420, 2)
p.line(300, 300, 300, 560); p.line(80, 560, 520, 560); p.line(400, 560, 400, 720); p.line(300, 450, 520, 450)
for (x, y_, s) in [(150, 640, 'Living & Dining'), (420, 640, 'Master Bedroom'), (320, 500, 'Bedroom 2'), (320, 380, 'Bedroom 3'), (140, 420, 'Kitchen'), (140, 340, 'Yard'), (430, 590, 'Bath')]:
    p.text(x, y_, s, size=10)
p.text(56, 260, 'Not to scale. Sample file for the OpenMaison 2.0 user acceptance test.', size=9)
write_pdf('sophia-floor-plan.pdf', [p], 'Sophia Wong floor plan (sample)')

# The bundled sample rival's quotation (round 17: it names the invented "Kopi Lane Interiors", the file name stays) — a table with the 20 lines the reader knows.
rows = [l.split(' · ') for l in '''Design Services · — · Design consultation, space planning and 3D drawings · 1 · Lot · 0
Wet Works · Kitchen · Hacking of existing kitchen floor and wall tiles · 1 · Lot · 1,500
Wet Works · Kitchen · Supply and lay homogeneous floor tiles · 140 · sqft · 2,240
Wet Works · Common Bathroom · Hacking of existing bathroom tiles and fittings · 1 · Lot · 1,100
Wet Works · Common Bathroom · Waterproofing, screeding and laying of floor and wall tiles · 300 · sqft · 4,200
Wet Works · Whole unit · Debris disposal · 1 · Lot · 1,200
Plumbing Works · Kitchen · New plumbing points for sink and washer · 2 · point · 800
Plumbing Works · Common Bathroom · New plumbing points for WC, basin, shower and heater · 4 · point · 1,500
Electrical Works · Whole unit · Rewiring of the entire unit with new DB box · 1 · Lot · 3,800
Electrical Works · Whole unit · Lighting points · 20 · point · 1,300
Electrical Works · Whole unit · Power points · 16 · point · 1,200
Carpentry Works · Kitchen · Kitchen top and bottom cabinets, Hingewell soft-closing hinges · 30 · ft run · 7,200
Carpentry Works · Kitchen · Quartz countertop · 12 · ft run · 2,400
Carpentry Works · Master Bedroom · Full-height wardrobe with swing doors · 12 · ft run · 4,200
Carpentry Works · Living & Dining · TV feature wall with console · 1 · Lot · 3,200
Carpentry Works · Living & Dining · Shoe cabinet · 1 · Lot · 1,400
Ceiling Works · Living & Dining · L-box false ceiling · 32 · ft run · 2,240
Painting Works · Whole unit · Painting to the entire unit, Evercoat · 1 · Lot · 1,900
Glass Works · Common Bathroom · Tempered glass shower screen with door · 1 · set · 900
Cleaning · Whole unit · Chemical wash and handover cleaning · 1 · Lot · 400'''.split('\n')]
p = Page()
p.text(40, 790, 'Kopi Lane Interiors — Quotation', size=16, bold=True)
p.text(40, 770, 'Prepared for: Sophia Wong · Blk 201 Tampines Street 21 · 4-room HDB', size=9)
X = [40, 118, 200, 440, 470, 505]; y = 740
for i, h in enumerate(['Trade', 'Area', 'Item', 'Qty', 'Unit', 'Amount S$']): p.text(X[i], y, h, size=8, bold=True)
p.line(40, y - 5, 560, y - 5)
y -= 20
for r in rows:
    item = r[2] if len(r[2]) <= 50 else r[2][:48] + '…'
    for i, v in enumerate([r[0], r[1], item, r[3], r[4], r[5]]): p.text(X[i], y, v, size=7.5)
    y -= 16
p.line(40, y + 8, 560, y + 8)
p.text(440, y - 8, 'Total S$42,680', size=10, bold=True)
write_pdf('cove-interior-quotation.pdf', [p], 'Kopi Lane Interiors Quotation')

# Gerald Tan's signed paper contract.
p = Page(); y = 780
for line, size, bold in [('DEMO STUDIO PTE LTD — RENOVATION AGREEMENT', 13, True), ('', 0, False),
                         ('Client: Gerald Tan · Phone 9887 3012 · Executive Condo', 11, False), ('Scope: as per quotation discussed at the site meeting.', 11, False),
                         ('Contract sum: S$48,500.00 (inclusive of GST).', 11, False), ('Payment: 10% on signing, 30% on commencement, 30% on carpentry, 30% on handover.', 11, False),
                         ('', 0, False), ('', 0, False), ('Signed for Demo Studio: Dane', 11, False), ('Signed by the client: Gerald Tan', 11, False), ('Date: 25 September 2026', 11, False)]:
    if line: p.text(56, y, line, size=size, bold=bold)
    y -= 24
p.line(56, 572, 250, 572); p.line(320, 572, 520, 572)
write_pdf('gerald-tan-signed-contract.pdf', [p], 'Gerald Tan renovation agreement (signed)')

# ── The sales demo's presenter files (round 16, 2026-11-30) ─────────────────────────────────────────────────────────────────────────
# Invented people and an invented rival — nothing here names a real firm or person. Each reads through the house readers as the demo needs.
# A rival's quotation under an invented studio's name: the Cove reference's 20 lines, read by their own words ("Kopi Lane Interiors").
p = Page()
p.text(40, 790, 'Kopi Lane Interiors — Quotation', size=16, bold=True)
p.text(40, 770, 'Prepared for: Sophia Wong · Blk 201 Tampines Street 21 · 4-room HDB', size=9)
y = 740
for i, h in enumerate(['Trade', 'Area', 'Item', 'Qty', 'Unit', 'Amount S$']): p.text(X[i], y, h, size=8, bold=True)
p.line(40, y - 5, 560, y - 5)
y -= 20
for r in rows:
    item = r[2] if len(r[2]) <= 50 else r[2][:48] + '…'
    for i, v in enumerate([r[0], r[1], item, r[3], r[4], r[5]]): p.text(X[i], y, v, size=7.5)
    y -= 16
p.line(40, y + 8, 560, y + 8)
p.text(440, y - 8, 'Total S$42,680', size=10, bold=True)
write_pdf('kopi-lane-interiors-quotation.pdf', [p], 'Kopi Lane Interiors Quotation')

# A signed quotation: the studio's own, the client's acceptance beneath it (the Won step's "signed quote" upload).
SQ = [('Hacking and Dismantling', 'Kitchen', 'Hack existing kitchen floor and wall tiles, cart away debris', 1, 'Lot', 1850),
      ('Masonry and Tiling', 'Kitchen', 'Lay 600 x 600 floor tiles with skirting', 130, 'sqft', 2210),
      ('Masonry and Tiling', 'Bathrooms', 'Waterproof, screed and tile two bathrooms, floor and walls', 420, 'sqft', 5880),
      ('Carpentry', 'Kitchen', 'Kitchen cabinets, top and bottom, soft-close hinges', 26, 'ft run', 6240),
      ('Carpentry', 'Master Bedroom', 'Built-in wardrobe, sliding doors', 11, 'ft run', 3850),
      ('Carpentry', 'Living and Dining', 'TV feature wall with floating console', 1, 'Lot', 2900),
      ('Electrical', 'Whole unit', 'Rewire to a new DB, 16 light and 14 power points', 1, 'Lot', 4350),
      ('Plumbing', 'Kitchen and Bathrooms', 'New water points and drainage, sanitary ware installed', 1, 'Lot', 3300),
      ('Painting', 'Whole unit', 'Two coats of emulsion over sealer, ceilings and walls', 1, 'Lot', 2700),
      ('Glass', 'Bathrooms', 'Frameless shower screens, two', 2, 'Pieces', 1560)]
total = sum(r[5] for r in SQ)
p = Page()
p.text(40, 790, 'Demo Studio Pte Ltd — Quotation OM-10031', size=16, bold=True)
p.text(40, 770, 'Prepared for: Hui Ling Ong · Blk 645 Yishun Ring Road · 4-room HDB · Date: 14 October 2026', size=9)
y = 740
for i, h in enumerate(['Trade', 'Area', 'Item', 'Qty', 'Unit', 'Amount S$']): p.text(X[i], y, h, size=8, bold=True)
p.line(40, y - 5, 560, y - 5)
y -= 20
for r in SQ:
    for i, v in enumerate([r[0], r[1], r[2][:50], str(r[3]), r[4], f'{r[5]:,}']): p.text(X[i], y, v, size=7.5)
    y -= 16
p.line(40, y + 8, 560, y + 8)
p.text(440, y - 8, f'Total S${total:,}', size=10, bold=True)
y -= 60
p.text(40, y, 'Accepted by the client. This quotation is signed and confirmed.', size=9)
p.line(40, y - 40, 240, y - 40); p.line(320, y - 40, 520, y - 40)
p.text(40, y - 54, 'Signed for Demo Studio: Dane', size=9); p.text(320, y - 54, 'Signed by the client: Hui Ling Ong', size=9)
p.text(40, y - 70, 'Date: 16 October 2026', size=9); p.text(320, y - 70, 'Date: 16 October 2026', size=9)
write_pdf('signed-quotation-hui-ling-ong.pdf', [p], 'Demo Studio quotation (signed)')

# A signed renovation agreement.
p = Page(); y = 780
for line, size, bold in [('DEMO STUDIO PTE LTD — RENOVATION AGREEMENT', 13, True), ('', 0, False),
                         ('Client: Hui Ling Ong · Phone 9031 7745 · 4-room HDB, Blk 645 Yishun Ring Road', 11, False),
                         ('Scope: as per quotation OM-10031, signed by both parties on 16 October 2026.', 11, False),
                         (f'Contract sum: S${total:,}.00 (exclusive of GST).', 11, False),
                         ('Payment: 10% on signing, 30% on commencement, 30% on carpentry, 30% on handover.', 11, False),
                         ('Handover: within 56 days of the commencement date, subject to the approved variations.', 11, False),
                         ('', 0, False), ('', 0, False), ('Signed for Demo Studio: Dane', 11, False), ('Signed by the client: Hui Ling Ong', 11, False), ('Date: 16 October 2026', 11, False)]:
    if line: p.text(56, y, line, size=size, bold=bold)
    y -= 24
p.line(56, 520, 250, 520); p.line(320, 520, 520, 520)
write_pdf('signed-agreement-hui-ling-ong.pdf', [p], 'Hui Ling Ong renovation agreement (signed)')

# ── The sales demo, round 17 (2026-12-01): the presenter's signed files for a lead that exists — Serena Koh, quote OM-10007 ──────────────────
# The lines are the quote's own (18 items, trade · area · name · qty · unit · amount); the amounts add up to the quote's sub-total to the cent, GST
# at 9% is stated, and the total is the quote's amount (S$61,012.21). No calendar date is printed (the demo's days move). Her phone and her
# property are the lead's records. If OM-10007's lines change in the base, regenerate: the probe `sd2-d` compares the total with the record.
SK = [('Masonry', 'Common Bathroom', 'Bathroom tiles, supply and install', '280', 'sqft', 3360.00),
      ('Carpentry', 'Kitchen', 'Kitchen carpentry, top and bottom cabinets', '22', 'ft run', 5500.00),
      ('Carpentry', 'Master Bedroom', 'Wardrobe, master bedroom', '12', 'ft run', 4080.00),
      ('Plumbing', 'Common Bathroom', 'Plumbing works, kitchen and bathrooms', '1', 'Lot', 1800.00),
      ('Carpentry', 'Kitchen', 'Kitchen countertop, quartz', '28', 'ft run', 5600.00),
      ('Fittings', 'Master Bathroom', 'Glass shower screen', '2', 'Pieces', 1660.00),
      ('Fittings', 'Kitchen', 'Kitchen backsplash, glass', '23', 'ft run', 2300.00),
      ('Fittings', 'Bedroom 2', 'Bedroom doors, laminate', '3', 'Pieces', 1860.00),
      ('Hacking', 'Whole unit', 'Hacking of existing floor and wall tiles', '560', 'sqft', 2240.00),
      ('Carpentry', 'Master Bathroom', 'Bathroom vanity with basin', '2', 'Pieces', 2900.00),
      ('Masonry', 'Whole unit', 'Cement screeding and waterproofing', '647', 'sqft', 2264.50),
      ('Carpentry', 'Living Room', 'TV console and feature wall', '1', 'Lot', 3700.00),
      ('Ceiling', 'Living Room', 'False ceiling with cove lighting', '60', 'ft run', 1800.00),
      ('Electrical', 'Whole unit', 'Electrical point, new', '71', 'point', 4970.00),
      ('Painting', 'Whole unit', 'Painting, whole unit', '1', 'Lot', 1950.00),
      ('Logistics', 'Whole unit', 'Haulage and debris disposal', '1', 'Lot', 750.00),
      ('Design', 'Whole unit', 'Design consultation and 3D drawings', '1', 'Lot', 3000.00),
      ('Flooring', 'Living Room', 'Engineered timber flooring, supply and install', '520', 'sqft', 6240.00)]
SK_SUB = round(sum(r[5] for r in SK) * 100)
SK_GST = 503771
SK_TOTAL = 6101221
assert SK_SUB == 5597450 and SK_SUB + SK_GST == SK_TOTAL, (SK_SUB, SK_GST, SK_TOTAL)
def sgd(minor): return f'{minor // 100:,}.{minor % 100:02d}'
# Each line is printed with its 9% GST in it, so the amounts add up to the total the quote states; the cents left over by the rounding go to the biggest line.
SK_INC = [round(r[5] * 100 * 1.09) for r in SK]
SK_INC[SK_INC.index(max(SK_INC))] += SK_TOTAL - sum(SK_INC)
assert sum(SK_INC) == SK_TOTAL
p = Page()
p.text(40, 790, 'Demo Studio Pte Ltd — Quotation OM-10007', size=16, bold=True)
p.text(40, 770, "Prepared for: Serena Koh · The Reef at King's Dock, Harbourfront · 2-bedroom condo", size=9)
y = 740
for i, h in enumerate(['Trade', 'Area', 'Item', 'Qty', 'Unit', 'Amount S$']): p.text(X[i], y, h, size=8, bold=True)
p.line(40, y - 5, 560, y - 5)
y -= 20
for r, inc in zip(SK, SK_INC):
    for i, v in enumerate([r[0], r[1], r[2][:50], r[3], r[4], sgd(inc)]): p.text(X[i], y, v, size=7.5)
    y -= 16
p.line(40, y + 8, 560, y + 8)
p.text(440, y - 8, f'Total S${sgd(SK_TOTAL)}', size=10, bold=True)
p.text(40, 756, 'Every amount below includes 9% GST.', size=8)
y -= 60
p.text(40, y, 'Accepted by the client. This quotation is signed and confirmed.', size=9)
p.line(40, y - 40, 240, y - 40); p.line(320, y - 40, 520, y - 40)
p.text(40, y - 54, 'Signed for Demo Studio: Germaine', size=9); p.text(320, y - 54, 'Signed by the client: Serena Koh', size=9)
write_pdf('signed-quotation-serena-koh.pdf', [p], 'Demo Studio quotation OM-10007 (signed)')

p = Page(); y = 780
for line, size, bold in [('DEMO STUDIO PTE LTD — RENOVATION AGREEMENT', 13, True), ('', 0, False),
                         ("Client: Serena Koh · Phone 9823 0785 · 2-bedroom condo, The Reef at King's Dock, Harbourfront", 11, False),
                         ('Scope: as per quotation OM-10007, signed by both parties.', 11, False),
                         (f'Contract sum: S${sgd(SK_TOTAL)} (including GST).', 11, False),
                         ('Payment: 10% on signing, 30% on commencement, 30% at mid-project, 30% on handover.', 11, False),
                         ('Handover: within 56 days of the commencement date, subject to the approved variations.', 11, False),
                         ('', 0, False), ('', 0, False), ('Signed for Demo Studio: Germaine', 11, False), ('Signed by the client: Serena Koh', 11, False)]:
    if line: p.text(56, y, line, size=size, bold=bold)
    y -= 24
p.line(56, 520, 250, 520); p.line(320, 520, 520, 520)
write_pdf('signed-agreement-serena-koh.pdf', [p], 'Serena Koh renovation agreement (signed)')

# A WhatsApp screenshot Auto fill reads well (tesseract in the browser): a light chat, the day chip, a time under each bubble, the studio's bubbles on the right.
from PIL import Image, ImageDraw, ImageFont
def _font(size, bold=False):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf', size)
W, H = 1080, 1500
img = Image.new('RGB', (W, H), '#EFEAE2'); d = ImageDraw.Draw(img)
d.rectangle([0, 0, W, 70], fill='#FFFFFF'); d.text((40, 18), '9:41', font=_font(34, True), fill='#111111')
d.rectangle([0, 70, W, 230], fill='#F7F7F7'); d.line([0, 230, W, 230], fill='#D5D5D5', width=2)
d.text((40, 120), '<', font=_font(60), fill='#333333'); d.ellipse([130, 100, 210, 180], fill='#C9C9C9')
d.text((240, 100), 'Joanne Pereira', font=_font(46, True), fill='#111111'); d.text((240, 160), 'online', font=_font(32), fill='#555555')
chip = 'Yesterday'; cw = d.textlength(chip, font=_font(32))
d.rounded_rectangle([(W - cw) / 2 - 24, 290, (W + cw) / 2 + 24, 350], radius=18, fill='#FFFFFF'); d.text(((W - cw) / 2, 300), chip, font=_font(32), fill='#444444')
def bubble(side, text_lines, time, y):
    f = _font(40); w = max(d.textlength(t, font=f) for t in text_lines)
    h = 40 * len(text_lines) + 70
    x0 = 40 if side == 'them' else W - 40 - w - 60
    d.rounded_rectangle([x0, y, x0 + w + 60, y + h], radius=22, fill='#FFFFFF' if side == 'them' else '#D9FDD3')
    for i, t in enumerate(text_lines): d.text((x0 + 30, y + 18 + i * 44), t, font=f, fill='#111111')
    d.text((x0 + w + 60 - d.textlength(time, font=_font(28)) - 24, y + h - 44), time, font=_font(28), fill='#667781')
    return y + h + 28
y = 400
y = bubble('them', ['Hi Dane, thanks for calling this morning.'], '10:41 AM', y)
y = bubble('them', ['We would like to see your showroom', 'this Saturday at 3 pm. Is that okay?'], '10:42 AM', y)
y = bubble('us', ['Yes, Saturday 3 pm works.', 'See you at the showroom!'], '10:44 AM', y)
y = bubble('them', ['Great, see you then. Please send', 'the address.'], '10:45 AM', y)
y = bubble('us', ['Sending it now.'], '10:46 AM', y)
img.save(os.path.join(OUT, 'whatsapp-chat-joanne-pereira.png'))

print('files written to', OUT)
