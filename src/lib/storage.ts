import type { Term } from './types'

/** 내 목록과 목록 사용 설정은 이 브라우저에만 저장된다. 저장이 막힌 환경에서도 오류 없이 동작한다. */
const LIST = 'sunhwa-my-list'
const PREFS = 'sunhwa-prefs'

export interface Prefs { useDefault: boolean; useMine: boolean }

function get<T>(k: string, d: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d } catch { return d }
}
function set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* 무시 */ } }

export const loadMyList = (): Term[] => {
  const v = get<unknown>(LIST, [])
  return Array.isArray(v) ? v.filter((t): t is Term => !!t && typeof t.target === 'string' && typeof t.replacement === 'string') : []
}
export const saveMyList = (t: Term[]) => set(LIST, t)
export const loadPrefs = (): Prefs => ({ useDefault: true, useMine: true, ...get<Partial<Prefs>>(PREFS, {}) })
export const savePrefs = (p: Prefs) => set(PREFS, p)

const VISITED = 'sunhwa-visited'
export const isFirstVisit = () => !get<boolean>(VISITED, false)
export const markVisited = () => set(VISITED, true)
