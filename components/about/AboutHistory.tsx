import Link from 'next/link'
import { HistoryRail } from '@/components/about/HistoryRail'
import { RevealGroup } from '@/components/site/Reveal'
import { flattenHistory, railPieces, type Lane, type RailPiece } from '@/lib/history-graph'
import type { HistoryEntry, HistoryKind } from '@/content/site'

const KIND_LABEL: Record<HistoryKind, string> = { personal: '개인', cert: '자격', edu: '교육', company: '회사' }

interface RowProps {
  kind: HistoryKind | 'project'
  lane: Lane
  pieces: RailPiece[]
  when: string
  name: string
  desc?: string
  link?: HistoryEntry['link']
}

/** 설명 끝에 붙는 「작업 →」 — 끝 낱말과 함께 줄을 넘겨 링크가 혼자 다음 줄로 떨어지지 않게 한다. */
function Desc({ text, link }: { text: string; link?: HistoryEntry['link'] }) {
  if (!link) return <p className="history-desc rise-in is-in">{text}</p>
  const cut = text.lastIndexOf(' ')
  return (
    <p className="history-desc rise-in is-in">
      {text.slice(0, cut + 1)}
      <span className="history-desc__end">
        {text.slice(cut + 1)}
        <Link href={link.href} className="history-more" aria-label={link.label}>
          작업 →
        </Link>
      </span>
    </p>
  )
}

/**
 * 줄 하나 — 종류 꼬리표(회사 프로젝트에는 없다) · 기간 | 이름(그래프 조각을 품는다) · 설명.
 * 스크롤 등장은 글자(꼬리표 · 기간 · 이름 글자 · 설명)에만 건다(.rise-in) — 그래프 조각은 숨지도 움직이지도 않아
 * 이웃 줄과 이어진 선이 등장 중에도 끊기거나 어긋나지 않는다. 이름 글자를 감싼 블록은 그래서 따로 있다.
 */
function Row({ kind, lane, pieces, when, name, desc, link }: RowProps) {
  return (
    <div className={`history-row history-row--${kind} is-in`}>
      <div className="history-meta">
        {kind !== 'project' && <span className="history-kind rise-in is-in">{KIND_LABEL[kind]}</span>}
        <span className="history-when rise-in is-in">{when}</span>
      </div>
      <p className="history-name">
        <HistoryRail lane={lane} pieces={pieces} />
        <span className="history-name__text rise-in is-in">{name}</span>
      </p>
      {desc && <Desc text={desc} link={link} />}
    </div>
  )
}

/**
 * 이력(소개의 셋째 구역). 새 것이 위다. 회사 프로젝트는 회사 줄 안의 겹친 목록이라 보조 기술에서 회사에 딸린 것으로 읽힌다.
 * 왼쪽의 선과 점(git 그래프 꼴)은 줄마다 자기 칸 안에 그린 장식이다 — 스크립트 없이 서고, 목록의 글은 그것과 무관하게 읽힌다.
 * 스크롤 등장은 홈과 같은 값이다: 제목은 가림이 열리고(.reveal), 줄의 글자는 떠오른다(.rise-in).
 * 이력은 첫 화면에 걸리므로 서버 HTML에서는 열린 채(is-in)로 내고, 마운트 뒤 아직 안 본 것만 닫아 스크롤로 연다(RevealGroup).
 */
export function AboutHistory({ title, entries }: { title: string; entries: HistoryEntry[] }) {
  const pieces = railPieces(flattenHistory(entries))
  let n = 0
  return (
    <RevealGroup as="section" className="about-history" aria-labelledby="about-history-title" item=".about-label, .history-row">
      <h2 id="about-history-title" className="about-label reveal is-in">
        {title}
      </h2>
      <ul role="list" className="history-list">
        {entries.map((e) => (
          <li key={e.name}>
            <Row kind={e.kind} lane={e.lane} pieces={pieces[n++]} when={e.when} name={e.name} desc={e.desc} link={e.link} />
            {e.projects?.length ? (
              <ul role="list" className="history-list">
                {e.projects.map((p) => (
                  <li key={p.name}>
                    <Row kind="project" lane={1} pieces={pieces[n++]} when={p.when} name={p.name} desc={p.desc} />
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </RevealGroup>
  )
}
