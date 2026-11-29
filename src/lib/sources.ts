import type { Term } from './types'

/** 출처 문구의 첫 낱말을 기관 이름으로 쓴다. 예: '행정안전부 필수 개선 행정용어' → '행정안전부' */
export const sourceGroup = (source: string) => source.trim().split(/\s+/)[0] || '출처 없음'

/** 기관별 단어 수. 많은 순서로 정렬한다. */
export function countBySource(terms: Term[]): [string, number][] {
  const m = new Map<string, number>()
  for (const t of terms) { const g = sourceGroup(t.source); m.set(g, (m.get(g) ?? 0) + 1) }
  return [...m].sort((a, b) => b[1] - a[1])
}
