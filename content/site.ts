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

/** 소개 「하는 일」의 한 항목 — 굵은 첫 문장과 그 뒤. 화면에서 한 문단으로 잇는다. */
export interface AboutRole {
  lead: string
  body: Copy
}

/**
 * 소개(설계 §9, 확정 문안). 띠가 없는 화면이라 제목은 화면에서 숨긴 h1로만 남고, 메타 설명은 intro의 첫 문장.
 * 「기록」은 두 판 — 공개 글이 한 편 이상이면 record, 없으면 recordUpcoming(lib/about.ts의 aboutRoles가 고른다).
 */
export const ABOUT_PAGE: {
  title: '소개'
  intro: string[]
  roles: Record<'make' | 'record' | 'recordUpcoming', AboutRole>
  ai: string
  stack: string[]
} = {
  title: '소개',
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
