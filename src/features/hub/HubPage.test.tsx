import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MOCK_STATS, MOCK_VERSIONS, getMockJobStatus } from '../../api/mocks'
import { ActiveUserProvider } from '../../state/ActiveUserContext'
import { HubPage } from './HubPage'

const api = vi.hoisted(() => ({
  getPlayerStats: vi.fn(),
  getCloneVersions: vi.fn(),
  getCloneStatus: vi.fn(),
  startCloneJob: vi.fn(),
  isMockModeEnabled: () => false,
}))
vi.mock('../../api/client', () => api)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('playyourself.username.v1', 'alice')
  api.getPlayerStats.mockResolvedValue(MOCK_STATS)
  api.getCloneVersions.mockResolvedValue(MOCK_VERSIONS)
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  localStorage.clear()
})
function mount() {
  render(
    <ActiveUserProvider>
      <MemoryRouter>
        <HubPage />
      </MemoryRouter>
    </ActiveUserProvider>,
  )
}

it('offers an update only at the actual 100-game threshold', async () => {
  mount()
  expect(await screen.findByRole('link', { name: 'Update my clone' })).toHaveAttribute(
    'href',
    '/versions/update',
  )
  expect(screen.queryByRole('link', { name: 'Play my clone' })).not.toBeInTheDocument()
})
it('plays the latest version when no update is due', async () => {
  api.getCloneVersions.mockResolvedValue({ ...MOCK_VERSIONS, newGamesSinceLastTrain: 99 })
  mount()
  fireEvent.click(await screen.findByRole('link', { name: 'Play my clone' }))
  expect(localStorage.getItem('playyourself.version.v1')).toBe('v2')
  expect(screen.queryByRole('link', { name: 'Update my clone' })).not.toBeInTheDocument()
})
it('puts a running job ahead of an update', async () => {
  localStorage.setItem('playyourself.job.v1', 'alice')
  api.getCloneStatus.mockResolvedValue(getMockJobStatus('alice', 1))
  mount()
  const links = await screen.findAllByRole('link', { name: 'View progress' })
  expect(links[0]).toHaveAttribute('href', '/progress')
  expect(screen.queryByRole('link', { name: 'Update my clone' })).not.toBeInTheDocument()
})
it('does not substitute fixture findings or versions after a failure', async () => {
  api.getPlayerStats.mockRejectedValue(new Error('Offline'))
  api.getCloneVersions.mockRejectedValue(new Error('Offline'))
  mount()
  expect(await screen.findByRole('alert')).toHaveTextContent('Offline')
  expect(screen.queryByText('+18.5')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Play my clone' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Build my clone' })).toBeInTheDocument()
})
