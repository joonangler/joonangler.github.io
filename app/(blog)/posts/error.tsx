'use client'

import { useEffect } from 'react'

export default function PostsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // 에러를 로깅 서비스에 전송할 수 있습니다
    console.error('Posts page error:', error)
  }, [error])

  return (
    <div className="site-wrap blog-main">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground mb-4">
          글을 불러오는 중 오류가 발생했습니다
        </h2>
        <p className="text-muted-foreground mb-6">
          일시적인 문제일 수 있습니다. 다시 시도해 주세요.
        </p>
        <button
          type="button"
          onClick={reset}
          className="btn btn-primary posts-error__retry"
        >
          다시 시도
        </button>
      </div>
    </div>
  )
}
