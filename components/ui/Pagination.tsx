import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * 좁은 화면(lg 미만)에서 누르는 자리를 44px로 — 모양은 36px 그대로 두고 보이지 않는 덧면(::after)으로 넓힌다.
 * 사이트 내비의 메뉴 단추와 같은 방법이다. 칸 사이 간격이 8px이라 이웃 덧면은 맞닿기만 하고 겹치지 않는다.
 * 덧면은 padding box 기준이라 테두리 1px을 더해 5px씩 내민다.
 */
const HIT_44 = "max-lg:relative max-lg:after:absolute max-lg:after:-inset-[5px] max-lg:after:content-['']"

interface PaginationProps {
  currentPage: number
  totalPages: number
  basePath: string
  className?: string
}

/**
 * 페이지네이션 컴포넌트
 *
 * URL 쿼리 파라미터를 사용하는 서버 사이드 페이지네이션 UI입니다.
 *
 * @example
 * <Pagination currentPage={1} totalPages={5} basePath="/posts" />
 */
export function Pagination({
  currentPage,
  totalPages,
  basePath,
  className,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }

  // 페이지 번호 생성 로직
  const getPageNumbers = () => {
    const pages: (number | '...')[] = []

    if (totalPages <= 7) {
      // 7페이지 이하면 모두 표시
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // 7페이지 초과 시 생략 표시
      if (currentPage <= 3) {
        // 시작 부분
        pages.push(1, 2, 3, 4, '...', totalPages)
      } else if (currentPage >= totalPages - 2) {
        // 끝 부분
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
      } else {
        // 중간 부분
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages)
      }
    }

    return pages
  }

  const pages = getPageNumbers()

  const getPageUrl = (page: number) => {
    if (page === 1) {
      return basePath
    }
    return `${basePath}?page=${page}`
  }

  return (
    <nav
      className={cn('flex items-center justify-center gap-2', className)}
      aria-label="페이지 이동"
    >
      {/* 이전 페이지 */}
      {currentPage > 1 ? (
        <Link
          href={getPageUrl(currentPage - 1)}
          className={cn('inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-lift focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background', HIT_44)}
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
      ) : (
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-ink-3">
          <ChevronLeft className="h-4 w-4" />
        </div>
      )}

      {/* 페이지 번호 */}
      {pages.map((page, index) => {
        if (page === '...') {
          return (
            <span
              key={`ellipsis-${index}`}
              className="inline-flex h-9 w-9 items-center justify-center text-muted-foreground"
            >
              ...
            </span>
          )
        }

        const isCurrentPage = page === currentPage

        return (
          <Link
            key={page}
            href={getPageUrl(page)}
            className={cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-full border font-medium transition-colors',
              HIT_44,
              isCurrentPage
                ? 'border-primary bg-primary text-primary-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
                : 'border-border bg-card text-muted-foreground hover:bg-lift focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
            )}
            aria-label={isCurrentPage ? `${page}페이지, 현재 페이지` : `${page}페이지로 이동`}
            aria-current={isCurrentPage ? 'page' : undefined}
          >
            {page}
          </Link>
        )
      })}

      {/* 다음 페이지 */}
      {currentPage < totalPages ? (
        <Link
          href={getPageUrl(currentPage + 1)}
          className={cn('inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-lift focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background', HIT_44)}
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <div className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-ink-3">
          <ChevronRight className="h-4 w-4" />
        </div>
      )}
    </nav>
  )
}
