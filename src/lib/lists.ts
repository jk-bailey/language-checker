import { normalize } from './matcher'
import type { Term } from './types'

/** 여러 목록을 합친다. 같은 대상어는 뒤에 오는 목록(내 목록)이 이긴다. */
export function mergeLists(...lists: Term[][]): Term[] {
  const map = new Map<string, Term>()
  for (const list of lists) for (const t of list) map.set(normalize(t.target), t)
  return [...map.values()]
}

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

/** 엑셀에서 바로 열리는 CSV(UTF-8 BOM 포함) */
export function toCsv(terms: Term[]): string {
  const rows = [['대상어', '순화어', '유형', '출처', '설명'], ...terms.map((t) => [t.target, t.replacement, t.kind, t.source, t.note])]
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\n') + '\n'
}

export const TEMPLATE_TERMS: Term[] = [
  { target: '로드맵', replacement: '이행안, 단계별 이행안', kind: '외래어', source: '문화체육관광부 전문용어 표준화 고시', note: '여러 순화어는 쉼표로 구분합니다.' },
  { target: '가이드라인', replacement: '지침, 방침', kind: '외래어', source: '문화체육관광부 전문용어 표준화 고시', note: '' },
]

/** 브라우저에서 파일로 내려받기 */
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
