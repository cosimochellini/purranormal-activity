/** @vitest-environment happy-dom */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SpookyInput } from '@/components/common/SpookyInput'

afterEach(cleanup)

describe('SpookyInput', () => {
  it('ties its error to the field', () => {
    render(<SpookyInput id="secret" label="Secret" error="Wrong secret" />)
    const field = screen.getByLabelText('Secret')

    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription('Wrong secret')
  })

  it('is valid and undescribed without an error', () => {
    render(<SpookyInput id="secret" label="Secret" />)
    const field = screen.getByLabelText('Secret')

    expect(field).not.toHaveAttribute('aria-invalid')
    expect(field).not.toHaveAttribute('aria-describedby')
  })
})
