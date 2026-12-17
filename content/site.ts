/** 사이트 화면 문안. 홈 문장과 페이지 공통 문안은 여기 한 곳에서 고친다. */

export interface Copy {
  text: string
}

/** 홈 첫 화면. 줄마다 낱말 배열, 끝에 마침표 없음(설계 §5-1, 사용자 확정). */
export const HOME_HERO: { lines: string[][]; sub: string } = {
  lines: [['만들고,'], ['내놓고,'], ['수익까지', '도전합니다']],
  sub: 'AI와 함께 답을 찾아가며, 그 과정을 기록으로 남깁니다.',
}

/** 검색 화면의 대기 자리 안내. 스크립트를 끈 때, 받지 못한 때, 늦게 받는 때에 모두 거짓이 되지 않게 조건문으로 쓴다. */
export const SEARCH_PAGE: { scriptHelp: Copy } = {
  scriptHelp: {
    text: '검색 칸이 나오지 않으면 자바스크립트를 켜거나 새로 고쳐 보세요. 태그나 시리즈로도 글을 찾을 수 있습니다.',
  },
}

/** 작업 목록. 띠가 없는 화면이라 제목은 화면에서 숨긴 h1로만 남는다. */
export const WORK_PAGE: { title: '작업' } = {
  title: '작업',
}

/** 이력 한 줄의 종류. 꼬리표 글자와 점 · 꼬리표 바탕의 색이 이 값으로 갈린다(회사 프로젝트는 꼬리표가 없다). */
export type HistoryKind = 'personal' | 'cert' | 'edu' | 'company'

/** 회사 줄에 딸린 프로젝트 한 줄 — 꼬리표 없이 기간 · 이름 · 설명. */
export interface HistoryProject {
  when: string
  name: string
  desc: string
}

/**
 * 이력 한 줄. 화면의 순서가 이 배열의 순서다(새 것이 위).
 * - lane: 그래프에서 점이 놓이는 선 자리(0 줄기 · 1 첫째 · 2 둘째). 개인 작업은 가지(1 · 2), 자격 · 교육 · 회사는 줄기(0).
 * - projects: 회사 줄에만 — 회사 점에서 첫째 자리로 갈라진 가지 위의 줄들이고, 마지막 프로젝트 아래에서 줄기로 돌아온다.
 * - link: 「작업 →」 링크. label은 보조 기술이 읽는 이름(보이는 글자는 「작업 →」 하나라 줄마다 달리 준다).
 */
export interface HistoryEntry {
  kind: HistoryKind
  lane: 0 | 1 | 2
  when: string
  name: string
  desc?: string
  link?: { href: string; label: string }
  projects?: HistoryProject[]
}

/**
 * 소개 — 프로필 띠(사진 · 이름 · 간단 소개 · 이메일 · 채널) → 문장 → 이력.
 * 띠가 없는 화면이라 제목은 화면에서 숨긴 h1로만 남고, 메타 설명은 문장의 첫 문장이다(statement[0]).
 * 이력의 글은 여기 한 곳에서 고친다 — 그래프의 선 자리는 lib/history-graph.ts가 이 배열의 순서와 lane에서 계산한다.
 */
export const ABOUT_PAGE: {
  title: '소개'
  name: string
  bio: string
  photo: { src: string; alt: string; width: number; height: number }
  statement: [string, string]
  historyTitle: string
  history: HistoryEntry[]
} = {
  title: '소개',
  name: 'Joonangler',
  bio: '바다 루어 낚시를 즐기며, 소프트웨어 엔지니어링 전반과 수익화에 관심이 많습니다.',
  photo: { src: '/images/about-portrait.jpg', alt: '바다에서 낚은 오징어를 들고 있는 모습', width: 420, height: 588 },
  statement: [
    '안정적인 시스템과 높은 품질의 소프트웨어를 지향하며, 그것이 비즈니스와 사용자에게 가치를 전달하고 실제로 쓰이게 하는 일에 집중합니다.',
    '그리고 기술과 제품 사이에서 고민하고 배운 것들을 기록합니다.',
  ],
  historyTitle: '이력',
  history: [
    {
      kind: 'personal',
      lane: 2,
      when: '2026.10 – 진행 중',
      name: '개인 홈페이지',
      desc: '기존 블로그에 작업과 소개를 더해 홈페이지로 개편하고 확장합니다.',
      link: { href: '/work/homepage/', label: '개인 홈페이지 작업 보기' },
    },
    {
      kind: 'personal',
      lane: 1,
      when: '2026.08',
      name: '바다 수온 지도 서비스 (온도비치)',
      desc: '해수욕장과 해양 관측소의 수온 데이터를 모아 보여 주는 웹 서비스를 개발하고 배포했습니다.',
      link: { href: '/work/ondobeach/', label: '온도비치 작업 보기' },
    },
    { kind: 'personal', lane: 2, when: '2025.10', name: '개인 블로그 제작' },
    { kind: 'cert', lane: 0, when: '2024.06', name: '정보처리기사 취득' },
    {
      kind: 'edu',
      lane: 0,
      when: '2023.12 – 2024.06',
      name: '백엔드 개발 과정 수료',
      desc: '한화시스템 BEYOND SW 캠프에서 Java · Spring과 배포 자동화를 배웠습니다.',
    },
    {
      kind: 'company',
      lane: 0,
      when: '2018.10 – 2023.04',
      name: '소프트웨어 개발사',
      desc: '안드로이드 앱과 웹 프론트를 개발했습니다. 여러 프로젝트에서 정적 분석의 중대한 결함을 0건으로 줄이고, 모바일 접근성 품질인증을 받는 데 기여했습니다.',
      projects: [
        {
          when: '2021.01 – 2023.02',
          name: '뷰티 기기 연동 앱',
          desc: '피부 관리 기기의 사용 일정과 이력을 관리하는 앱에서 기기 통신(MQTT)과 회원 연동을 구현했습니다.',
        },
        { when: '2020.10 – 2020.11', name: '유통 상품 정보 시연 앱', desc: 'QR 코드를 읽어 상품 정보를 불러오는 기능을 구현했습니다.' },
        { when: '2020.08 – 2020.09', name: '유소년 체력 관리 앱', desc: '체력 측정 기록과 운동 처방을 관리하는 MVP 앱을 만들었습니다.' },
        { when: '2020.02 – 2020.07', name: '유동 인구 분석 서비스 웹', desc: '지역별 활동 인원을 지도 위에 겹쳐 보여 주는 화면을 구현했습니다.' },
        { when: '2020.02 – 2020.03', name: '제품 매뉴얼 관리 웹', desc: '사내 제품 매뉴얼을 등록하고 조회하는 화면을 구현했습니다.' },
        { when: '2019.11 – 2019.12', name: '가상 피팅 시연 앱', desc: '3D 아바타에 옷을 입혀 보는 시연 앱에서 카메라 얼굴 인식을 구현했습니다.' },
        { when: '2019.05 – 2020.03', name: '암호화폐 지갑 앱', desc: '소셜 로그인, 푸시 알림, 앱 설정 기능을 구현했습니다.' },
        { when: '2018.11 – 2019.03', name: '커피 전문점 매장 · 주문 관리 앱', desc: '매장 관리자가 메뉴와 옵션을 관리하는 기능을 구현했습니다.' },
      ],
    },
  ],
}
