import type { CSSProperties } from 'react'
import type { Lane, RailPiece } from '@/lib/history-graph'

const laneVar = (lane: Lane) => `var(--lane-${lane})`

/**
 * 이력 한 줄의 그래프 조각 — 장식이라 보조 기술에 읽히지 않는다.
 * 이름 요소의 첫 자식으로 놓여 정적 위치(이름의 첫 줄 위)에 붙고, 반 줄 아래로 내려 점이 첫 줄 가운데에 선다(globals.css .history-rail).
 * 선은 줄 상자(.history-row, overflow-y: clip)가 위아래에서 자른다. 선 자리의 가로 위치는 CSS 변수(--lane-0 · 1 · 2)가 쥔다 — 좁은 화면에서 좁아진다.
 */
export function HistoryRail({ lane, pieces }: { lane: Lane; pieces: RailPiece[] }) {
  return (
    <span className="history-rail" aria-hidden="true">
      {pieces.map((p, i) => {
        if (p.kind === 'line') {
          return <span key={i} className="history-rail__line" data-from={p.from} data-to={p.to} style={{ '--x': laneVar(p.lane) } as CSSProperties} />
        }
        if (p.kind === 'fade') {
          return <span key={i} className="history-rail__fade" data-dir={p.dir} data-at={p.at} style={{ '--x': laneVar(p.lane) } as CSSProperties} />
        }
        // 굽이: 점 높이의 한 자리에서 굽이 하나 아래의 다른 자리로. 상자는 두 자리 사이 폭이고, 곡선은 상자를 늘려 그린다(선 굵기는 그대로)
        const right = p.to > p.from
        return (
          <svg
            key={i}
            className="history-rail__bend"
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            focusable="false"
            style={{ '--a': laneVar(right ? p.from : p.to), '--b': laneVar(right ? p.to : p.from) } as CSSProperties}
          >
            <path d={right ? 'M0 0C0 .5 1 .5 1 1' : 'M1 0C1 .5 0 .5 0 1'} />
          </svg>
        )
      })}
      <span className="history-rail__dot" style={{ '--x': laneVar(lane) } as CSSProperties} />
    </span>
  )
}
