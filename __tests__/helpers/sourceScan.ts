import fs from 'fs'
import path from 'path'

/** 저장소 뿌리 — 소스 훑기 시험이 같은 기준으로 상대 경로를 적는다 */
export const ROOT = path.resolve(__dirname, '../..')

/** 폴더들을 돌며 확장자가 맞는 파일의 저장소 상대 경로를 모은다 */
export function sourceFiles(dirs: string[], ext: RegExp): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name)
      if (e.isDirectory()) walk(full)
      else if (ext.test(e.name)) out.push(path.relative(ROOT, full))
    }
  }
  for (const d of dirs) walk(path.join(ROOT, d))
  return out
}

/** 파일을 줄 번호와 함께 읽는다 */
export function sourceLines(file: string): Array<{ no: number; text: string }> {
  return fs
    .readFileSync(path.join(ROOT, file), 'utf8')
    .split('\n')
    .map((text, i) => ({ no: i + 1, text }))
}

/** 정규식에 걸리는 줄을 `파일:줄` 목록으로 돌려준다 */
export function scanHits(dirs: string[], ext: RegExp, pattern: RegExp): string[] {
  return sourceFiles(dirs, ext).flatMap((f) =>
    sourceLines(f)
      .filter((l) => pattern.test(l.text))
      .map((l) => `${f}:${l.no}`)
  )
}
