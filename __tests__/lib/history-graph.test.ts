import { describe, expect, it } from 'vitest'
import { flattenHistory, railPieces, type GraphRow, type RailPiece } from '@/lib/history-graph'
import { ABOUT_PAGE, type HistoryEntry } from '@/content/site'

// 줄 하나의 조각을 읽기 쉬운 글자로 — 순서와 무관하게 견준다
const show = (p: RailPiece) =>
  p.kind === 'line' ? `line ${p.lane} ${p.from}-${p.to}` : p.kind === 'fade' ? `fade ${p.lane} ${p.dir}@${p.at}` : `bend ${p.from}>${p.to}`
const shown = (rows: GraphRow[]) => railPieces(rows).map((ps) => ps.map(show).sort())

// 소개의 이력과 같은 꼴: 열린 가지 둘(1 · 2) → 줄기의 자격 · 교육 · 회사 → 회사에서 갈라진 닫힌 가지(프로젝트 셋)
const SHAPE: GraphRow[] = [
  { lane: 2 }, // 홈페이지
  { lane: 1 }, // 온도비치
  { lane: 2 }, // 블로그
  { lane: 0 }, // 자격
  { lane: 0, branchTo: 1 }, // 회사
  { lane: 1 },
  { lane: 1 },
  { lane: 1 }, // 마지막 프로젝트
]

describe('railPieces', () => {
  it('draws the open branches, the trunk and the closed company branch row by row', () => {
    expect(shown(SHAPE)).toEqual([
      // 맨 윗줄: 열린 가지 둘이 점 높이에서 위로 흐려지고 아래로 이어진다
      ['fade 1 up@dot', 'fade 2 up@dot', 'line 1 dot-bottom', 'line 2 dot-bottom'],
      // 온도비치: 첫째 자리가 점에서 끝나 줄기로 굽는다 — 줄기는 굽이 끝에서 시작한다
      ['bend 1>0', 'line 0 bend-bottom', 'line 1 top-dot', 'line 2 top-bottom'],
      // 블로그: 둘째 자리도 줄기로 굽는다. 줄기는 지나간다
      ['bend 2>0', 'line 0 top-bottom', 'line 2 top-dot'],
      ['line 0 dot-bottom', 'line 0 top-dot'],
      // 회사: 줄기는 이어지고, 점에서 첫째 자리로 갈라진다
      ['bend 0>1', 'line 0 dot-bottom', 'line 0 top-dot', 'line 1 bend-bottom'],
      ['line 0 top-bottom', 'line 1 dot-bottom', 'line 1 top-dot'],
      ['line 0 top-bottom', 'line 1 dot-bottom', 'line 1 top-dot'],
      // 마지막 줄: 가지가 줄기로 돌아오고, 줄기는 굽이 끝까지 와서 아래로 흐려진다
      ['bend 1>0', 'fade 0 down@bend', 'line 0 top-bend', 'line 1 top-dot'],
    ])
  })

  it('closes a branch lane that a later company reopens, instead of running it through', () => {
    // 온도비치(1) 아래에 회사가 1을 새로 연다 — 온도비치의 1은 이어지면 안 된다
    const rows: GraphRow[] = [{ lane: 1 }, { lane: 0, branchTo: 1 }, { lane: 1 }]
    expect(shown(rows)[0]).toEqual(['bend 1>0', 'fade 1 up@dot', 'line 0 bend-bottom'])
  })

  it('ends a trunk dot on the last row with a fade from the dot', () => {
    expect(shown([{ lane: 0 }, { lane: 0 }])).toEqual([['line 0 dot-bottom'], ['fade 0 down@dot', 'line 0 top-dot']])
  })
})

describe('flattenHistory', () => {
  const entries: HistoryEntry[] = [
    { kind: 'personal', lane: 1, when: 'a', name: 'A' },
    { kind: 'company', lane: 0, when: 'b', name: 'B', projects: [{ when: 'c', name: 'C', desc: '' }, { when: 'd', name: 'D', desc: '' }] },
  ]
  it('puts projects after their company on the first lane, with the company branching to it', () => {
    expect(flattenHistory(entries)).toEqual([{ lane: 1 }, { lane: 0, branchTo: 1 }, { lane: 1 }, { lane: 1 }])
  })
  it('gives the about history fourteen graph rows', () => {
    expect(flattenHistory(ABOUT_PAGE.history)).toHaveLength(14)
  })
})
