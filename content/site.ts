/**
 * 사이트 화면 문안. 홈 문장과 페이지 공통 문안은 여기 한 곳에서 고친다.
 * 확정 전 문안에는 provisional 표시를 단다 — 공개 전 content/ 아래 그 표시의 grep 결과가 비어야 한다(계획 Global Constraints).
 */

export interface Copy {
  text: string
  provisional?: true
}

/** 홈 첫 화면. 줄마다 낱말 배열, 끝에 마침표 없음(설계 §5-1, 사용자 확정). */
export const HOME_HERO: { lines: string[][]; sub: string } = {
  lines: [['만들고,'], ['내놓고,'], ['수익까지', '도전합니다']],
  sub: 'AI와 함께 답을 찾아가며, 그 과정을 기록으로 남깁니다.',
}

export const SERVICES_PAGE: {
  title: '서비스'
  intro: Copy
  pendingLead: Copy
  principles: { title: string; body: Copy }[]
  notDone: string[]
  contactLine: Copy
} = {
  title: '서비스',
  // 서비스가 있을 때의 목록 머리 문장
  intro: { text: '맡는 일과 가격, 일하는 방식입니다.' },
  // 서비스가 0건일 때의 머리 문장 — 화면의 한 문장이자 메타 설명이다. 자리 문안 — 확정되면 provisional을 뗀다.
  pendingLead: { text: '서비스를 준비하고 있습니다.', provisional: true },
  // 서비스 파일을 더할 때 그 서비스의 진행 방식과 범위에서 쓴다. 비어 있는 동안은 그 구역을 그리지 않는다.
  principles: [],
  notDone: [],
  contactLine: { text: '하려는 일이 있으면 문의로 알려 주세요', provisional: true },
}

/** 서비스 목록 문안의 타입 — 시험이 원칙·하지 않는 일이 채워진 판을 만들 때도 같은 타입을 쓴다. */
export type ServicesCopy = typeof SERVICES_PAGE

/**
 * 검색 화면의 대기 자리 안내. 스크립트를 끈 때, 받지 못한 때, 늦게 받는 때에 모두 거짓이 되지 않게 조건문으로 쓴다.
 * 자리 문안 — 확정되면 provisional을 뗀다.
 */
export const SEARCH_PAGE: { scriptHelp: Copy } = {
  scriptHelp: {
    text: '검색 칸이 나오지 않으면 자바스크립트를 켜거나 새로 고쳐 보세요. 태그나 시리즈로도 글을 찾을 수 있습니다.',
    provisional: true,
  },
}

/** 작업 목록 띠. lead는 화면의 한 문장이자 메타 설명이다. 자리 문안 — 확정되면 provisional을 뗀다. */
export const WORK_PAGE: { title: '작업'; lead: Copy } = {
  title: '작업',
  lead: { text: '만든 것과 만든 까닭, 맡은 범위입니다.', provisional: true },
}

export const CONTACT_PAGE: {
  title: '문의'
  lead: '하려는 일을 알려 주세요'
  hints: string[]
  consult: string
} = {
  title: '문의',
  lead: '하려는 일을 알려 주세요',
  hints: ['증상 화면', '오류 메시지', '소스', '쓴 도구', '배포할 곳'],
  consult: '먼저 상담으로 할 일과 금액을 정합니다. 진행과 결제 방법은 상담에서 안내합니다.',
}

/** 소개 「하는 일」의 한 항목 — 굵은 첫 문장과 그 뒤. 화면에서 한 문단으로 잇는다. */
export interface AboutRole {
  lead: string
  body: Copy
}

/**
 * 소개(설계 §9, 확정 문안). 띠의 한 문장은 머리 문장, 메타 설명은 intro의 첫 문장.
 * 「기록」과 「일을 맡습니다」는 두 판 — 공개 글이 한 편 이상이면 record, 없으면 recordUpcoming · 서비스가 하나 이상이면 take, 없으면 takeUpcoming(lib/about.ts의 aboutRoles가 고른다).
 */
export const ABOUT_PAGE: {
  title: '소개'
  lead: string
  intro: string[]
  roles: Record<'make' | 'take' | 'takeUpcoming' | 'record' | 'recordUpcoming', AboutRole>
  ai: string
  stack: string[]
} = {
  title: '소개',
  lead: '혼자서, AI와 함께, 어디까지',
  intro: [
    'Joonangler는 웹과 앱을 만들어 내놓고 운영하는 한 사람의 이름입니다.',
    '혼자 일하지만 혼자 만들지는 않습니다. AI와 함께 만들면 한 사람이 어디까지 갈 수 있는지, 직접 만들어 보며 답을 찾고 있습니다.',
  ],
  roles: {
    make: {
      lead: '만들어 운영합니다.',
      body: {
        text: '생각한 것을 서비스로 만들어 내놓고, 내놓은 뒤에도 직접 운영합니다. 지금 운영 중인 것은 수온 지도 서비스 온도비치입니다.',
      },
    },
    // 서비스가 있을 때의 판 — 서비스 내용이 정해지면 다시 맞는지 본다
    take: {
      lead: '일을 맡습니다.',
      body: {
        text: '홈페이지를 새로 만들고, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 맡습니다.',
      },
    },
    // 서비스가 0건일 때의 판. 자리 문안 — 확정되면 provisional을 뗀다(lead도 함께 본다).
    takeUpcoming: {
      lead: '일을 맡으려 합니다.',
      body: {
        text: '홈페이지를 새로 만드는 일과, 운영 중인 홈페이지의 수정 · 오류 해결 · 유지보수를 준비하고 있습니다.',
        provisional: true,
      },
    },
    record: {
      lead: '기록합니다.',
      body: { text: '만들고 운영하며 겪은 것을 글로 남깁니다. 잘된 것과 안 된 것을 함께 적습니다.' },
    },
    recordUpcoming: {
      lead: '기록하려 합니다.',
      body: { text: '만들고 운영하며 겪은 것을 글로 남기려 합니다. 잘된 것과 안 된 것을 함께 적겠습니다.' },
    },
  },
  ai: '코드 작성에는 AI 코딩 도구(Claude Code)를 씁니다. 일을 나눠 맡는 AI 에이전트 여럿과 한 팀처럼 일하고, 무엇을 맡길지 정하고, 결과를 검토하고, 내보낼지 판단하는 것은 제가 합니다.',
  stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'MapLibre', 'PostgreSQL(PostGIS)'],
}
