'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const BACK_MS = 2000

// 하이드레이션 전(서버 HTML · 하이드레이션 중)에는 false, 그 뒤에는 true — 바뀌지 않는 값이라 구독할 것이 없다
const noSubscribe = () => () => {}
const useHydrated = () =>
  useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  )

/**
 * 프로필 띠의 「이메일」 — 낱말 하나. 주소 글자는 화면에 내지 않는다.
 * - 스크립트가 있으면(html.js) 단추가 보이고, 누르면 주소를 복사해 낱말이 잠깐 「복사했습니다」로 바뀐 뒤 돌아온다. 보조 기술에는 「메일 주소를 복사했습니다」를 알린다.
 * - 클립보드를 쓸 수 없거나 거절되면 조용히 실패하지 않고 주소 글자를 펼쳐 선택한 뒤 안내한다.
 * - 스크립트가 없으면(또는 숨김 안전 장치가 js를 떼면) 같은 낱말이 메일 링크로 남는다 — 모양은 html.js 아래에서만 바꾼다(globals.css).
 * - 하이드레이션이 끝나 data-ready가 붙기 전에도 메일 링크로 남는다 — 번들이 실리는 동안 눌러도 아무 일 없는 단추가 보이지 않게.
 * - 단추의 접근 이름은 「이메일 주소 복사」다 — 보이는 글자 「이메일」로 시작해 음성 입력으로도 부를 수 있고, 누르면 메일 앱이 아니라 복사라는 것을 미리 알린다.
 */
export function EmailWord({ email }: { email: string }) {
  const addressRef = useRef<HTMLSpanElement>(null)
  const ready = useHydrated()
  const [copied, setCopied] = useState(false)
  const [revealed, setRevealed] = useState(false)
  // 같은 문구가 다시 나와도 보조 기술이 다시 읽도록, 결과마다 새 노드를 꽂는다(key가 바뀌면 React가 노드를 새로 만든다)
  const [status, setStatus] = useState({ text: '', n: 0 })
  const announce = (text: string) => setStatus((s) => ({ text, n: s.n + 1 }))
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  // 펼친 주소는 그려진 뒤에 선택한다 — 실패가 되풀이되면(status.n) 다시 선택한다
  useEffect(() => {
    const el = addressRef.current
    const sel = window.getSelection()
    if (!revealed || !el || !sel) return
    const range = document.createRange()
    range.selectNodeContents(el)
    sel.removeAllRanges()
    sel.addRange(range)
  }, [revealed, status.n])

  async function copy() {
    clearTimeout(timer.current)
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard')
      await navigator.clipboard.writeText(email)
      setCopied(true)
      announce('메일 주소를 복사했습니다')
      timer.current = setTimeout(() => setCopied(false), BACK_MS)
    } catch {
      setCopied(false)
      setRevealed(true)
      announce('주소를 선택했습니다. 복사해 주세요')
    }
  }

  return (
    <>
      <a href={`mailto:${email}`} className="about-link email-word__link" data-ready={ready || undefined}>
        이메일
      </a>
      <button
        type="button"
        className="about-link email-word__button"
        aria-label="이메일 주소 복사"
        data-ready={ready || undefined}
        data-copied={copied || undefined}
        onClick={copy}
      >
        {copied ? '복사했습니다' : '이메일'}
      </button>
      {revealed && (
        <span ref={addressRef} className="email-word__address">
          {email}
        </span>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        <span key={status.n}>{status.text}</span>
      </span>
    </>
  )
}
