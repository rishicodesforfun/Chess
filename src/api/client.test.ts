import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, getApiBaseUrl, getOpponentMove, getPlayerStats, startCloneJob } from './client'

describe('API client error mapping and configuration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('normalizes VITE_API_URL trailing slashes', () => {
    vi.stubEnv('VITE_API_URL', 'http://127.0.0.1:8080///')
    expect(getApiBaseUrl()).toBe('http://127.0.0.1:8080')
  })

  it('maps network failure to NETWORK_ERROR with clear local-backend message', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(getOpponentMove({ fen: 'startpos' })).rejects.toMatchObject({
      name: 'ApiError',
      code: 'NETWORK_ERROR',
      message: expect.stringContaining('Cannot reach the local backend'),
    })
  })

  it('maps 404 to USER_NOT_FOUND and 429 to RATE_LIMITED', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Lichess user not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(startCloneJob('nobody_123', 'lichess')).rejects.toMatchObject({
      code: 'USER_NOT_FOUND',
      status: 404,
      message: 'Lichess user not found',
    })

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Too many requests' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(getPlayerStats('someone')).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      status: 429,
      message: 'Too many requests',
    })
  })

  it('throws INVALID_RESPONSE when backend omits move fields', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(getOpponentMove({ fen: 'startpos' })).rejects.toThrowError(ApiError)
  })

  it('returns demo stats when VITE_USE_MOCKS=true', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const stats = await getPlayerStats('alice')
    expect(stats.username).toBe('alice')
    expect(stats.openings.length).toBeGreaterThan(0)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
