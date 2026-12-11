import { BlogSectionNav } from '@/components/blog/BlogSectionNav'

/**
 * 블로그 묶음 경로 — 띠 없는 사이트 화면과 같이 떠 있는 내비 아래로 내용을 내리고(.page-clear),
 * 제목 위에 하위 길 한 줄을 단다.
 */
export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-clear">
      <BlogSectionNav />
      {children}
    </div>
  )
}
