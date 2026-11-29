import { useRef, useState, type FormEvent } from 'react'
import { download, mergeLists, TEMPLATE_TERMS, toCsv } from '../lib/lists'
import { parseTable } from '../lib/parseTable'
import { readListFile } from '../lib/readFile'
import type { Prefs } from '../lib/storage'
import type { Term } from '../lib/types'

interface Props {
  defaultName: string | null
  defaultTerms: Term[]
  defaultNote: string
  mine: Term[]
  prefs: Prefs
  onPrefs: (p: Prefs) => void
  onMine: (t: Term[]) => void
}

/** 순화어 목록 관리. 처음에는 한 줄로 접혀 있고, 펼치면 꼭 필요한 것만 보인다. */
export function ListPanel({ defaultName, defaultTerms, defaultNote, mine, prefs, onPrefs, onMine }: Props) {
  const [paste, setPaste] = useState('')
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const addTerms = (terms: Term[], from: string) => {
    if (!terms.length) return setMsg({ text: `${from}에서 읽을 수 있는 줄이 없습니다. 대상어와 순화어 열이 있는지 확인하세요.`, err: true })
    const before = mine.length
    const next = mergeLists(mine, terms.map((t) => ({ ...t, list: undefined })))
    onMine(next)
    if (!prefs.useMine) onPrefs({ ...prefs, useMine: true })
    const added = next.length - before
    setMsg({ text: terms.length === 1 ? `"${terms[0].target}"을(를) 추가했습니다.` : `${terms.length}개를 읽어 새로 ${added}개를 추가했습니다.` })
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try { addTerms((await readListFile(f)).terms, f.name) }
    catch { setMsg({ text: `${f.name} 파일을 읽지 못했습니다. 엑셀(XLSX)이나 CSV 파일인지 확인하세요.`, err: true }) }
    if (fileRef.current) fileRef.current.value = ''
  }

  const onAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const g = (k: string) => String(f.get(k) ?? '').trim()
    if (!g('target') || !g('replacement')) return setMsg({ text: '바꿀 말과 권장하는 말을 모두 적어 주세요.', err: true })
    addTerms([{ target: g('target'), replacement: g('replacement'), kind: '', source: '', note: '' }], '입력')
    e.currentTarget.reset()
  }

  return (
    <details className="data">
      <summary><span className="sum-t">+ 단어 추가하기</span></summary>

      <p className="lead">찾고 싶은 단어가 밑줄에 안 나오면 여기서 추가하세요.</p>

      <form className="add" onSubmit={onAdd} aria-label="단어 추가">
        <input name="target" placeholder="찾을 단어 (예: 킥오프)" aria-label="찾을 단어" autoComplete="off" />
        <span className="arrow" aria-hidden="true">→</span>
        <input name="replacement" placeholder="바꿀 말 (예: 착수)" aria-label="바꿀 말" autoComplete="off" />
        <button className="pri">추가</button>
      </form>

      {msg && <p className={msg.err ? 'msg err' : 'msg'} aria-live="polite">{msg.text}</p>}

      {mine.length > 0 && (
        <ul className="chipsList" aria-label="추가한 단어">
          {mine.map((t) => (
            <li key={t.target}>
              <span>{t.target} → {t.replacement}</span>
              <button className="x" aria-label={`${t.target} 빼기`} title="빼기" onClick={() => onMine(mine.filter((x) => x !== t))}>×</button>
            </li>
          ))}
        </ul>
      )}

      <details className="more">
        <summary>엑셀로 한꺼번에 추가하기</summary>
        <div className="row">
          <button type="button" onClick={() => fileRef.current?.click()}>엑셀 파일 고르기</button>
          <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          <button type="button" className="link" onClick={() => download('순화어-목록-양식.csv', toCsv(TEMPLATE_TERMS))}>양식 받기</button>
        </div>
        <p className="hint">또는 엑셀 표를 머리글(대상어, 순화어)째 복사해 아래에 붙여 넣으세요.</p>
        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} aria-label="목록 붙여넣기"
          placeholder={'대상어\t순화어\n웨비나\t화상 토론회'} />
        <div className="row">
          <button type="button" onClick={() => { addTerms(parseTable(paste), '붙여 넣은 내용'); setPaste('') }} disabled={!paste.trim()}>붙여 넣은 내용 추가</button>
        </div>

        <h3>검사에 쓸 단어</h3>
        <div className="toggles" role="group" aria-label="검사에 쓸 목록">
          {defaultName && (
            <label className="chk"><input type="checkbox" checked={prefs.useDefault} onChange={(e) => onPrefs({ ...prefs, useDefault: e.target.checked })} />
              {defaultName} <span className="n">{defaultTerms.length}개</span></label>
          )}
          <label className="chk"><input type="checkbox" checked={prefs.useMine} onChange={(e) => onPrefs({ ...prefs, useMine: e.target.checked })} />
            내가 추가한 단어 <span className="n">{mine.length}개</span></label>
        </div>
        <div className="row">
          {mine.length > 0 && <button type="button" onClick={() => download('내가-추가한-단어.csv', toCsv(mine))}>추가한 단어 내려받기</button>}
          {defaultName && <button type="button" onClick={() => download(`${defaultName}.csv`, toCsv(defaultTerms))}>{defaultName} 내려받기</button>}
          {mine.length > 0 && (confirmClear
            ? <><span className="msg err">추가한 단어 {mine.length}개를 모두 지울까요?</span>
                <button type="button" className="danger" onClick={() => { onMine([]); setConfirmClear(false); setMsg({ text: '추가한 단어를 모두 지웠습니다.' }) }}>모두 지우기</button>
                <button type="button" onClick={() => setConfirmClear(false)}>취소</button></>
            : <button type="button" onClick={() => setConfirmClear(true)}>추가한 단어 모두 지우기</button>)}
        </div>
        <p className="hint">추가한 단어는 이 브라우저에만 저장되고 어디에도 보내지 않습니다.{defaultNote ? ` ${defaultNote}` : ''}</p>
      </details>
    </details>
  )
}
