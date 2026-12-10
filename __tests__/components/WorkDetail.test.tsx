import path from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { WorkSections } from '@/components/work/WorkSections'
import { WorkShots } from '@/components/work/WorkShots'
import { PageBand } from '@/components/site/PageBand'
import { generateStaticParams, generateMetadata } from '@/app/work/[slug]/page'
import { getWorkBySlug } from '@/lib/work'

const emptyDir = path.join(__dirname, '../fixtures/work-empty') // .mdx가 없는 폴더

afterEach(() => {
  vi.unstubAllEnvs()
})

const names = ['무엇', '왜', '맡은 범위', '화면', '쓴 기술', '주소']
const one = getWorkBySlug('one')!
const two = getWorkBySlug('two')!

describe('WorkSections', () => {
  it('draws every section in order', () => {
    render(<WorkSections work={one} body={<p>본문</p>} />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(names)
    expect(screen.getByText('본문')).toBeTruthy()
    expect(screen.getByText(one.why)).toBeTruthy()
    expect(screen.getByText(one.role)).toBeTruthy()
  })
  it('draws the first title without scroll reveal — it sits in the first screen', () => {
    render(<WorkSections work={one} body={<p>본문</p>} />)
    const titles = screen.getAllByRole('heading', { level: 2 })
    expect(titles[0].classList.contains('reveal')).toBe(false)
    expect(titles.slice(1).map((h) => h.classList.contains('reveal'))).toEqual(titles.slice(1).map(() => true)) // 나머지는 걸려 있다 — 0개면 위 단정이 공허하다
  })
  it('has no address section without a url', () => {
    render(<WorkSections work={two} body={<p>본문</p>} />)
    expect(screen.queryByRole('heading', { name: '주소' })).toBeNull()
  })
  it('links the address by its host in the same tab', () => {
    render(<WorkSections work={one} body={null} />)
    const a = screen.getByRole('link', { name: 'example.com' })
    expect(a.getAttribute('href')).toBe('https://example.com')
    expect(a.getAttribute('target')).toBeNull()
  })
})

describe('WorkShots', () => {
  it('lazy-loads shots with their real size and marks tall ones', () => {
    const { container } = render(<WorkShots shots={one.shots} />)
    const imgs = container.querySelectorAll('img')
    expect([...imgs].map((i) => [i.getAttribute('width'), i.getAttribute('height'), i.getAttribute('loading'), i.getAttribute('alt')])).toEqual(
      one.shots.map((s) => [String(s.width), String(s.height), 'lazy', s.alt]),
    )
    expect(container.querySelectorAll('.work-shot--tall')).toHaveLength(1)
  })
})

describe('PageBand kicker', () => {
  it('band puts the kicker right before the title', () => {
    render(<PageBand kicker="직접 운영" title="첫째 작업" lead="l" />)
    expect(screen.getByRole('heading', { level: 1 }).previousElementSibling!.textContent).toBe('직접 운영')
  })
  it('band without kicker is unchanged', () => {
    const { container } = render(<PageBand title="t" lead="l" />)
    expect(container.querySelector('.page-band__kicker')).toBeNull()
  })
})

describe('work page', () => {
  it('builds a page per fixture work', async () => expect(await generateStaticParams()).toEqual([{ slug: 'one' }, { slug: 'two' }]))
  it('stops the build when there is no work at all', async () => {
    vi.stubEnv('WORK_DIR', emptyDir)
    await expect(generateStaticParams()).rejects.toThrow(/작업이 하나도 없다/)
  })
  it('takes title and description from the work', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'one' }) })
    expect(meta.title).toBe('첫째 작업')
    expect(meta.description).toBe(one.summary)
  })
})
