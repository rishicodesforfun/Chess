import { describe, expect, it } from 'vitest'
import { validateOnboardingForm } from './validation'

describe('onboarding form validation', () => {
  it('rejects empty usernames', () => {
    expect(validateOnboardingForm('   ', 'lichess')).toEqual({
      valid: false,
      normalizedUsername: '',
      error: 'Enter your Lichess username to continue.',
    })
  })

  it('rejects invalid characters and malformed bounds', () => {
    expect(validateOnboardingForm('a', 'lichess').valid).toBe(false)
    expect(validateOnboardingForm('bad user!', 'lichess').valid).toBe(false)
    expect(validateOnboardingForm('-leading', 'lichess').valid).toBe(false)
    expect(validateOnboardingForm('two--hyphens', 'lichess').valid).toBe(false)
  })

  it('rejects disabled Chess.com platform', () => {
    const res = validateOnboardingForm('magnus', 'chesscom')
    expect(res.valid).toBe(false)
    expect(res.error).toContain('coming soon')
  })

  it('accepts valid Lichess usernames and trims whitespace', () => {
    expect(validateOnboardingForm('  DrNykterstein  ', 'lichess')).toEqual({
      valid: true,
      normalizedUsername: 'DrNykterstein',
      error: null,
    })
    expect(validateOnboardingForm('player_99-test', 'lichess').valid).toBe(true)
  })
})
