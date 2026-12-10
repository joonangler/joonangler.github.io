/**
 * 글자색(foreground)에 불투명도를 붙여 면·선·띠를 칠하는 클래스를 잡는 정규식.
 * 이런 면은 전역 스타일의 이름(bg-lift·bg-reading·bg-match·bg-code-mark)으로만 쓴다 —
 * 같은 농도가 파일마다 따로 적히면 한 곳만 바뀌어 올림·현재 표시의 단계가 어긋난다.
 *
 * 글자 자체의 불투명도(text-foreground/80)는 면이 아니므로 잡지 않는다.
 * 슬래시 뒤는 숫자(`/10`)와 대괄호 값(`/[0.03]`) 둘 다 잡는다.
 */
const SURFACE_PREFIX =
  '(?:bg|border(?:-[trblxyse])?|ring(?:-offset)?|outline|divide(?:-[xy])?|fill|stroke|from|via|to|shadow)'

export const UNNAMED_OPACITY = new RegExp(`\\b${SURFACE_PREFIX}-foreground\\/(?:\\d|\\[)`)
