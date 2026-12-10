import type {
  CloneJobStatus,
  DrawOfferResponse,
  ExportedClonePayload,
  OpponentMoveRequest,
  OpponentMoveResponse,
  PlayerStatsResponse,
  SitePlatform,
  VersionsResponse,
} from '../types'
import {
  MOCK_STATS,
  MOCK_VERSIONS,
  getMockDrawOffer,
  getMockJobStatus,
  getMockOpponentMove,
} from './mocks'

const DEFAULT_API_URL = 'http://localhost:8000'
const DEFAULT_TIMEOUT_MS = 10_000

export type ApiErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'USER_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'INVALID_RESPONSE'
  | 'SERVER_ERROR'

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status?: number

  constructor(message: string, code: ApiErrorCode, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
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

export function isMockModeEnabled(): boolean {
  return import.meta.env.VITE_USE_MOCKS === 'true'
}

function extractDetail(payload: unknown): string | null {
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>
    if (typeof record.detail === 'string' && record.detail.trim()) return record.detail.trim()
    if (typeof record.error === 'string' && record.error.trim()) return record.error.trim()
    if (typeof record.message === 'string' && record.message.trim()) return record.message.trim()
  }
  return null
}

function mapHttpError(status: number, detail: string | null): ApiError {
  if (status === 404) {
    return new ApiError(
      detail ?? 'Player or resource was not found on the backend.',
      'USER_NOT_FOUND',
      status,
    )
  }
  if (status === 429) {
    return new ApiError(
      detail ?? 'Rate limit reached. Please wait a moment and try again.',
      'RATE_LIMITED',
      status,
    )
  }
  return new ApiError(detail ?? `Backend returned HTTP ${status}.`, 'SERVER_ERROR', status)
}

async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const baseUrl = getApiBaseUrl()
  const controller = new AbortController()
  const externalSignal = init.signal

  const onExternalAbort = () => controller.abort()
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort()
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true })
  }

  let timedOut = false
  const timer = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...init.headers,
      },
    })

    let payload: unknown
    try {
      payload = await response.json()
    } catch (error) {
      if (controller.signal.aborted) throw error
      if (!response.ok) {
        throw mapHttpError(response.status, null)
      }
      throw new ApiError(
        'Backend returned an invalid JSON response.',
        'INVALID_RESPONSE',
        response.status,
      )
    }

    if (!response.ok) {
      throw mapHttpError(response.status, extractDetail(payload))
    }

    return payload as T
  } catch (error) {
    if (timedOut) {
      throw new ApiError('Request timed out waiting for the local backend.', 'TIMEOUT')
    }
    if (controller.signal.aborted) {
      throw new DOMException('Request aborted.', 'AbortError')
    }
    if (error instanceof ApiError) throw error
    throw new ApiError(
      `Cannot reach the local backend at ${baseUrl}. Make sure the FastAPI server is running.`,
      'NETWORK_ERROR',
    )
  } finally {
    window.clearTimeout(timer)
    externalSignal?.removeEventListener('abort', onExternalAbort)
  }
}

export async function getOpponentMove(
  req: OpponentMoveRequest,
  signal?: AbortSignal,
): Promise<OpponentMoveResponse> {
  if (isMockModeEnabled()) {
    return getMockOpponentMove(req.fen)
  }
  const data = await requestJson<OpponentMoveResponse>(
    '/move',
    { method: 'POST', body: JSON.stringify(req), signal },
    15_000,
  )
  if (!data || (typeof data.move !== 'string' && !(data.from && data.to))) {
    throw new ApiError('Backend response did not include a legal move.', 'INVALID_RESPONSE')
  }
  return data
}

export async function offerDrawToClone(
  fen: string,
  username?: string,
  signal?: AbortSignal,
): Promise<DrawOfferResponse> {
  if (isMockModeEnabled()) {
    return getMockDrawOffer()
  }
  return requestJson<DrawOfferResponse>('/draw-offer', {
    method: 'POST',
    body: JSON.stringify({ fen, username }),
    signal,
  })
}

export async function startCloneJob(
  username: string,
  platform: SitePlatform,
): Promise<CloneJobStatus> {
  if (isMockModeEnabled()) {
    return getMockJobStatus(username, 0)
  }
  return requestJson<CloneJobStatus>('/clone', {
    method: 'POST',
    body: JSON.stringify({ username, platform }),
  })
}

export async function getCloneStatus(username: string, mockStep = 3): Promise<CloneJobStatus> {
  if (isMockModeEnabled()) {
    return getMockJobStatus(username, mockStep)
  }
  return requestJson<CloneJobStatus>(`/clone/status?username=${encodeURIComponent(username)}`)
}

export async function cancelCloneJob(username: string): Promise<void> {
  if (isMockModeEnabled()) return
  await requestJson<{ ok: boolean }>(`/clone/cancel`, {
    method: 'POST',
    body: JSON.stringify({ username }),
  })
}

export async function getPlayerStats(username: string): Promise<PlayerStatsResponse> {
  if (isMockModeEnabled()) {
    return { ...MOCK_STATS, username }
  }
  return requestJson<PlayerStatsResponse>(`/stats/${encodeURIComponent(username)}`)
}

export async function getCloneVersions(username: string): Promise<VersionsResponse> {
  if (isMockModeEnabled()) {
    return { ...MOCK_VERSIONS, username }
  }
  return requestJson<VersionsResponse>(`/versions/${encodeURIComponent(username)}`)
}

export async function clearCachedGames(username: string): Promise<void> {
  if (isMockModeEnabled()) return
  await requestJson<{ ok: boolean }>(`/data/cache/${encodeURIComponent(username)}`, {
    method: 'DELETE',
  })
}

export async function deleteClone(username: string, version?: string): Promise<void> {
  if (isMockModeEnabled()) return
  const query = version ? `?version=${encodeURIComponent(version)}` : ''
  await requestJson<{ ok: boolean }>(`/models/${encodeURIComponent(username)}${query}`, {
    method: 'DELETE',
  })
}

export async function importClonePayload(payload: ExportedClonePayload): Promise<void> {
  if (isMockModeEnabled()) return
  await requestJson<{ ok: boolean }>('/models/import', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
