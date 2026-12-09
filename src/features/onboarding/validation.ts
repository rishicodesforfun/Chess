import type { SitePlatform } from '../../types'

const LICHESS_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|[-_](?=[a-zA-Z0-9])){1,19}$/

export interface OnboardingValidationResult {
  valid: boolean
  normalizedUsername: string
  error: string | null
}

export function validateOnboardingForm(
  username: string,
  platform: SitePlatform,
): OnboardingValidationResult {
  const trimmed = username.trim()

  if (platform === 'chesscom') {
    return {
      valid: false,
      normalizedUsername: trimmed,
      error: 'Chess.com import is coming soon. Please select Lichess.',
    }
  }

  if (!trimmed) {
    return {
      valid: false,
      normalizedUsername: '',
      error: 'Enter your Lichess username to continue.',
    }
  }

  if (trimmed.length < 2 || trimmed.length > 20) {
    return {
      valid: false,
      normalizedUsername: trimmed,
      error: 'Lichess usernames must be between 2 and 20 characters.',
    }
  }

  if (!LICHESS_USERNAME_RE.test(trimmed)) {
    return {
      valid: false,
      normalizedUsername: trimmed,
      error:
        'Use only letters, numbers, hyphens, or underscores (no spaces or special characters).',
    }
  }

  return {
    valid: true,
    normalizedUsername: trimmed,
    error: null,
  }
}
