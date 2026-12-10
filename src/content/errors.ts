import { copy } from './copy'

// Keep API diagnostics intact while showing recovery language in the interface.
export function errorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'NETWORK_ERROR'
  )
    return copy.errors.localService
  return error instanceof Error ? error.message : fallback
}
