/**
 * (the sales demo 2026-11-30, REG-7471 — the demo-readiness audit's S2, question 29's recommended answer: "one presenter switch") A build made
 * to be shown to a studio that is not yet a client: `NEXT_PUBLIC_OM_SALES_DEMO=1` on the build and the server's commands. It changes two things
 * and nothing else —
 *   · the studio menu folds its three "Demo only" groups (Studio · View as · Studio plan) under one closed "Demo" row at its foot, so the menu a
 *     prospect sees when the presenter opens Settings is the studio's own; a press opens them as they are (the testers' build, with no flag,
 *     keeps them open under their own titles — the restore's R-13);
 *   · a restore makes no second studio beside the demo (lib/db/baseline.ts): another client's studio is never one press away in a sales room.
 */
export const SALES_DEMO = process.env.NEXT_PUBLIC_OM_SALES_DEMO === '1'
