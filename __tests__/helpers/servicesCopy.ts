import { SERVICES_PAGE, type ServicesCopy } from '@/content/site'

/**
 * 서비스 목록 문안의 시험용 판 — 실제 SERVICES_PAGE는 원칙·하지 않는 일이 비어 있어도(서비스가 확정되기 전),
 * 「일하는 방식」·「하지 않는 일」 구역이 그려지는 모양을 시험이 계속 지킨다.
 * ServicesPage.test와 list-roles.test가 함께 import한다(시험 파일끼리 import하면 그 파일의 describe가 한 번 더 돈다).
 */
export const servicesCopy: ServicesCopy = {
  ...SERVICES_PAGE,
  principles: [1, 2, 3, 4].map((n) => ({ title: `원칙 ${n}`, body: { text: `본문 ${n}` } })),
  notDone: ['하나', '둘'],
}
