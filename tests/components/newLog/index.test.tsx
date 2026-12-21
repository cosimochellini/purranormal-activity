/** @vitest-environment happy-dom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const { refineLog } = vi.hoisted(() => ({ refineLog: vi.fn() }))
vi.mock('@/start/services/logs', () => ({ refineLog, submitLog: vi.fn() }))
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }))
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useRouter: () => ({}),
}))

import { NewLogForm } from '@/components/newLog'

afterEach(cleanup)

describe('NewLogForm stepper', () => {
  it('names the step and moves focus to it when the step changes', async () => {
    refineLog.mockResolvedValueOnce({
      success: true,
      content: [{ question: 'Che fantasma?', availableAnswers: ['gentile'] }],
    })
    render(<NewLogForm />)

    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading).toHaveTextContent('Step 1 of 3')
    expect(document.activeElement).not.toBe(heading)

    fireEvent.change(screen.getByLabelText('What happened?'), {
      target: { value: 'The kitten made the remote float away.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    await waitFor(() => {
      const next = screen.getByRole('heading', { level: 2, name: /Step 2 of 3/ })
      expect(document.activeElement).toBe(next)
    })
  })
})
