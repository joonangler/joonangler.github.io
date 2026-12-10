import { describe, expect, it } from 'vitest'
import { aboutRoles } from '@/lib/about'
import { ABOUT_PAGE } from '@/content/site'

const leads = (n: number, s: number) => aboutRoles(n, s).map((r) => r.lead)

describe('about roles', () => {
  it('writes 기록하려 합니다 while nothing is published', () => {
    expect(leads(0, 1)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록하려 합니다.'])
  })
  it('keeps the upcoming record paragraph as written', () => {
    const r = aboutRoles(0, 1)[2]
    expect(`${r.lead} ${r.body.text}`).toBe(
      '기록하려 합니다. 만들고 운영하며 겪은 것을 글로 남기려 합니다. 잘된 것과 안 된 것을 함께 적겠습니다.',
    )
  })
  it('writes 기록합니다 once a post is out', () => {
    expect(leads(1, 1)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록합니다.'])
    expect(leads(12, 1)[2]).toBe('기록합니다.')
  })
  it('writes the pending take line while there is no service', () => {
    expect(ABOUT_PAGE.roles.takeUpcoming.body.text).not.toBe(ABOUT_PAGE.roles.take.body.text)
    expect(aboutRoles(1, 0)[1]).toBe(ABOUT_PAGE.roles.takeUpcoming)
  })
  it('writes the take line once a service exists', () => {
    expect(aboutRoles(1, 1)[1]).toBe(ABOUT_PAGE.roles.take)
    expect(aboutRoles(0, 2)[1]).toBe(ABOUT_PAGE.roles.take)
  })
  it('marks only the pending take line provisional', () => {
    const marked = Object.entries(ABOUT_PAGE.roles)
      .filter(([, r]) => r.body.provisional)
      .map(([k]) => k)
    expect(marked).toEqual(['takeUpcoming'])
  })
})
