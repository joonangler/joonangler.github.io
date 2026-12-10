/**
 * 팔레트 색 이름·흰색·검정·대괄호 색 값을 쓰는 클래스를 잡는 정규식.
 * 색은 토큰 클래스(text-foreground·bg-card·border-border …)로만 쓴다.
 *
 * 접두사는 방향이 붙은 테두리(border-t·border-x …)와 초점 띠의 간격 색(ring-offset)까지 넓힌다.
 * 대괄호 안은 색 값 꼴(16진·rgb·hsl 같은 색 함수)만 잡고, 길이·격자·URL·변수 참조는 잡지 않는다.
 */
const PREFIX =
  '(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|from|to|via|fill|stroke|outline|divide(?:-[xy])?|placeholder|decoration|shadow)'

const PALETTE =
  'gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'

const PLAIN = '(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?)'

export const NAMED = new RegExp(
  [
    `\\b${PREFIX}-(?:${PALETTE})-\\d{2,3}\\b`,
    `\\b${PLAIN}-(?:white|black)\\b`,
    `\\b${PREFIX}-\\[(?:color:)?(?:#[0-9a-fA-F]{3,8}\\b|(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\\()`,
  ].join('|')
)
