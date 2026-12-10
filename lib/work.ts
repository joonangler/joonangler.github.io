import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'

/**
 * 작업 자료. 항목 하나가 `content/work/<slug>.mdx` 하나다(슬러그는 파일 이름).
 * 테스트는 `WORK_DIR`로 fixtures를 가리킨다 — 부를 때마다 읽어 `vi.stubEnv`가 먹는다.
 */

export type WorkKind = 'own' | 'client'

export interface WorkShot {
  src: string
  alt: string
  width: number
  height: number
}

/** `body`는 사례의 「무엇」, 나머지 칸이 「왜」·「맡은 범위」·「쓴 기술」·「화면」이다. */
export interface Work {
  slug: string
  title: string
  summary: string
  kind: WorkKind
  order: number
  cover: string
  coverAlt: string
  url?: string
  why: string
  role: string
  stack: string[]
  shots: WorkShot[]
  body: string
}

const SHOT_KEYS = ['src', 'alt', 'width', 'height']

function workDir(): string {
  return process.env.WORK_DIR ?? path.join(process.cwd(), 'content', 'work')
}

function requireString(data: Record<string, unknown>, key: string, file: string, where = ''): string {
  const v = data[key]
  if (typeof v !== 'string' || v.trim() === '') throw new Error(`${file}: ${where}'${key}' 값이 없습니다`)
  return v
}

function requirePositiveInt(data: Record<string, unknown>, key: string, file: string, where: string): number {
  const v = data[key]
  if (typeof v !== 'number' || !Number.isInteger(v) || v <= 0) throw new Error(`${file}: ${where}'${key}'는 양의 정수입니다`)
  return v
}

function readStack(data: Record<string, unknown>, file: string): string[] {
  const v = data.stack
  if (!Array.isArray(v) || v.length === 0 || v.some((x) => typeof x !== 'string' || x.trim() === '')) {
    throw new Error(`${file}: 'stack'은 글자 하나 이상의 목록입니다`)
  }
  return v as string[]
}

function readShots(data: Record<string, unknown>, slug: string, file: string): WorkShot[] {
  const v = data.shots
  if (!Array.isArray(v) || v.length === 0) throw new Error(`${file}: 'shots'는 캡처 하나 이상의 목록입니다`)
  return v.map((raw, i) => {
    const where = `shots[${i}]의 `
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new Error(`${file}: 'shots'의 ${i}번째 항목이 칸을 가진 개체가 아닙니다`)
    const shot = raw as Record<string, unknown>
    // 따옴표 없는 대체 글이 쉼표에서 끊기면 뒤 조각이 값 null인 키로 붙는다 — 조용히 반쪽 글자가 나가지 않게 키 이름으로 멈춘다
    for (const key of Object.keys(shot)) {
      if (!SHOT_KEYS.includes(key)) throw new Error(`${file}: shots[${i}]에 알 수 없는 칸 '${key}'가 있습니다(쉼표가 든 대체 글은 따옴표로 감쌉니다)`)
    }
    const src = requireString(shot, 'src', file, where)
    if (!src.startsWith(`/work/${slug}/`)) throw new Error(`${file}: ${where}'src'는 /work/${slug}/로 시작합니다`)
    return {
      src,
      alt: requireString(shot, 'alt', file, where),
      width: requirePositiveInt(shot, 'width', file, where),
      height: requirePositiveInt(shot, 'height', file, where),
    }
  })
}

export function getAllWork(): Work[] {
  const dir = workDir()
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.mdx'))
    .map((file) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, file), 'utf8'))
      const kind = data.kind
      if (kind !== 'own' && kind !== 'client') throw new Error(`${file}: 'kind'는 own 또는 client입니다`)
      if (typeof data.order !== 'number') throw new Error(`${file}: 'order'는 숫자입니다`)
      const slug = file.replace(/\.mdx$/, '')
      const work: Work = {
        slug,
        title: requireString(data, 'title', file),
        summary: requireString(data, 'summary', file),
        kind,
        order: data.order,
        cover: requireString(data, 'cover', file),
        coverAlt: requireString(data, 'coverAlt', file),
        why: requireString(data, 'why', file),
        role: requireString(data, 'role', file),
        stack: readStack(data, file),
        shots: readShots(data, slug, file),
        body: requireString({ body: content }, 'body', file),
      }
      if (typeof data.url === 'string' && data.url) work.url = data.url
      return work
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug))
}

export function workKindLabel(kind: WorkKind): '직접 운영' | '의뢰 작업' {
  return kind === 'own' ? '직접 운영' : '의뢰 작업'
}

export function getWorkBySlug(slug: string): Work | null {
  return getAllWork().find((w) => w.slug === slug) ?? null
}

/** 주소에서 프로토콜과 끝 `/`를 뗀 글자 — 사례의 「주소」 링크 글자. */
export function workHost(url: string): string {
  return url.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/\/$/, '')
}

/** 세로로 긴 캡처(휴대폰 화면) */
export function isTallShot(shot: WorkShot): boolean {
  return shot.height > shot.width
}
