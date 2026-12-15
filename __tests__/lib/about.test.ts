import { describe, expect, it } from 'vitest'
import { aboutRoles } from '@/lib/about'
import { ABOUT_PAGE } from '@/content/site'

const leads = (n: number) => aboutRoles(n).map((r) => r.lead)

describe('about roles', () => {
  it('writes 기록하려 합니다 while nothing is published', () => {
    expect(leads(0)).toEqual(['만들어 운영합니다.', '기록하려 합니다.'])
  })
  it('keeps the upcoming record paragraph as written', () => {
    const r = aboutRoles(0)[1]
    expect(`${r.lead} ${r.body.text}`).toBe(
      '기록하려 합니다. 만들고 운영하며 겪은 것을 글로 남기려 합니다. 잘된 것과 안 된 것을 함께 적겠습니다.',
    )
  })
  it('writes 기록합니다 once a post is out', () => {
    expect(leads(1)).toEqual(['만들어 운영합니다.', '기록합니다.'])
    expect(leads(12)[1]).toBe('기록합니다.')
  })
  it('has no take-work line at all', () => {
    expect(Object.keys(ABOUT_PAGE.roles)).toEqual(['make', 'record', 'recordUpcoming'])
    const all = [0, 1].flatMap((n) => aboutRoles(n).map((r) => `${r.lead} ${r.body.text}`)).join('\n')
    expect(all).not.toContain('일을 맡습니다')
  })
})
