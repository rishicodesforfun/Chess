import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, getApiBaseUrl, getOpponentMove } from './client'

describe('API client', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('normalizes VITE_API_URL trailing slashes', () => {
    vi.stubEnv('VITE_API_URL', 'http://127.0.0.1:9000///')
    expect(getApiBaseUrl()).toBe('http://127.0.0.1:9000')
  })

  it('returns parsed move on successful POST /move', async () => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ move: 'e7e5' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const result = await getOpponentMove(
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    )
    expect(result.move).toBe('e7e5')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8000/move',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('throws descriptive ApiError when backend is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(getOpponentMove('startpos')).rejects.toMatchObject({
      name: 'ApiError',
      message: expect.stringContaining('Backend is not reachable'),
    })
  })

  it('throws ApiError with HTTP status and detail when backend returns an error', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ detail: 'Invalid FEN' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    await expect(getOpponentMove('bad-fen')).rejects.toThrowError(ApiError)
    await expect(getOpponentMove('bad-fen')).rejects.toMatchObject({
      status: 400,
      message: 'Invalid FEN',
    })
  })

  it('throws ApiError when response JSON is missing move fields', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await expect(getOpponentMove('startpos')).rejects.toThrowError(
      'Backend response did not include a move.',
    )
  })
})
