import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * 블로그 화면의 제목(h1)과 그 밑 한 줄. 크기 · 굵기 · 자간 · 정렬은 사이트의 서비스 「준비 중」 화면과 같은 규칙(.blog-head)이다.
 * aside는 제목 옆에 붙는 것(태그 상세의 태그 표시). 한 줄이 없으면 제목만 그린다.
 */
export function BlogHead({
  title,
  lead,
  aside,
  className,
}: {
  title: string
  lead?: string
  aside?: ReactNode
  className?: string
}) {
  const heading = <h1 className="text-balance">{title}</h1>
  return (
    <div className={cn('blog-head', className)}>
      {aside ? (
        <div className="flex flex-wrap items-center gap-3">
          {heading}
          {aside}
        </div>
      ) : (
        heading
      )}
      {lead && <p className="blog-head__lead">{lead}</p>}
    </div>
  )
}
