// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'

const csv = readFileSync('public/sunhwa.csv', 'utf8')
const config = readFileSync('public/config.json', 'utf8')
let files: Record<string, string>

beforeEach(() => {
  files = { 'config.json': config, 'sunhwa.csv': csv }
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const name = url.split('/').pop()!
    return name in files ? new Response(files[name]) : new Response('', { status: 404 })
  }))
  window.matchMedia = (() => ({ matches: true })) as never
  Element.prototype.scrollIntoView = () => {}
  localStorage.clear()
})
afterEach(cleanup)

const marks = (c: HTMLElement) => [...c.querySelectorAll('mark')].map((m) => m.textContent)

it('설정의 예시 글을 검사하고, 밑줄을 눌러 순화어로 바꾼다', async () => {
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelectorAll('mark').length).toBeGreaterThan(10))
  expect(container.querySelector('h1 b')!.textContent).toBe('순화어')
  expect(container.querySelector('.st')!.textContent).toMatch(/순화 대상 \d+건/)
  fireEvent.click(container.querySelector('mark')!)
  fireEvent.click(screen.getByRole('button', { name: '기반 시설' }))
  expect(container.querySelector('.doc')!.textContent).toContain('도시 기반 시설 개선')
  fireEvent.click(screen.getByRole('button', { name: '되돌리기' }))
  expect(container.querySelector('.doc')!.textContent).toContain('도시 인프라 개선')
})

it('초기화하면 빈 입력칸으로 돌아간다', async () => {
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelector('mark')).toBeTruthy())
  fireEvent.click(screen.getByRole('button', { name: '초기화' }))
  expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toBe('')
  expect(screen.getByRole('button', { name: '검사하기' })).toBeTruthy()
})

it('내 목록에 추가한 말이 기본 목록보다 우선하고, 기본 목록을 끌 수 있다', async () => {
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelector('mark')).toBeTruthy())
  const form = container.querySelector('form.add')!
  fireEvent.change(form.querySelector('[name=target]')!, { target: { value: '회의실' } })
  fireEvent.change(form.querySelector('[name=replacement]')!, { target: { value: '모임방' } })
  fireEvent.submit(form)
  expect(marks(container)).toContain('회의실')
  expect(JSON.parse(localStorage.getItem('sunhwa-my-list')!)[0].target).toBe('회의실')

  fireEvent.click(screen.getByLabelText(/공공기관 순화어/))
  expect(marks(container)).toEqual(['회의실'])
})

it('붙여 넣은 엑셀 표를 내 목록으로 불러온다', async () => {
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelector('mark')).toBeTruthy())
  fireEvent.change(screen.getByLabelText('목록 붙여넣기'), { target: { value: '대상어\t순화어\n관계자\t담당자\n전문가\t아는 이' } })
  fireEvent.click(screen.getByRole('button', { name: '붙여 넣은 내용 추가' }))
  expect(screen.getByText(/2개를 읽어/)).toBeTruthy()
  expect(marks(container)).toEqual(expect.arrayContaining(['관계자', '전문가']))
})

it('설정 파일이 없어도 기본값과 기본 목록으로 동작한다', async () => {
  delete files['config.json']
  const { container } = render(<App />)
  expect(container.querySelector('textarea')).toBeTruthy()
  await waitFor(() => expect(screen.getByText(`${csv.trim().split('\n').length - 1}개`)).toBeTruthy())
})

it('링크만 붙여 넣으면 본문을 붙여 넣으라고 안내한다', async () => {
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelector('mark')).toBeTruthy())
  fireEvent.click(screen.getByRole('button', { name: '초기화' }))
  fireEvent.change(container.querySelector('textarea')!, { target: { value: 'https://news.example.com/a/1' } })
  fireEvent.click(screen.getByRole('button', { name: '검사하기' }))
  expect(container.querySelector('.st')!.textContent).toMatch(/본문을 복사해 붙여 넣어/)
  expect(container.querySelector('textarea')).toBeTruthy()
})

it('두 번째 방문부터는 빈 입력칸과 예시 넣기 버튼을 보여 준다', async () => {
  localStorage.setItem('sunhwa-visited', 'true')
  const { container } = render(<App />)
  const btn = await screen.findByRole('button', { name: '예시 넣기' })
  expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toBe('')
  fireEvent.click(btn)
  expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toContain('로드맵')
  fireEvent.click(screen.getByRole('button', { name: '검사하기' }))
  expect(container.querySelectorAll('mark').length).toBeGreaterThan(10)
})
