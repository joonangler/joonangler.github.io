import type { HistoryEntry } from '@/content/site'

/**
 * 이력 그래프(git 그래프 꼴)의 선 자리를 줄마다 계산한다. 그리는 것은 components/about/HistoryRail.tsx다.
 *
 * 줄마다 자기 칸 안에서만 그린다 — 줄의 상자가 위아래 경계에서 선을 자르고, 이웃한 줄이 같은 자리의 선을 이어 그린다.
 * 그래서 높이를 재는 스크립트가 없다: 점은 그 줄 이름의 첫 줄 가운데에 CSS로 붙고, 글꼴이 늦게 실리거나 줄바꿈이 달라져도 따라간다.
 *
 * 높이의 이름(점을 0으로 둔 그 줄 안의 자리):
 * - top · bottom: 그 줄 상자의 위 · 아래 끝(이웃한 줄로 이어지는 선).
 * - dot: 점의 높이. bend: 점에서 굽이 하나만큼 아래(가지가 갈라지거나 합쳐진 끝).
 *
 * 문법(소개 설계): 0 줄기 · 1 첫째 자리 · 2 둘째 자리.
 * - 가지(1 · 2) 위의 줄은 아래에 같은 자리의 줄이 이어지면 선이 이어지고, 아니면 점에서 줄기로 굽어 합쳐진다.
 * - 위에서부터 처음 만나는 것이 그 자리의 줄인 가지는 열린 가지다 — 맨 윗줄 위로 흐려진다(끝나지 않은 일).
 * - branchTo가 있는 줄(회사)은 점에서 그 자리로 갈라진다(닫힌 가지의 시작).
 * - 줄기는 맨 아래 줄에서 끝나며 아래로 흐려진다(그 전).
 */
export type Lane = 0 | 1 | 2
export type Level = 'top' | 'dot' | 'bend' | 'bottom'
export interface GraphRow {
  lane: Lane
  branchTo?: Lane
}
export type RailPiece =
  | { kind: 'line'; lane: Lane; from: Level; to: Level }
  | { kind: 'fade'; lane: Lane; dir: 'up' | 'down'; at: 'dot' | 'bend' }
  | { kind: 'bend'; from: Lane; to: Lane }

/** 이력을 그래프의 줄로 편다 — 회사 줄 다음에 그 프로젝트들이 첫째 자리에 온다. */
export function flattenHistory(entries: HistoryEntry[]): GraphRow[] {
  return entries.flatMap((e) =>
    e.projects?.length
      ? [{ lane: e.lane, branchTo: 1 as Lane }, ...e.projects.map(() => ({ lane: 1 as Lane }))]
      : [{ lane: e.lane }],
  )
}

/** 줄 i 아래에서 자리 lane에 처음 생기는 일이 「그 자리의 줄」이면 선이 이어진다(다른 줄이 그 자리를 새로 열면 끊긴다). */
function continuesBelow(rows: GraphRow[], i: number, lane: Lane): boolean {
  for (let j = i + 1; j < rows.length; j++) {
    if (rows[j].branchTo === lane) return false
    if (rows[j].lane === lane) return true
  }
  return false
}

/** 위에서부터 처음 만나는 것이 그 자리의 줄인 가지 — 맨 윗줄 위로 열려 있다. 줄기는 열려 있지 않다. */
function openAtTop(rows: GraphRow[]): Set<Lane> {
  const open = new Set<Lane>()
  for (const lane of [1, 2] as Lane[]) {
    for (const r of rows) {
      if (r.branchTo === lane) break
      if (r.lane === lane) {
        open.add(lane)
        break
      }
    }
  }
  return open
}

export function railPieces(rows: GraphRow[]): RailPiece[][] {
  let above = openAtTop(rows)
  return rows.map((row, i) => {
    const first = i === 0
    const last = i === rows.length - 1
    const L = row.lane
    const pieces: RailPiece[] = []
    const below = new Set<Lane>()
    const landsAtBend = new Set<Lane>() // 이 줄의 굽이가 닿는 자리

    for (const lane of above) if (lane !== L) below.add(lane)
    if (L === 0 || continuesBelow(rows, i, L)) below.add(L)
    else {
      pieces.push({ kind: 'bend', from: L, to: 0 })
      landsAtBend.add(0)
      below.add(0)
    }
    if (row.branchTo !== undefined) {
      pieces.push({ kind: 'bend', from: L, to: row.branchTo })
      landsAtBend.add(row.branchTo)
      below.add(row.branchTo)
    }

    // 맨 아래 줄은 아래로 이어지지 않는다 — 선은 가장 낮은 자리(굽이 끝 · 점)에서 끝나고 거기서 흐려진다
    const end = (lane: Lane): Level => (last ? (landsAtBend.has(lane) ? 'bend' : lane === L ? 'dot' : 'top') : 'bottom')
    const tail = (lane: Lane) => {
      if (!last) return
      const at = landsAtBend.has(lane) ? 'bend' : lane === L ? 'dot' : null
      if (at) pieces.push({ kind: 'fade', lane, dir: 'down', at })
    }

    for (const lane of [0, 1, 2] as Lane[]) {
      const inAbove = above.has(lane)
      const inBelow = below.has(lane)
      if (!inAbove && !inBelow && lane !== L) continue
      // 맨 윗줄의 열린 가지는 점 높이에서 위로 흐려진다(그 위에는 줄이 없다)
      const from: Level = first ? 'dot' : 'top'
      if (first && inAbove) pieces.push({ kind: 'fade', lane, dir: 'up', at: 'dot' })
      if (lane === L) {
        if (inAbove && !first) pieces.push({ kind: 'line', lane, from: 'top', to: 'dot' })
        if (inBelow) pieces.push({ kind: 'line', lane, from: 'dot', to: end(lane) })
      } else if (inAbove && inBelow) {
        pieces.push({ kind: 'line', lane, from, to: end(lane) })
      } else if (inBelow) {
        pieces.push({ kind: 'line', lane, from: 'bend', to: end(lane) })
      }
      if (inBelow) tail(lane)
    }
    above = below
    return pieces.filter((p) => !(p.kind === 'line' && p.from === p.to))
  })
}
