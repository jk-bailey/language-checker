/** public/config.json 의 형식. 파일이 없거나 일부가 빠져도 기본값으로 동작한다. */
export interface SiteConfig {
  title: string
  /** <꺾쇠> 안의 말은 강조색으로 표시된다 */
  heading: string
  subtitle: string
  defaultList: { name: string; file: string; note: string } | null
  sampleText: string
}

export const DEFAULT_CONFIG: SiteConfig = {
  title: '순화어 점검기',
  heading: '우리말 <순화어> 점검',
  subtitle: '글을 붙여 넣고 검사하면 다듬을 표현에 밑줄이 그어집니다. 밑줄을 누르면 권장 표현이 나옵니다.',
  defaultList: { name: '공공기관 순화어', file: 'sunhwa.csv', note: '' },
  sampleText: '',
}

export function mergeConfig(raw: unknown): SiteConfig {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<SiteConfig>
  const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d)
  const dl = r.defaultList === null ? null
    : r.defaultList && typeof r.defaultList === 'object'
      ? { name: str(r.defaultList.name, '공공기관 순화어'), file: str(r.defaultList.file, 'sunhwa.csv'), note: str(r.defaultList.note, '') }
      : DEFAULT_CONFIG.defaultList
  return {
    title: str(r.title, DEFAULT_CONFIG.title),
    heading: str(r.heading, DEFAULT_CONFIG.heading),
    subtitle: str(r.subtitle, DEFAULT_CONFIG.subtitle),
    defaultList: dl,
    sampleText: str(r.sampleText, ''),
  }
}

/** '우리말 <순화어> 점검' → [['우리말 ', false], ['순화어', true], [' 점검', false]] */
export function splitAccent(s: string): [string, boolean][] {
  return s.split(/(<[^>]*>)/).filter(Boolean).map((p) => (p.startsWith('<') && p.endsWith('>') ? [p.slice(1, -1), true] : [p, false]))
}
