import type { Key } from '@lichess-org/chessground/types'
import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOCK_VERSIONS, getMockJobStatus } from '../../api/mocks'
import { ActiveUserProvider } from '../../state/ActiveUserContext'
import { SettingsProvider } from '../../state/SettingsContext'
import { ToastProvider } from '../../state/ToastContext'
import type { DrawOfferResponse } from '../../types'
import { ProgressPage } from '../progress/ProgressPage'
import { VersionsPage } from '../versions/VersionsPage'
import { PlayPage } from './PlayPage'
import type { PlayBoardProps } from './PlayBoard'

const api = vi.hoisted(() => ({
  getOpponentMove: vi.fn(),
  offerDrawToClone: vi.fn(),
  getCloneVersions: vi.fn(),
  getCloneStatus: vi.fn(),
  startCloneJob: vi.fn(),
  cancelCloneJob: vi.fn(),
  isMockModeEnabled: () => false,
}))
vi.mock('../../api/client', () => api)
vi.mock('./sound', () => ({ playMoveSound: vi.fn() }))
vi.mock('./PlayBoard', () => ({
  PlayBoard: ({ onMove, disabled, fen }: PlayBoardProps) => (
    <div>
      <output data-testid="board-fen">{fen}</output>
      {(['e2e4', 'f2f3', 'e7e5', 'g2g4', 'd8h4'] as const).map((move) => (
        <button
          key={move}
          disabled={disabled}
          onClick={() => onMove(move.slice(0, 2) as Key, move.slice(2, 4) as Key)}
        >
          {move}
        </button>
      ))}
    </div>
  ),
}))

function renderPage(children: ReactNode = <PlayPage />, entry = '/play') {
  return render(
    <SettingsProvider>
      <ToastProvider>
        <ActiveUserProvider>
          <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
        </ActiveUserProvider>
      </ToastProvider>
    </SettingsProvider>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  localStorage.setItem('playyourself.username.v1', 'alice')
  api.getOpponentMove.mockResolvedValue({ move: 'e7e5' })
  api.getCloneVersions.mockResolvedValue(MOCK_VERSIONS)
})
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
  localStorage.clear()
})

describe('Clone navigation', () => {
  it('keeps direct local-board navigation local', () => {
    renderPage()
    expect(screen.getByLabelText('Opponent')).toHaveValue('local')
  })

  it('opens and plays the selected clone version from Versions', async () => {
    api.getCloneVersions.mockResolvedValue(MOCK_VERSIONS)
    renderPage(
      <Routes>
        <Route path="/versions" element={<VersionsPage />} />
        <Route path="/play" element={<PlayPage />} />
      </Routes>,
      '/versions',
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Play v2' }))
    expect(screen.getByLabelText('Opponent')).toHaveValue('clone')
    fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
    await waitFor(() =>
      expect(api.getOpponentMove).toHaveBeenCalledWith(
        expect.objectContaining({ username: 'alice', version: 'v2' }),
        expect.any(AbortSignal),
      ),
    )
    await screen.findByRole('heading', { name: 'White to move' })
  })

  it('opens clone mode from the training-complete link', async () => {
    api.getCloneStatus.mockResolvedValue(getMockJobStatus('alice', 3))
    renderPage(
      <Routes>
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/play" element={<PlayPage />} />
      </Routes>,
      '/progress',
    )
    fireEvent.click(await screen.findByRole('link', { name: 'Play your clone' }))
    await screen.findByLabelText('Clone version')
    expect(screen.getByLabelText('Opponent')).toHaveValue('clone')
  })
})

describe('Pending draw offers', () => {
  it('aborts and ignores acceptance from a game that was reset', async () => {
    let resolveOffer!: (response: DrawOfferResponse) => void
    api.offerDrawToClone.mockReturnValue(
      new Promise((resolve) => {
        resolveOffer = resolve
      }),
    )
    renderPage(<PlayPage />, '/play?mode=clone')
    fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
    await screen.findByRole('heading', { name: 'White to move' })
    fireEvent.click(screen.getByRole('button', { name: 'Offer draw' }))
    expect(screen.getByRole('button', { name: 'Offering draw…' })).toBeDisabled()
    const signal = api.offerDrawToClone.mock.calls[0][2] as AbortSignal
    fireEvent.click(screen.getByRole('button', { name: 'Start new game' }))
    expect(signal.aborted).toBe(true)
    await act(async () => resolveOffer({ accepted: true, message: 'Accepted' }))
    expect(screen.queryByRole('dialog', { name: 'Game Over' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'White to move' })).toBeInTheDocument()
  })

  it('still accepts a draw for the current game', async () => {
    api.offerDrawToClone.mockResolvedValue({ accepted: true, message: 'Accepted' })
    renderPage(<PlayPage />, '/play?mode=clone')
    fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
    await screen.findByRole('heading', { name: 'White to move' })
    fireEvent.click(screen.getByRole('button', { name: 'Offer draw' }))
    expect(await screen.findByRole('dialog', { name: 'Game Over' })).toHaveTextContent(
      'Draw by agreement',
    )
  })

  it('aborts a pending offer when leaving the page', async () => {
    api.offerDrawToClone.mockReturnValue(new Promise(() => {}))
    const { unmount } = renderPage(<PlayPage />, '/play?mode=clone')
    fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
    await screen.findByRole('heading', { name: 'White to move' })
    fireEvent.click(screen.getByRole('button', { name: 'Offer draw' }))
    const signal = api.offerDrawToClone.mock.calls[0][2] as AbortSignal
    unmount()
    expect(signal.aborted).toBe(true)
  })
})

describe('Modal keyboard shortcuts', () => {
  it('blocks game shortcuts in the help dialog and resumes after closing it', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
    fireEvent.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }))
    fireEvent.keyDown(window, { key: 'n' })
    expect(screen.getByRole('heading', { name: 'Black to move' })).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Keyboard Shortcuts' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: '?' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'n' })
    expect(screen.getByRole('heading', { name: 'White to move' })).toBeInTheDocument()
  })

  it('does not reset a finished game behind the game-over dialog', () => {
    renderPage()
    for (const move of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) {
      fireEvent.click(screen.getByRole('button', { name: move }))
    }
    fireEvent.keyDown(window, { key: 'n' })
    expect(screen.getByRole('dialog', { name: 'Game Over' })).toHaveTextContent('Checkmate')
    fireEvent.click(screen.getByRole('button', { name: 'Inspect board' }))
    fireEvent.keyDown(window, { key: 'n' })
    expect(screen.getByRole('heading', { name: 'White to move' })).toBeInTheDocument()
  })
})

describe('Live game and history', () => {
  it('keeps live moves while browsing with buttons and arrow keys', () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
    fireEvent.click(screen.getByRole('button', { name: 'e7e5' }))
    const liveFen = screen.getByTestId('board-fen').textContent
    fireEvent.click(screen.getByRole('button', { name: 'Previous move' }))
    expect(screen.getByRole('button', { name: 'e2e4' })).toBeDisabled()
    expect(screen.getByTestId('board-fen').textContent).not.toBe(liveFen)
    fireEvent.keyDown(window, { key: 'Home' })
    expect(screen.getByRole('button', { name: 'First position' })).toBeDisabled()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.click(screen.getByRole('button', { name: 'Return to live game' }))
    expect(screen.getByTestId('board-fen')).toHaveTextContent(liveFen!)
    expect(screen.getAllByRole('button', { name: /Move 1 (White|Black)/ })).toHaveLength(2)
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    fireEvent.click(screen.getByRole('button', { name: 'Live position' }))
    expect(screen.getByTestId('board-fen')).toHaveTextContent(liveFen!)
  })

  it('restores the game after leaving Play or refreshing', () => {
    const first = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
    const liveFen = screen.getByTestId('board-fen').textContent
    first.unmount()
    renderPage()
    expect(screen.getByTestId('board-fen')).toHaveTextContent(liveFen!)
    expect(screen.getByRole('button', { name: 'Move 1 White e4' })).toBeInTheDocument()
  })
})

it('continues the opponent reply without leaving the selected past position', async () => {
  let reply!: (value: { move: string }) => void
  api.getOpponentMove.mockReturnValue(
    new Promise((resolve) => {
      reply = resolve
    }),
  )
  renderPage(<PlayPage />, '/play?mode=clone')
  fireEvent.click(screen.getByRole('button', { name: 'e2e4' }))
  const signal = api.getOpponentMove.mock.calls[0][1] as AbortSignal
  fireEvent.click(screen.getByRole('button', { name: 'First position' }))
  const pastFen = screen.getByTestId('board-fen').textContent
  expect(signal.aborted).toBe(false)
  await act(async () => reply({ move: 'e7e5' }))
  expect(screen.getByTestId('board-fen')).toHaveTextContent(pastFen!)
  fireEvent.click(screen.getByRole('button', { name: 'Return to live game' }))
  expect(screen.getByRole('button', { name: 'Move 1 Black e5' })).toBeInTheDocument()
  expect(screen.getByTestId('board-fen').textContent).not.toBe(pastFen)
})
