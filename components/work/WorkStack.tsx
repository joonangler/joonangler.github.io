/** 쓴 기술 — 낱말 하나씩 줄 바꿈하며 잇는다. 알약 모양은 내비 탭의 모양이라 쓰지 않는다. */
export function WorkStack({ items }: { items: string[] }) {
  return (
    <ul role="list" className="work-stack">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}
