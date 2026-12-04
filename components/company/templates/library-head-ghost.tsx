import { Line, Slot } from '@/components/shell/ghost-kit'
import own from './library-header.module.css'
import head from '@/components/templates/editor/editor-topbar.module.css'

/** (round 19, ST-27 — REG-8340) The library editors' header ghost — what `LibraryHeader` draws, on the same classes: ← · the name and its tags ·
    Saved · the ⋮ · Done. */
export function LibraryHeadGhost({ name = 220, chips = [64], done = 67 }: { name?: number; chips?: number[]; done?: number }) {
  return (
    <div className={head.bar}>
      <Slot kind="icon" />
      <div className={head.titleBlock}>
        <span className={`${head.name} ${own.ghostName}`}><Line w={name} lh={24} h={20} /></span>
        <span className={head.chips}>{chips.map((w, i) => <Slot key={i} kind="chip" w={w} />)}</span>
        <span className={head.saved}><Line w={72} lh={16} h={10} /></span>
      </div>
      <div className={head.actions}><Slot kind="icon" /><Slot kind="btn" w={done} /></div>
    </div>
  )
}
