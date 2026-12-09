import type { OpponentMoveResponse, PromotionPiece } from '../types'

const DEFAULT_API_URL = 'http://localhost:8000'

export class ApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL
  const raw =
    typeof configured === 'string' && configured.trim().length > 0
      ? configured.trim()
      : DEFAULT_API_URL
  return raw.replace(/\/+$/, '')
}

function isPromotionPiece(value: unknown): value is PromotionPiece {
  return value === 'q' || value === 'r' || value === 'b' || value === 'n'
}

function parseErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>
    if (typeof record.detail === 'string' && record.detail.trim()) return record.detail
    if (typeof record.error === 'string' && record.error.trim()) return record.error
    if (typeof record.message === 'string' && record.message.trim()) return record.message
  }
  return fallback
}

export async function getOpponentMove(
  fen: string,
  signal?: AbortSignal,
): Promise<OpponentMoveResponse> {
  const baseUrl = getApiBaseUrl()
  const url = `${baseUrl}/move`

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fen }),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(
      `Backend is not reachable at ${baseUrl}. Start the FastAPI server or switch to Local mode.`,
    )
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    if (!response.ok) {
      throw new ApiError(`Backend returned HTTP ${response.status}`, response.status)
    }
    throw new ApiError('Backend returned an invalid JSON response.', response.status)
  }

  if (!response.ok) {
    throw new ApiError(
      parseErrorMessage(payload, `Backend returned HTTP ${response.status}`),
      response.status,
    )
  }

  if (typeof payload !== 'object' || payload === null) {
    throw new ApiError('Backend returned an unexpected response shape.', response.status)
  }

  const record = payload as Record<string, unknown>
  const moveStr = typeof record.move === 'string' ? record.move.trim() : ''
  const fromStr = typeof record.from === 'string' ? record.from.trim() : undefined
  const toStr = typeof record.to === 'string' ? record.to.trim() : undefined

  if (!moveStr && !(fromStr && toStr)) {
    throw new ApiError('Backend response did not include a move.', response.status)
  }

  return {
    move:
      moveStr || `${fromStr}${toStr}${isPromotionPiece(record.promotion) ? record.promotion : ''}`,
    from: fromStr,
    to: toStr,
    promotion: isPromotionPiece(record.promotion) ? record.promotion : undefined,
    fen: typeof record.fen === 'string' ? record.fen : undefined,
  }
}
