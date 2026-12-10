import { cleanup, fireEvent, render, screen, waitFor, within, act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { routeList, routes } from './config/routes'
import { copy } from './content/copy'

vi.mock('./features/play/PlayBoard', () => ({ PlayBoard: () => <div /> }))
vi.mock('./components/MiniBoard', () => ({ MiniBoard: () => <div /> }))
vi.mock('./features/play/sound', () => ({ playMoveSound: vi.fn() }))

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(cleanup)

const registered = routeList.filter((route) => route.path !== '*')
describe('Registered routes', () => {
  it.each(registered)('renders $path on a direct load and remount', async (route) => {
    window.history.replaceState(null, '', route.path)
    let page = render(<App />)
    const main = await screen.findByRole('main')
    await within(main).findByRole('heading', { level: 1 })
    if (route.status === 'placeholder') {
      expect(within(main).getByRole('heading', { name: route.label })).toBeInTheDocument()
      expect(within(main).getByText(route.description)).toBeInTheDocument()
      expect(within(main).getByText(copy.planned(route.day))).toBeInTheDocument()
    }
    page.unmount()
    page = render(<App />)
    await within(await screen.findByRole('main')).findByRole('heading', { level: 1 })
    expect(screen.queryByText(copy.NotFoundPage.pageNotFound)).not.toBeInTheDocument()
  })
})

it('browser Back and Forward navigate between screens, including after remount', async () => {
  window.history.replaceState(null, '', routes.home.path)
  const first = render(<App />)
  await screen.findByRole('heading', { name: copy.headline })
  fireEvent.click(screen.getByRole('link', { name: copy.local }))
  await screen.findByRole('heading', { name: 'White to move' })
  fireEvent.click(screen.getByRole('link', { name: 'Home' }))
  await screen.findByRole('heading', { name: copy.headline })
  await act(async () => {
    window.history.back()
  })
  await screen.findByRole('heading', { name: 'White to move' })
  await act(async () => {
    window.history.forward()
  })
  await screen.findByRole('heading', { name: copy.headline })
  first.unmount()
  render(<App />)
  await screen.findByRole('heading', { name: copy.headline })
  fireEvent.click(screen.getByRole('link', { name: copy.local }))
  await screen.findByRole('heading', { name: 'White to move' })
  fireEvent.click(screen.getByRole('button', { name: copy.back }))
  await screen.findByRole('heading', { name: copy.headline })
})

it('browser Back closes a dialog before leaving Play; Escape closes it too', async () => {
  window.history.replaceState(null, '', routes.play.path)
  render(<App />)
  await screen.findByRole('heading', { name: 'White to move' })
  fireEvent.click(screen.getByRole('button', { name: copy.PlayPage.keyboardShortcuts }))
  await screen.findByRole('dialog')
  await act(async () => {
    window.history.back()
  })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(window.location.pathname).toBe(routes.play.path)
  fireEvent.click(screen.getByRole('button', { name: copy.PlayPage.keyboardShortcuts }))
  await screen.findByRole('dialog')
  fireEvent.keyDown(window, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(window.location.pathname).toBe(routes.play.path)
})

it('the placeholder Back button falls back to its parent on a deep link', async () => {
  window.history.replaceState(null, '', routes.drills.path)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: copy.backToPrevious }))
  await screen.findByRole('heading', { name: copy.StatsPage.noPlayerSelected })
  expect(window.location.pathname).toBe(routes.stats.path)
})
