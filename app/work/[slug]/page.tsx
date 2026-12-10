import { type Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { getPageMetadata } from '@/lib/seo'
import { getAllWork, getWorkBySlug, workKindLabel } from '@/lib/work'
import { mdxComponents } from '@/components/mdx/MDXComponents'
import { mdxOptions } from '@/lib/mdx'
import { PageBand } from '@/components/site/PageBand'
import { WorkSections } from '@/components/work/WorkSections'

interface WorkPageProps {
  params: Promise<{ slug: string }>
}

// generateStaticParams에서 반환되지 않은 경로는 404
export const dynamicParams = false

/** 작업이 0개면 빌드를 멈춘다 — 작업이 없는 사이트는 공개하지 않으므로 자리채움 경로를 두지 않는다. */
export async function generateStaticParams() {
  const works = getAllWork()
  if (works.length === 0) throw new Error('content/work에 작업이 하나도 없다')
  return works.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: WorkPageProps): Promise<Metadata> {
  const { slug } = await params
  const work = getWorkBySlug(slug)
  if (!work) return { title: '작업을 찾을 수 없습니다', robots: { index: false, follow: false } }
  return getPageMetadata({ title: work.title, description: work.summary, path: `/work/${slug}/` })
}

/** 작업 사례(설계 §7): 낮은 띠(「직접 운영」 표시·작업 이름·한 줄) → 구역 여섯. 구역 짜임은 WorkSections가 맡는다. */
export default async function WorkDetailPage({ params }: WorkPageProps) {
  const { slug } = await params
  const work = getWorkBySlug(slug)
  if (!work) notFound()

  const body = (
    <article className="prose max-w-none">
      <MDXRemote source={work.body} components={mdxComponents} options={mdxOptions} />
    </article>
  )

  return (
    <>
      <PageBand kicker={workKindLabel(work.kind)} title={work.title} lead={work.summary} />
      <WorkSections work={work} body={body} />
    </>
  )
}
