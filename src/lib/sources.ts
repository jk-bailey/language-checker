import type { Term } from './types'

/** 출처 문구를 그대로 스위치 이름으로 쓴다. 예: '행정안전부 탈권위·국민소통 용어 순화 (2016)' */
export const sourceGroup = (source: string) => source.trim() || '출처 없음'

const yearOf = (s: string) => Number(/\((\d{4})\)/.exec(s)?.[1] ?? 0)

/** 목록에 나오는 출처들. 최근 자료부터, 연도를 모르는 자료는 뒤에 둔다. */
export function listSources(terms: Term[]): string[] {
  const set = new Set(terms.map((t) => sourceGroup(t.source)))
  return [...set].sort((a, b) => yearOf(b) - yearOf(a) || a.localeCompare(b, 'ko'))
}

const SHORT: [RegExp, string][] = [
  [/^문화체육관광부/, '문체부'],
  [/^행정안전부/, '행안부'],
  [/^법제처/, '법제처'],
  [/^국립국어원/, '국립국어원'],
  [/^자치법규/, '자치법규 정비'],
  [/^필수 개선 행정용어/, '필수 행정용어'],
]

/** 스위치에 보일 짧은 이름. 예: '행정안전부 탈권위·국민소통 용어 순화 (2016)' → '행안부' */
export const shortLabel = (source: string) => SHORT.find(([re]) => re.test(source))?.[1] ?? source.split(/\s+/)[0]
