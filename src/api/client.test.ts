import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, getApiBaseUrl, getOpponentMove, getPlayerStats, startCloneJob } from './client'

describe('API client error mapping and configuration', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    vi.useRealTimers()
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

  function stallResponseBody() {
    const json = vi.fn()
    let requestSignal: AbortSignal
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      requestSignal = init!.signal as AbortSignal
      const response = new Response(null, { status: 200 })
      json.mockImplementation(
        () =>
          new Promise((_resolve, reject) => {
            requestSignal.addEventListener(
              'abort',
              () => reject(new DOMException('Aborted', 'AbortError')),
              { once: true },
            )
          }),
      )
      response.json = json
      return response
    })
    return { json, signal: () => requestSignal }
  }

  it('times out when headers arrive but the response body stalls', async () => {
    vi.useFakeTimers()
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    const body = stallResponseBody()
    const rejection = expect(getOpponentMove({ fen: 'startpos' })).rejects.toMatchObject({
      code: 'TIMEOUT',
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(body.json).toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(15_000)
    await rejection
    expect(body.signal().aborted).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('honors external cancellation while reading the response body', async () => {
    vi.useFakeTimers()
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    const body = stallResponseBody()
    const controller = new AbortController()
    const removeListener = vi.spyOn(controller.signal, 'removeEventListener')
    const rejection = expect(
      getOpponentMove({ fen: 'startpos' }, controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' })
    await vi.advanceTimersByTimeAsync(0)
    expect(body.json).toHaveBeenCalled()
    controller.abort()
    await rejection
    expect(body.signal().aborted).toBe(true)
    expect(removeListener).toHaveBeenCalledWith('abort', expect.any(Function))
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves invalid JSON errors and cleans up after parsing fails', async () => {
    vi.useFakeTimers()
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('invalid JSON'))
    await expect(getOpponentMove({ fen: 'startpos' })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
    expect(vi.getTimerCount()).toBe(0)
  })
})
