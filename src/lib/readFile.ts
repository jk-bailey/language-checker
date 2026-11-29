import { parseTable } from './parseTable'
import type { Term } from './types'

/** CSV·TSV·TXT·XLSX 파일을 읽어 목록으로 바꾼다. 엑셀 읽기 도구는 필요할 때만 불러온다. */
export async function readListFile(file: File): Promise<{ terms: Term[]; text: string }> {
  if (/\.xlsx$/i.test(file.name)) {
    const { default: readXlsx } = await import('read-excel-file')
    const rows = await readXlsx(file)
    const text = rows.map((r) => r.map((c) => (c == null ? '' : String(c).replace(/[\t\n]/g, ' '))).join('\t')).join('\n')
    return { terms: parseTable(text), text }
  }
  const buf = await file.arrayBuffer()
  let text = new TextDecoder('utf-8').decode(buf)
  // 엑셀 "CSV(쉼표로 분리)"로 저장한 파일은 EUC-KR일 수 있다
  if (text.includes('�')) text = new TextDecoder('euc-kr').decode(buf)
  return { terms: parseTable(text), text }
}
