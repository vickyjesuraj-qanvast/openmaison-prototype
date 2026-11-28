# The studio menu — one Settings, with Marketplace and Reports, in the studio menu for every studio; the open list as recommended (REG-7194…7199, 2026-11-28, uncommitted)

Vicky, 28 Nov evening, on the open list left after `c32fb84d`: "go with your recommendations on the open list"; then, mid-build, with a shot of
the rail's Settings above Marketplace: "i just noticed there are two settings: one outside and one inside the studio popover. I just want one and
that should be inside the popover as it is today and remove from the sidebar. Also, move the marketplace and report inside the popover window".
Built by the One Settings session in main. **OpenMaison's standard — every studio** (Demo Studio and every new one; Urban Home Design already kept
Marketplace and Settings there behind its knob, so the knob is retired).

**One Settings, in the studio menu (REG-7194).** `STUDIO_MENU_KEYS` (lib/menu/model.ts) = Marketplace · Reports · the menu's Settings (`company`)
· the fixed Settings: the studio block's menu reads Your profile · Marketplace · Reports · Settings · Sign out, one Settings row wearing what waits
there; the studio block carries Settings' dot. They leave the rail, the phone's dock and More (the phone's You sheet holds them); Finance stays on
the menu. Reach, pages, G R / G S, ⌘K and addresses unchanged; Reports shows only to a role that reads one (REG-7165). Accounting's and Marketing's
phone docks keep Reports and their You sheet doesn't repeat it (components/shell/mobile-nav.tsx). Settings › Menu lists the three under "In the
studio menu". The knob `menu.studio_menu` (REG-7084 · 7103) is retired in lib/studios/knobs.ts and lib/studios/personas.ts; a stored value is no
longer read (`parseKnobs` drops unknown keys), the Qanvast Ops console no longer lists it — **tell Yash: PLG's key goes with it**.

**Settings' line (REG-7195).** The held row says "Ticks: who opens its pages" (the rail row's words, `PLACES.company.help`) with its ⓘ — "Always
there · ticks: its pages" was terse; "Always there · Ticks: who opens its pages" measured two lines at 1440, three at 1024.

**A long tooltip wraps (REG-7196).** components/om/tooltip.module.css: every bubble is `width: max-content; max-width: min(320px, 100vw − 16)`
and wraps — Finance › Vendors' notes ran 1,473–1,550 wide off the screen; short bubbles unchanged.

**A project's own ⋮ › Project rules (REG-7197).** components/projects/project-menu.tsx: `moduleLabel('projects')`; the listings keep C12's words.

**Kept as built (REG-7198).** Members' ghost vs an invitation row; REG-7168's Related rows; the "Quote rules" name; who sees the doors; the
Finance / Reports glyphs (no longer side by side). View as no longer crosses studios (checked both ways — nothing to change). Vicky's local.db
already holds R207's knobs, so the repair wasn't run. REG-7175 came back as REG-7190.

**Probe (REG-7199).** `design-source/verify/studio-menu-2026-11-28/verify-sm2.cjs` (id `sm2`), registered; shots in `studio-menu-2026-11-28/`.
Probes restated for the old rail, each line marked "(Studio menu 2026-11-28, a deliberate change)" — listed in REG-7199.
