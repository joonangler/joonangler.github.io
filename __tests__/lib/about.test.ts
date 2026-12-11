import { describe, expect, it } from 'vitest'
import { aboutRoles } from '@/lib/about'
import { ABOUT_PAGE } from '@/content/site'

const leads = (n: number) => aboutRoles(n).map((r) => r.lead)

describe('about roles', () => {
  it('writes 기록하려 합니다 while nothing is published', () => {
    expect(leads(0)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록하려 합니다.'])
  })
  it('keeps the upcoming record paragraph as written', () => {
    const r = aboutRoles(0)[2]
    expect(`${r.lead} ${r.body.text}`).toBe(
      '기록하려 합니다. 만들고 운영하며 겪은 것을 글로 남기려 합니다. 잘된 것과 안 된 것을 함께 적겠습니다.',
    )
  })
  it('writes 기록합니다 once a post is out', () => {
    expect(leads(1)).toEqual(['만들어 운영합니다.', '일을 맡습니다.', '기록합니다.'])
    expect(leads(12)[2]).toBe('기록합니다.')
  })
  // 사용자 답(2026-12-11)의 문장 — 글자까지. 서비스가 있든 없든 이 한 문장이다
  it('writes the take line as the one confirmed sentence', () => {
    const r = aboutRoles(1)[1]
    expect(`${r.lead} ${r.body.text}`).toBe(
      '일을 맡습니다. 홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.',
    )
  })
  it('keeps no pending variant of the take line', () => {
    expect(Object.keys(ABOUT_PAGE.roles)).toEqual(['make', 'take', 'record', 'recordUpcoming'])
  })
})
