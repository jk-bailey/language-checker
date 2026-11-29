import { countBySource } from '../lib/sources'
import type { Term } from '../lib/types'

interface Props { terms: Term[]; off: Set<string>; onToggle: (group: string) => void }

/** 출처별 켜고 끄기. 켜진 출처의 단어로만 검사한다. */
export function SourceSwitches({ terms, off, onToggle }: Props) {
  const groups = countBySource(terms)
  if (!groups.length) return null
  return (
    <section className="sources" aria-label="검사에 쓰는 출처">
      <h2>검사에 쓰는 출처</h2>
      <div className="switches">
        {groups.map(([g, n]) => (
          <label key={g} className="switch">
            <input type="checkbox" role="switch" checked={!off.has(g)} onChange={() => onToggle(g)} />
            <span className="track" aria-hidden="true" />
            <span>{g} <span className="n">{n}개</span></span>
          </label>
        ))}
      </div>
    </section>
  )
}
