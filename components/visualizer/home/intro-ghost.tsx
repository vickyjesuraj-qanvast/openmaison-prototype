'use client'

import { useFlagPref } from '@/lib/prefs'
import { INTRO_PREF, VisualizerIntro, VisualizerIntroCard } from './intro'

/** (verify round 1, F166) The route's ghost can't know the member's choice on the server, so the intro's bone asks the browser: on a soft
    navigation (Tools › AI Visualizer, a Back) the dismissed card is never drawn — (the restore 2026-10-31, R-336) the one line that stands in
    its place is; on a cold load the server's first frame keeps the card. */
export function VisualizerIntroGhost({ hasDesigns }: { hasDesigns: boolean }) {
  const [hidden] = useFlagPref(INTRO_PREF, false)
  return hidden ? <VisualizerIntro ghost /> : <VisualizerIntroCard ghost hasDesigns={hasDesigns} />
}
