import { useState, type FormEvent } from 'react'
import { normalize } from '../lib/matcher'
import { makeTerm, MY_LIST } from '../lib/myList'
import { countBySource } from '../lib/sources'
import type { Term } from '../lib/types'

interface Props {
  terms: Term[]
  mine: Term[]
  off: Set<string>
  onToggle: (group: string) => void
  onMine: (t: Term[]) => void
}

/** 출처별 켜고 끄기와 내 목록. 켜진 것의 단어로만 검사한다. */
export function SourceSwitches({ terms, mine, off, onToggle, onMine }: Props) {
  const [err, setErr] = useState('')
  const groups: [string, number][] = [...countBySource(terms), [MY_LIST, mine.length]]

  const onAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const target = String(f.get('target') ?? '').trim()
    const replacement = String(f.get('replacement') ?? '').trim()
    if (!target || !replacement) return setErr('찾을 단어와 바꿀 말을 모두 적어 주세요.')
    setErr('')
    onMine([...mine.filter((t) => normalize(t.target) !== normalize(target)), makeTerm(target, replacement)])
    if (off.has(MY_LIST)) onToggle(MY_LIST)
    e.currentTarget.reset()
  }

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

      <form className="add" onSubmit={onAdd} aria-label="내 목록에 단어 추가">
        <input name="target" placeholder="찾을 단어" aria-label="찾을 단어" autoComplete="off" />
        <span className="arrow" aria-hidden="true">→</span>
        <input name="replacement" placeholder="바꿀 말" aria-label="바꿀 말" autoComplete="off" />
        <button className="pri">내 목록에 추가</button>
      </form>
      {err && <p className="msg err" aria-live="polite">{err}</p>}

      {mine.length > 0 && (
        <ul className="chipsList" aria-label="내 목록">
          {mine.map((t) => (
            <li key={t.target}>
              <span>{t.target} → {t.replacement}</span>
              <button className="x" aria-label={`${t.target} 빼기`} title="빼기" onClick={() => onMine(mine.filter((x) => x !== t))}>×</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
