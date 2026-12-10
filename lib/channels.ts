/**
 * 소개·문의·바닥에 보이는 채널. 주소가 없는 채널은 뺀다. note는 소개에 보이는 「무엇을 올리는 곳인지」 한 줄.
 * NEXT_PUBLIC_*는 빌드에 박히려면 process.env.NEXT_PUBLIC_X로 직접 읽어야 한다.
 */

export interface Channel {
  id: 'github' | 'threads' | 'youtube' | 'instagram'
  name: string
  href: string
  note: string
}

export function getChannels(): Channel[] {
  const all: (Omit<Channel, 'href'> & { href: string | undefined })[] = [
    { id: 'github', name: 'GitHub', href: process.env.NEXT_PUBLIC_GITHUB_URL, note: '이 홈페이지와 공개한 코드가 있습니다.' },
    { id: 'threads', name: '스레드', href: process.env.NEXT_PUBLIC_THREADS_URL, note: '만드는 과정을 짧게 적습니다.' },
  ]
  return all.filter((c): c is Channel => Boolean(c.href))
}
