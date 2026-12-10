'use client'

// 1. React & Next.js
import { useState } from 'react'
import Link from 'next/link'

// 2. External libraries
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react'

// 3. Internal libraries
import { cn } from '@/lib/utils'

// 4. Types
import { type SeriesNavigation } from '@/types/post'

interface SeriesNavProps {
  navigation: SeriesNavigation
}

/**
 * 시리즈 네비게이션 컴포넌트
 *
 * 시리즈 내의 이전/다음 포스트로 이동할 수 있는 네비게이션과
 * 진행률, 전체 포스트 목록을 제공합니다.
 *
 * @example
 * <SeriesNavBottom navigation={seriesNavigation} />
 */
export function SeriesNavBottom({ navigation }: SeriesNavProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { previous, next, current, series } = navigation

  return (
    <div className="mt-20 mb-8 rounded-2xl border border-border bg-card">
      {/* 이전/다음 네비게이션 */}
      <div className="grid grid-cols-2 divide-x divide-border">
        {/* 이전 포스트 */}
        {previous ? (
          <Link
            href={`/posts/${previous.slug}`}
            className="group flex items-center gap-3 rounded-tl-box-inner p-6 transition-colors hover:bg-lift"
          >
            <ChevronLeft className="h-5 w-5 shrink-0 text-ink-3 transition-transform group-hover:-translate-x-1" />
            <div className="flex-1 text-left">
              <p className="text-xs font-medium text-muted-foreground">
                이전 글
              </p>
              <p className="mt-1 line-clamp-2 text-sm font-medium text-foreground">
                {previous.title}
              </p>
              {previous.seriesOrder && (
                <p className="mt-1 text-xs text-ink-3">
                  {previous.seriesOrder}편
                </p>
              )}
            </div>
          </Link>
        ) : (
          <div className="flex items-center justify-center p-6 text-ink-3">
            <p className="text-sm">첫 글입니다</p>
          </div>
        )}

        {/* 다음 포스트 */}
        {next ? (
          <Link
            href={`/posts/${next.slug}`}
            className="group flex items-center gap-3 rounded-tr-box-inner p-6 transition-colors hover:bg-lift"
          >
            <div className="flex-1 text-right">
              <p className="text-xs font-medium text-muted-foreground">
                다음 글
              </p>
              <p className="mt-1 line-clamp-2 text-sm font-medium text-foreground">
                {next.title}
              </p>
              {next.seriesOrder && (
                <p className="mt-1 text-xs text-ink-3">
                  {next.seriesOrder}편
                </p>
              )}
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-ink-3 transition-transform group-hover:translate-x-1" />
          </Link>
        ) : (
          <div className="flex items-center justify-center p-6 text-ink-3">
            <p className="text-sm">마지막 글입니다</p>
          </div>
        )}
      </div>

      {/* 전체 목록 토글 */}
      <div className="border-t border-border">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            'flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-lift',
            // 접혀 있으면 이 줄이 상자 바닥 모서리에 닿는다
            !isExpanded && 'rounded-b-box-inner'
          )}
          aria-expanded={isExpanded}
          aria-controls="series-posts-list"
        >
          <span className="text-sm font-medium text-muted-foreground">
            이 시리즈의 글 모두 보기
          </span>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-ink-3" />
          ) : (
            <ChevronDown className="h-4 w-4 text-ink-3" />
          )}
        </button>

        {/* 전체 포스트 목록 */}
        {isExpanded && (
          <div
            id="series-posts-list"
            className="border-t border-border"
          >
            <ul className="divide-y divide-border [&>li:last-child>*]:rounded-b-box-inner">
              {series.posts.map((post) => {
                const isCurrent = post.slug === current.slug
                return (
                  <li key={post.slug}>
                    {isCurrent ? (
                      <div className="flex items-center gap-4 bg-reading px-6 py-3">
                        <span className="shrink-0 text-sm font-semibold text-foreground">
                          {post.seriesOrder || '?'}
                        </span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground">
                            {post.title}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            읽는 중
                          </p>
                        </div>
                      </div>
                    ) : (
                      <Link
                        href={`/posts/${post.slug}`}
                        className={cn(
                          'flex items-center gap-4 px-6 py-3 transition-colors',
                          'hover:bg-lift'
                        )}
                      >
                        <span className="shrink-0 text-sm font-medium text-muted-foreground">
                          {post.seriesOrder || '?'}
                        </span>
                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground hover:text-foreground">
                            {post.title}
                          </p>
                        </div>
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
