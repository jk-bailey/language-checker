import type { Term } from './types'

/** 내가 추가한 단어는 이 브라우저에만 저장한다. 저장이 막힌 환경에서도 오류 없이 동작한다. */
const KEY = 'sunhwa-my-list'
export const MY_LIST = '내 목록'

export function loadMyList(): Term[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((t) => t && typeof t.target === 'string' && typeof t.replacement === 'string') : []
  } catch { return [] }
}
export function saveMyList(t: Term[]) { try { localStorage.setItem(KEY, JSON.stringify(t)) } catch { /* 무시 */ } }

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

/** 엑셀에서 바로 열리는 양식 CSV(UTF-8 BOM 포함) */
export const TEMPLATE_CSV = '\uFEFF' + [
  ['대상어', '순화어', '설명'],
  ['로드맵', '이행안, 단계별 이행안', '순화어가 여러 개면 쉼표로 구분합니다.'],
  ['가이드라인', '지침, 방침', ''],
].map((r) => r.map(cell).join(',')).join('\n') + '\n'

/** 브라우저에서 파일로 내려받기 */
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
