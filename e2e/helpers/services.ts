import fs from 'fs'
import path from 'path'

/**
 * 서비스 화면 경로 — `/services/`와, `content/services/*.mdx`가 있으면 파일마다 `/services/<이름>/`.
 * 하드코딩하지 않는 까닭: 서비스가 0건인 동안 `/services/<이름>/`는 404이고, 404 화면에도 `<h1>`이 있어
 * 폭·JS 끔·인쇄 시험이 지운 주소에서 공허하게 통과한다. 서비스가 들어오면 그 경로가 저절로 시험에 든다.
 */
export function servicePaths(): string[] {
  const dir = path.join(process.cwd(), 'content', 'services')
  const names = fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.mdx'))
        .map((f) => f.replace(/\.mdx$/, ''))
        .sort()
    : []
  return ['/services/', ...names.map((n) => `/services/${n}/`)]
}
