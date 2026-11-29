// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'

const csv = readFileSync('public/sunhwa.csv', 'utf8')
const config = readFileSync('public/config.json', 'utf8')
let files: Record<string, string>

beforeEach(() => {
  localStorage.clear()
  files = { 'config.json': config, 'sunhwa.csv': csv }
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const name = url.split('/').pop()!
    return name in files ? new Response(files[name]) : new Response('', { status: 404 })
  }))
  window.matchMedia = (() => ({ matches: true })) as never
  Element.prototype.scrollIntoView = () => {}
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



it('설정 파일이 없어도 기본값과 기본 목록으로 동작한다', async () => {
  delete files['config.json']
  const { container } = render(<App />)
  expect(container.querySelector('textarea')).toBeTruthy()
  await waitFor(() => expect(container.querySelector('.st')!.textContent).toBe('글을 붙여 넣으세요'))
  fireEvent.change(container.querySelector('textarea')!, { target: { value: '로드맵을 발표했다' } })
  fireEvent.click(screen.getByRole('button', { name: '검사하기' }))
  expect(container.querySelector('mark')!.textContent).toBe('로드맵')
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

it('출처 스위치를 끄면 그 출처의 단어는 검사하지 않는다', async () => {
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelector('mark')).toBeTruthy())
  const marks = () => [...container.querySelectorAll('mark')].map((m) => m.textContent)
  expect(marks()).toContain('인프라')
  const sw = screen.getByRole('switch', { name: /행정안전부/ })
  fireEvent.click(sw)
  expect(marks()).not.toContain('인프라')
  expect(marks()).toContain('로드맵')
  fireEvent.click(sw)
  expect(marks()).toContain('인프라')
})

it('내 목록 파일을 올리면 함께 검사하고, 스위치로 끌 수 있다', async () => {
  const { container } = render(<App />)
  await waitFor(() => expect(container.querySelector('mark')).toBeTruthy())
  const marks = () => [...container.querySelectorAll('mark')].map((m) => m.textContent)
  expect(screen.queryByRole('switch', { name: /내 목록/ })).toBeNull()
  // jsdom의 File에는 arrayBuffer가 없어 FileReader로 채운다
  if (!Blob.prototype.arrayBuffer) Blob.prototype.arrayBuffer = function (this: Blob) { return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result as ArrayBuffer); r.readAsArrayBuffer(this) }) }
  const file = new File(['대상어,순화어\n대회의실,큰 회의실\n벤치마킹,본따르기\n'], '우리기관.csv', { type: 'text/csv' })
  fireEvent.change(screen.getByLabelText('내 목록 파일'), { target: { files: [file] } })
  await waitFor(() => expect(marks()).toContain('대회의실'))
  expect(screen.getByText(/2개를 불러왔습니다/)).toBeTruthy()
  expect(JSON.parse(localStorage.getItem('sunhwa-my-list')!).length).toBe(2)
  fireEvent.click(screen.getByRole('switch', { name: /내 목록/ }))
  expect(marks()).not.toContain('대회의실')
})
