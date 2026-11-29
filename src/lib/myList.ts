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
export const makeTerm = (target: string, replacement: string): Term => ({ target, replacement, kind: '', source: MY_LIST, note: '' })
