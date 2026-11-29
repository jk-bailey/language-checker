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

export function ListPanel({ defaultName, defaultTerms, defaultNote, mine, prefs, onPrefs, onMine }: Props) {
  const [paste, setPaste] = useState('')
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const addTerms = (terms: Term[], from: string) => {
    if (!terms.length) return setMsg({ text: `${from}에서 읽을 수 있는 행이 없습니다. 대상어와 순화어 열이 있는지 확인하세요.`, err: true })
    const before = mine.length
    const next = mergeLists(mine, terms.map((t) => ({ ...t, list: undefined })))
    onMine(next)
    if (!prefs.useMine) onPrefs({ ...prefs, useMine: true })
    const added = next.length - before
    setMsg({ text: `${terms.length}개를 읽었습니다. 새로 ${added}개 추가, ${terms.length - added}개는 같은 대상어라 덮어썼습니다.` })
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try { addTerms((await readListFile(f)).terms, f.name) }
    catch { setMsg({ text: `${f.name} 파일을 읽지 못했습니다. CSV나 XLSX 파일인지 확인하세요.`, err: true }) }
    if (fileRef.current) fileRef.current.value = ''
  }

  const onAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const g = (k: string) => String(f.get(k) ?? '').trim()
    if (!g('target') || !g('replacement')) return setMsg({ text: '대상어와 순화어를 모두 적어 주세요.', err: true })
    addTerms([{ target: g('target'), replacement: g('replacement'), kind: g('kind'), source: '', note: g('note') }], '입력')
    e.currentTarget.reset()
  }

  return (
    <section className="data" aria-labelledby="listsH">
      <h2 id="listsH">순화어 목록</h2>
      <div className="toggles">
        {defaultName && (
          <label className="chk"><input type="checkbox" checked={prefs.useDefault} onChange={(e) => onPrefs({ ...prefs, useDefault: e.target.checked })} />
            {defaultName} <span className="n">{defaultTerms.length}개</span></label>
        )}
        <label className="chk"><input type="checkbox" checked={prefs.useMine} onChange={(e) => onPrefs({ ...prefs, useMine: e.target.checked })} />
          내 목록 <span className="n">{mine.length}개</span></label>
      </div>
      <p className="hint">두 목록에 같은 대상어가 있으면 내 목록의 권장어를 씁니다. 내 목록은 이 브라우저에만 저장되고 어디에도 전송되지 않습니다.</p>

      <div className="cols">
        <form className="add" onSubmit={onAdd} aria-label="한 개씩 추가">
          <h3>한 개씩 추가</h3>
          <label>대상어<input name="target" placeholder="예: 킥오프" autoComplete="off" /></label>
          <label>순화어<input name="replacement" placeholder="예: 착수, 시작" autoComplete="off" /></label>
          <label>유형<input name="kind" placeholder="예: 외래어 (선택)" autoComplete="off" /></label>
          <label>설명<input name="note" placeholder="선택" autoComplete="off" /></label>
          <button className="pri">내 목록에 추가</button>
        </form>

        <div className="bulk">
          <h3>한꺼번에 불러오기</h3>
          <p className="hint">엑셀(XLSX)이나 CSV 파일을 고르거나, 엑셀 표를 머리글째 복사해 붙여 넣으세요. 머리글은 대상어, 순화어, 유형, 출처, 설명이며 유형·출처·설명은 없어도 됩니다.</p>
          <div className="row">
            <button type="button" onClick={() => fileRef.current?.click()}>파일 고르기</button>
            <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            <button type="button" onClick={() => download('순화어-목록-양식.csv', toCsv(TEMPLATE_TERMS))}>양식 내려받기</button>
          </div>
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} aria-label="목록 붙여넣기"
            placeholder={'대상어\t순화어\t유형\n웨비나\t화상 토론회\t외래어'} />
          <div className="row">
            <button type="button" onClick={() => { addTerms(parseTable(paste), '붙여 넣은 내용'); setPaste('') }} disabled={!paste.trim()}>붙여 넣은 내용 추가</button>
          </div>
        </div>
      </div>

      {msg && <p className={msg.err ? 'msg err' : 'msg'} aria-live="polite">{msg.text}</p>}

      {mine.length > 0 && (
        <div className="mine">
          <h3>내 목록 {mine.length}개</h3>
          <div className="scroll">
            <table className="stack">
              <thead><tr><th>대상어</th><th>순화어</th><th>유형</th><th>설명</th><th><span className="sr">삭제</span></th></tr></thead>
              <tbody>
                {mine.map((t) => (
                  <tr key={t.target}>
                    <td data-l="대상어">{t.target}</td><td data-l="순화어">{t.replacement}</td><td data-l="유형">{t.kind}</td><td data-l="설명">{t.note}</td>
                    <td><button className="del" aria-label={`${t.target} 삭제`} onClick={() => onMine(mine.filter((x) => x !== t))}>삭제</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="row">
        {mine.length > 0 && <button type="button" onClick={() => download('내-순화어-목록.csv', toCsv(mine))}>내 목록 내려받기</button>}
        {defaultName && <button type="button" onClick={() => download(`${defaultName}.csv`, toCsv(defaultTerms))}>{defaultName} 내려받기</button>}
        {mine.length > 0 && (confirmClear
          ? <><span className="msg err">내 목록 {mine.length}개를 모두 지울까요?</span>
              <button type="button" className="danger" onClick={() => { onMine([]); setConfirmClear(false); setMsg({ text: '내 목록을 비웠습니다.' }) }}>모두 지우기</button>
              <button type="button" onClick={() => setConfirmClear(false)}>취소</button></>
          : <button type="button" onClick={() => setConfirmClear(true)}>내 목록 비우기</button>)}
      </div>
      {defaultNote && <p className="hint">{defaultNote}</p>}
    </section>
  )
}
