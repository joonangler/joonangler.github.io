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

/** 주석(블록·JSX·줄)을 공백으로 지운 소스. 줄 번호가 어긋나지 않게 지운 자리의 줄바꿈은 남긴다. */
export function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[\s;{}(,])\/\/.*$/gm, (_, lead) => lead)
}

/** 주석을 뺀 코드에서 정규식에 걸리는 줄을 `파일:줄` 목록으로 돌려준다 */
export function scanCodeHits(dirs: string[], ext: RegExp, pattern: RegExp): string[] {
  return sourceFiles(dirs, ext).flatMap((f) => {
    const code = stripComments(fs.readFileSync(path.join(ROOT, f), 'utf8')).split('\n')
    return code.flatMap((text, i) => (pattern.test(text) ? [`${f}:${i + 1}`] : []))
  })
}
