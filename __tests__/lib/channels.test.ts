import { afterEach, describe, expect, it, vi } from 'vitest'
import { getChannels } from '@/lib/channels'

afterEach(() => vi.unstubAllEnvs())

describe('channels', () => {
  it('drops channels without a url', () => {
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/joonangler')
    vi.stubEnv('NEXT_PUBLIC_THREADS_URL', '')
    expect(getChannels().map((c) => c.name)).toEqual(['GitHub'])
  })
  it('says what each channel is for', () => {
    vi.stubEnv('NEXT_PUBLIC_GITHUB_URL', 'https://github.com/example')
    vi.stubEnv('NEXT_PUBLIC_THREADS_URL', 'https://example.com/threads')
    expect(getChannels().map((c) => [c.name, c.note])).toEqual([
      ['GitHub', '이 홈페이지와 공개한 코드가 있습니다.'],
      ['스레드', '만드는 과정을 짧게 적습니다.'],
    ])
  })
})
