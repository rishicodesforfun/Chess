import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActiveUserProvider, useActiveUser } from '../state/ActiveUserContext'
import { SettingsProvider } from '../state/SettingsContext'
import { ToastProvider } from '../state/ToastContext'
import { StatsPage } from './stats/StatsPage'
import { VersionsPage } from './versions/VersionsPage'

const api = vi.hoisted(() => ({
  getPlayerStats: vi.fn(),
  getCloneVersions: vi.fn(),
  startCloneJob: vi.fn(),
  isMockModeEnabled: () => false,
}))
vi.mock('../api/client', () => api)

function SwitchUser() {
  const { setUsername } = useActiveUser()
  return <button onClick={() => setUsername('bob')}>Switch player</button>
}
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('playyourself.username.v1', 'alice')
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  localStorage.clear()
})

describe.each([
  {
    name: 'Stats',
    Page: StatsPage,
    fetcher: api.getPlayerStats,
    loading: /Loading stats for/,
    empty: 'No games analysed yet',
    data: { username: 'alice', totalGames: 0 },
  },
  {
    name: 'Versions',
    Page: VersionsPage,
    fetcher: api.getCloneVersions,
    loading: /Loading clone versions for/,
    empty: 'No saved clone weights',
    data: { username: 'alice', versions: [], newGamesSinceLastTrain: 0 },
  },
])('$name loading', ({ Page, fetcher, loading, empty, data }) => {
  function mount() {
    render(
      <SettingsProvider>
        <ToastProvider>
          <ActiveUserProvider>
            <MemoryRouter>
              <SwitchUser />
              <Page />
            </MemoryRouter>
          </ActiveUserProvider>
        </ToastProvider>
      </SettingsProvider>,
    )
  }

  it('waits for the first response before showing an empty state', async () => {
    let resolveRequest!: (value: unknown) => void
    fetcher.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve
      }),
    )
    mount()
    expect(screen.getByText(loading)).toHaveTextContent('alice')
    expect(screen.queryByRole('heading', { name: empty })).not.toBeInTheDocument()
    await act(async () => resolveRequest(data))
    expect(screen.getByRole('heading', { name: empty })).toBeInTheDocument()
  })

  it('shows loading again when switching player', async () => {
    fetcher.mockResolvedValueOnce(data).mockReturnValue(new Promise(() => {}))
    mount()
    await screen.findByRole('heading', { name: empty })
    fireEvent.click(screen.getByRole('button', { name: 'Switch player' }))
    expect(screen.getByText(loading)).toHaveTextContent('bob')
    expect(screen.queryByRole('heading', { name: empty })).not.toBeInTheDocument()
  })

  it('shows loading during retry and then renders the response', async () => {
    let resolveRetry!: (value: unknown) => void
    fetcher.mockRejectedValueOnce(new Error('Offline')).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRetry = resolve
      }),
    )
    mount()
    expect(await screen.findByRole('alert')).toHaveTextContent('Offline')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(screen.getByText(loading)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await act(async () => resolveRetry(data))
    expect(screen.getByRole('heading', { name: empty })).toBeInTheDocument()
  })
})
