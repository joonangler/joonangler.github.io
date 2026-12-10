import readingTime from 'reading-time'
import type { ReadingTime } from '@/types/post'

/**
 * 글 본문의 읽는 시간. 글자(text)와 숫자 값(minutes)이 같은 정의에서 나온다.
 * 합계를 내는 곳(시리즈 총 읽는 시간, 블로그 통계)이 숫자 값을 더한다.
 */
export function computeReadingTime(content: string): ReadingTime {
  const result = readingTime(content)
  // 올림 전 값이 0인 글(본문이 빈 글)도 1분으로 센다 — 글자가 「1분」이라 하면서 합계에는 0을 더하지 않게
  const minutes = Math.max(1, Math.ceil(result.minutes))
  return {
    text: `읽는 데 ${minutes}분`,
    minutes,
    time: result.time,
    words: result.words,
  }
}
