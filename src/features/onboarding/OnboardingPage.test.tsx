import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ActiveUserProvider } from '../../state/ActiveUserContext'
import { OnboardingPage } from './OnboardingPage'

describe('OnboardingPage', () => {
  it('shows inline validation error on empty submit and keeps Chess.com disabled', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <ActiveUserProvider>
          <OnboardingPage />
        </ActiveUserProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('radio', { name: /Chess\.com/i })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /Start building my clone/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your Lichess username to continue.')
  })
})
