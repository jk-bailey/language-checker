import { useEffect, useMemo, useRef, useState } from 'react'
import { DetailPanel } from './components/DetailPanel'
import { HighlightedText } from './components/HighlightedText'
import { ListPanel } from './components/ListPanel'
import { TermList } from './components/TermList'
import { DEFAULT_CONFIG, mergeConfig, splitAccent, type SiteConfig } from './lib/config'
import { mergeLists } from './lib/lists'
import { buildMatcher, findAll, normalize } from './lib/matcher'
import { parseTable } from './lib/parseTable'
import { replaceRanges } from './lib/particle'
import { looksLikeUrlOnly, URL_NOTICE } from './lib/url'
import { isFirstVisit, markVisited, loadMyList, loadPrefs, saveMyList, savePrefs, type Prefs } from './lib/storage'
import type { Term } from './lib/types'

const BASE = import.meta.env.BASE_URL

export default function App() {
  const [config, setConfig] = useState<SiteConfig | null>(null)
  const [defaultTerms, setDefaultTerms] = useState<Term[]>([])
  const [loadError, setLoadError] = useState(false)
  const [ready, setReady] = useState(false)
  const [mine, setMine] = useState<Term[]>(loadMyList)
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs)
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [selected, setSelected] = useState(-1)
  const [scrollTo, setScrollTo] = useState<number | null>(null)
  const [undo, setUndo] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const srcRef = useRef<HTMLTextAreaElement>(null)

  // 사이트 설정 → 기본 목록 순서로 불러온다. 설정 파일이 없어도 기본값으로 동작한다.
  useEffect(() => {
    let alive = true
    fetch(`${BASE}config.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
      .then(async (raw) => {
        const c = mergeConfig(raw)
        if (!alive) return
        setConfig(c)
        // 예시 글은 처음 방문했을 때만 보여 준다
        if (c.sampleText && isFirstVisit()) { setText(c.sampleText); setChecked(true) }
        markVisited()
        document.title = c.title
        if (!c.defaultList) return setReady(true)
        const name = c.defaultList.name
        try {
          const r = await fetch(`${BASE}${c.defaultList.file}`)
          if (!r.ok) throw new Error(String(r.status))
          const t = parseTable(await r.text()).map((x) => ({ ...x, list: name }))
          if (alive) setDefaultTerms(t)
        } catch { if (alive) setLoadError(true) }
        if (alive) setReady(true)
      })
    return () => { alive = false }
  }, [])

  const cfg = config ?? DEFAULT_CONFIG
  const updateMine = (t: Term[]) => { setMine(t); saveMyList(t); setSelected(-1) }
  const updatePrefs = (p: Prefs) => { setPrefs(p); savePrefs(p); setSelected(-1) }
  const terms = useMemo(() => mergeLists(
    prefs.useDefault ? defaultTerms : [],
    prefs.useMine ? mine.map((t) => ({ ...t, list: '내가 추가한 단어' })) : [],
  ), [defaultTerms, mine, prefs])
  const matcher = useMemo(() => buildMatcher(terms), [terms])
  const hits = useMemo(() => (checked ? findAll(text, matcher) : []), [checked, text, matcher])
  const hit = hits[selected] ?? null
  const sameCount = hit ? hits.filter((h) => normalize(h.term.target) === normalize(hit.term.target)).length : 0
  const kinds = new Set(hits.map((h) => normalize(h.term.target))).size

  const urlOnly = looksLikeUrlOnly(text)
  const check = () => {
    if (looksLikeUrlOnly(text)) return setNotice(URL_NOTICE)
    setChecked(true); setSelected(-1); setNotice('')
  }
  const edit = () => { setChecked(false); setSelected(-1); setNotice(''); setTimeout(() => srcRef.current?.focus()) }
  const pick = (i: number, scroll = false) => { setSelected(i); setScrollTo(scroll ? i : null) }

  const replace = (word: string, all: boolean) => {
    if (!hit) return
    const targets = all ? hits.filter((h) => normalize(h.term.target) === normalize(hit.term.target)) : [hit]
    const next = replaceRanges(text, targets, word)
    setUndo((u) => [...u, text])
    setText(next)
    const nextHits = findAll(next, matcher)
    const ni = nextHits.findIndex((h) => h.start >= hit.start)
    setSelected(ni)
    setNotice('')
  }
  const doUndo = () => { if (!undo.length) return; setText(undo[undo.length - 1]); setUndo(undo.slice(0, -1)); setSelected(-1) }
  const reset = () => { setText(''); setUndo([]); setSelected(-1); setChecked(false); setNotice(''); setTimeout(() => srcRef.current?.focus()) }
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setNotice('고친 글을 복사했습니다') }
    catch { setNotice('복사가 막혀 있습니다. 글 고치기를 눌러 직접 복사하세요') }
  }

  let status: JSX.Element | string = '글을 붙여 넣으세요'
  if (notice) status = notice
  else if (!terms.length) status = loadError ? '순화어 목록을 불러오지 못했습니다. 아래 순화어 목록 관리에서 단어를 추가하세요' : ready ? '켜진 순화어 목록이 없습니다. 아래 순화어 목록 관리에서 켜 주세요' : '순화어 목록을 불러오는 중입니다'
  else if (checked) status = hits.length ? <>순화 대상 <strong>{hits.length}건</strong> ({kinds}개 표현)</> : '순화 대상 표현이 없습니다'
  else if (urlOnly) status = URL_NOTICE
  else if (text) status = '글을 고친 뒤 검사하세요'

  return (
    <>
      <header><div className="hd">
        <h1>{splitAccent(cfg.heading).map(([t, b], i) => (b ? <b key={i}>{t}</b> : t))}</h1>
        <p className="sub">{cfg.subtitle}</p>
      </div></header>
      <main>
        <section className="sheet" aria-label="원고">
          <div className="bar">
            <span className="st" aria-live="polite">{status}</span>
            {checked && <button onClick={edit}>글 고치기</button>}
            <button onClick={doUndo} disabled={!undo.length}>되돌리기</button>
            {checked && <button onClick={copy}>결과 복사</button>}
            {!checked && !text && cfg.sampleText && <button onClick={() => { setText(cfg.sampleText); setNotice('') }}>예시 넣기</button>}
            {(checked || text) && <button onClick={reset}>초기화</button>}
            {!checked && <button className="pri" onClick={check}>검사하기</button>}
          </div>
          {checked
            ? <HighlightedText text={text} hits={hits} selected={selected} scrollTo={scrollTo} onSelect={(i) => pick(i)} />
            : <textarea ref={srcRef} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false}
                placeholder="점검할 글을 여기에 붙여 넣으세요."
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) check() }} />}
        </section>
        <aside>
          <DetailPanel key={selected} hit={hit} text={text} sameCount={sameCount} onReplace={replace} />
          <TermList hits={checked ? hits : null} onPick={(i) => pick(i, true)} />
        </aside>
        <ListPanel defaultName={cfg.defaultList && !loadError ? cfg.defaultList.name : null} defaultTerms={defaultTerms}
          defaultNote={cfg.defaultList?.note ?? ''} mine={mine} prefs={prefs} onPrefs={updatePrefs} onMine={updateMine} />
      </main>
      <footer>© 2026 JK · MIT License</footer>
    </>
  )
}
