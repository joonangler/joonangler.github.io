import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { EmailWord } from '@/components/about/EmailWord'

const ADDRESS = 'someone@example.com'
afterEach(() => {
  vi.useRealTimers()
  Object.assign(navigator, { clipboard: undefined })
  window.getSelection()?.removeAllRanges()
})
const press = () => fireEvent.click(screen.getByRole('button'))

describe('EmailWord', () => {
  it('is the word 이메일, as a mail link and a button, with no address text', () => {
    const { container } = render(<EmailWord email={ADDRESS} />)
    expect(screen.getByRole('link', { name: '이메일' }).getAttribute('href')).toBe(`mailto:${ADDRESS}`)
    expect(screen.getByRole('button').textContent).toBe('이메일')
    expect(container.textContent).not.toContain(ADDRESS)
  })

  it('copies the address, says so in the word and to assistive technology, then turns back', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    const { container } = render(<EmailWord email={ADDRESS} />)
    press()
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('메일 주소를 복사했습니다'))
    expect(writeText).toHaveBeenCalledWith(ADDRESS)
    expect(screen.getByRole('button').textContent).toBe('복사했습니다')
    expect(container.textContent).not.toContain(ADDRESS) // 복사가 되면 주소 글자는 펼치지 않는다
    await act(() => vi.advanceTimersByTimeAsync(2100))
    expect(screen.getByRole('button').textContent).toBe('이메일')
  })

  it.each([
    ['the clipboard is missing', () => undefined],
    ['writeText rejects', () => ({ writeText: vi.fn().mockRejectedValue(new Error('denied')) })],
  ])('shows and selects the address when %s', async (_, clipboard) => {
    Object.assign(navigator, { clipboard: clipboard() })
    const { container } = render(<EmailWord email={ADDRESS} />)
    expect(container.querySelector('.email-word__address')).toBeNull()
    press()
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('주소를 선택했습니다. 복사해 주세요'))
    expect(container.querySelector('.email-word__address')!.textContent).toBe(ADDRESS)
    expect(window.getSelection()!.toString()).toBe(ADDRESS)
    expect(screen.getByRole('button').textContent).toBe('이메일')
  })

  it('has a polite live region that is empty until something happens', () => {
    render(<EmailWord email={ADDRESS} />)
    const status = screen.getByRole('status')
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(status.textContent).toBe('')
  })

  it('announces again when the same message repeats — each result is a freshly inserted node', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } })
    render(<EmailWord email={ADDRESS} />)
    press()
    const first = await screen.findByText('메일 주소를 복사했습니다')
    press()
    await waitFor(() => expect(screen.getByText('메일 주소를 복사했습니다')).not.toBe(first))
    expect(screen.getAllByText('메일 주소를 복사했습니다')).toHaveLength(1)
  })
})
