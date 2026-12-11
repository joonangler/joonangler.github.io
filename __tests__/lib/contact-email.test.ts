import fs from 'fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getContactEmail } from '@/lib/constants'

afterEach(() => vi.unstubAllEnvs())

/**
 * 운영 설정 파일의 문의 주소 줄을 판정하는 도우미. 시험은 주소 값을 적지 않고 「메일 꼴인가」 「자리 주소가 아닌가」만 본다.
 * 판정은 순수 함수라 합성 입력으로 틀린 파일을 만들어 실패하는 것을 먼저 본다 — 실제 파일 시험이 공허하게 통과하지 않는다는 근거.
 * 실패 메시지에 파일의 주소가 찍히지 않도록 실제 파일에 대한 단정은 개수·참/거짓·키 이름만 비교한다.
 */
const ADDRESS_KEY = 'NEXT_PUBLIC_AUTHOR_EMAIL'
const isMailShaped = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const isPlaceholder = (v: string) => /[@.]example\.(com|org|net)$/i.test(v) || /^(someone|your\.email|name|user)@/i.test(v)
const isRealAddress = (v: string) => isMailShaped(v) && !isPlaceholder(v)

function judgeEnv(env: string) {
  const lines = env.split('\n').filter((l) => l.startsWith(`${ADDRESS_KEY}=`))
  const value = (lines[0] ?? '').slice(ADDRESS_KEY.length + 1).trim().replace(/^["']|["']$/g, '')
  return {
    count: lines.length,
    real: isRealAddress(value),
    // 「example.com」이 걸린 줄은 값이 아니라 키 이름만 돌려준다
    exampleKeys: env
      .split('\n')
      .filter((l) => l.includes('example.com'))
      .map((l) => l.split('=')[0]),
  }
}

describe('getContactEmail', () => {
  it('throws in production without an address', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv(ADDRESS_KEY, '')
    expect(() => getContactEmail()).toThrow(/NEXT_PUBLIC_AUTHOR_EMAIL/)
  })
  it('returns the address when it is set', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv(ADDRESS_KEY, 'someone@example.com')
    expect(getContactEmail()).toBe('someone@example.com')
  })
  it('is empty outside production when unset — dev and tests do not need an address', () => {
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv(ADDRESS_KEY, '')
    expect(getContactEmail()).toBe('')
  })
})

describe('address judges', () => {
  it('rejects placeholders, empty and non-mail text', () => {
    for (const bad of ['someone@example.com', 'your.email@example.com', 'a@b.example.org', '', 'not-an-address', 'a@b']) {
      expect(isRealAddress(bad), bad).toBe(false)
    }
  })
  it('accepts a mail-shaped address on an ordinary domain', () => {
    for (const good of ['jane.doe@mail.test', 'a+b@sub.domain.dev']) {
      expect(isRealAddress(good), good).toBe(true)
    }
  })
})

describe('env file judge — fed wrong files it says so', () => {
  it('flags the placeholder address', () => {
    expect(judgeEnv(`${ADDRESS_KEY}=someone@example.com\n`)).toMatchObject({ count: 1, real: false, exampleKeys: [ADDRESS_KEY] })
  })
  it('flags a missing address line', () => {
    expect(judgeEnv('NEXT_PUBLIC_SITE_NAME=x\n')).toMatchObject({ count: 0, real: false })
  })
  it('flags a doubled address line', () => {
    expect(judgeEnv(`${ADDRESS_KEY}=jane.doe@mail.test\n${ADDRESS_KEY}=jane.doe@mail.test\n`).count).toBe(2)
  })
  it('flags the word in a comment, naming only the key side of the line', () => {
    expect(judgeEnv(`# keep example.com out\n${ADDRESS_KEY}=jane.doe@mail.test\n`).exampleKeys).toEqual(['# keep example.com out'])
  })
  it('passes one real-looking address and no example.com', () => {
    expect(judgeEnv(`${ADDRESS_KEY}=jane.doe@mail.test\n`)).toEqual({ count: 1, real: true, exampleKeys: [] })
  })
})

describe('the committed production env', () => {
  const verdict = judgeEnv(fs.readFileSync('.env.production', 'utf8'))

  it('sets the contact address exactly once', () => {
    expect(verdict.count).toBe(1)
  })
  it('holds a mail-shaped address that is not a placeholder', () => {
    expect(verdict.real).toBe(true)
  })
  it('example.com appears nowhere — the release check greps for it, so no value or comment may carry the word', () => {
    expect(verdict.exampleKeys).toEqual([])
  })
})
