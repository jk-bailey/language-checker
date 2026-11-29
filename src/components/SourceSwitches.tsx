import { useRef, useState } from 'react'
import { download, MY_LIST, TEMPLATE_CSV } from '../lib/myList'
import { readListFile } from '../lib/readFile'
import { listSources, shortLabel } from '../lib/sources'
import type { Term } from '../lib/types'

interface Props {
  terms: Term[]
  mine: Term[]
  off: Set<string>
  onToggle: (group: string) => void
  onMine: (t: Term[]) => void
}

/** 출처별 켜고 끄기와 내 목록 파일 올리기. 켜진 것의 단어로만 검사한다. */
export function SourceSwitches({ terms, mine, off, onToggle, onMine }: Props) {
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  // [켜고 끄는 키, 짧은 이름, 아래 회색 설명]
  const groups: [string, string, string][] = [
    ...listSources(terms).map((g) => [g, shortLabel(g), g] as [string, string, string]),
    ...(mine.length ? [[MY_LIST, MY_LIST, `내가 올린 파일 · ${mine.length}개`] as [string, string, string]] : []),
  ]

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      const list = (await readListFile(f)).terms.map((t) => ({ ...t, source: t.source || MY_LIST }))
      if (!list.length) setMsg({ text: `${f.name}에서 단어를 찾지 못했습니다. 첫 줄에 대상어, 순화어 머리글이 있는지 확인하세요.`, err: true })
      else {
        onMine(list)
        if (off.has(MY_LIST)) onToggle(MY_LIST)
        setMsg({ text: `${f.name}에서 ${list.length}개를 불러왔습니다.` })
      }
    } catch {
      setMsg({ text: `${f.name} 파일을 읽지 못했습니다. 엑셀(XLSX)이나 CSV 파일인지 확인하세요.`, err: true })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <section className="sources" aria-label="검사에 쓰는 출처">
      <h2>검사에 쓰는 출처</h2>
      <div className="switches">
        {groups.map(([g, label, detail]) => (
          <label key={g} className="switch">
            <input type="checkbox" role="switch" checked={!off.has(g)} onChange={() => onToggle(g)} />
            <span className="track" aria-hidden="true" />
            <span className="sw-t"><span>{label}</span><small>{detail}</small></span>
          </label>
        ))}
      </div>

      <div className="upload">
        <button type="button" onClick={() => fileRef.current?.click()}>{mine.length ? '내 목록 파일 다시 올리기' : '내 목록 파일 올리기 (엑셀·CSV)'}</button>
        <input ref={fileRef} type="file" accept=".xlsx,.csv,.tsv,.txt" hidden aria-label="내 목록 파일" onChange={(e) => onFile(e.target.files?.[0])} />
        <button type="button" className="link" onClick={() => download('순화어-목록-양식.csv', TEMPLATE_CSV)}>양식 받기</button>
      </div>
      {msg && <p className={msg.err ? 'msg err' : 'msg'} aria-live="polite">{msg.text}</p>}
    </section>
  )
}
