import { copy } from '../../content/copy'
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
      error: copy.validation.chessComImportIsComingSoonPlease,
    }
  }

  if (!trimmed) {
    return {
      valid: false,
      normalizedUsername: '',
      error: copy.validation.enterYourLichessUsernameToContinue,
    }
  }

  if (trimmed.length < 2 || trimmed.length > 20) {
    return {
      valid: false,
      normalizedUsername: trimmed,
      error: copy.validation.lichessUsernamesMustBeBetween2And,
    }
  }

  if (!LICHESS_USERNAME_RE.test(trimmed)) {
    return {
      valid: false,
      normalizedUsername: trimmed,
      error:
        copy.validation.useOnlyLettersNumbersHyphensOrUnderscores,
    }
  }

  return {
    valid: true,
    normalizedUsername: trimmed,
    error: null,
  }
}
