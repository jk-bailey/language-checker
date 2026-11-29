/** 입력이 링크뿐이거나 대부분 링크인지 본다. 이 도구는 링크의 글을 가져오지 않으므로 본문을 붙여 넣도록 안내한다. */
export function looksLikeUrlOnly(text: string): boolean {
  const t = text.trim()
  if (!t) return false
  const urls = t.match(/(?:https?:\/\/|www\.)\S+/gi) ?? []
  if (!urls.length) return false
  const rest = t.replace(/(?:https?:\/\/|www\.)\S+/gi, '').replace(/\s+/g, '')
  return rest.length < 20
}

export const URL_NOTICE = '링크만으로는 검사할 수 없어요. 기사나 문서의 본문을 복사해 붙여 넣어 주세요.'
