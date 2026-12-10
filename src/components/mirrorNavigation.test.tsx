import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { ActiveUserProvider } from '../state/ActiveUserContext'
import { SettingsProvider } from '../state/SettingsContext'
import { ToastProvider } from '../state/ToastContext'
import { AppShell } from './AppShell'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})
afterEach(cleanup)

function mount(imported = false) {
  if (imported) {
    localStorage.setItem('playyourself.username.v1', 'alice')
    localStorage.setItem('playyourself.imported.v1', 'alice')
  }
  return render(
    <SettingsProvider>
      <ToastProvider>
        <ActiveUserProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppShell />}>
                <Route path="/" element={<h1>Home</h1>} />
                <Route
                  path="/play"
                  element={
                    <>
                      <h1>Game</h1>
                      <Link to="/stats">Inspect games</Link>
                    </>
                  }
                />
                <Route path="/stats" element={<h1>Findings</h1>} />
                <Route path="/settings" element={<h1>Preferences</h1>} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ActiveUserProvider>
      </ToastProvider>
    </SettingsProvider>,
  )
}

it('hides full navigation before an import, including with only a saved username', () => {
  localStorage.setItem('playyourself.username.v1', 'alice')
  mount()
  expect(screen.queryByRole('navigation', { name: 'Primary navigation' })).not.toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: 'Mobile navigation' })).not.toBeInTheDocument()
})

it('offers exactly four labelled destinations after import', () => {
  mount(true)
  const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
  expect(
    within(nav)
      .getAllByRole('link')
      .map((el) => el.textContent),
  ).toEqual(['Play', 'Insights', 'My Clone'])
  expect(within(nav).getByRole('button', { name: 'More' })).toBeInTheDocument()
})

it('closes More on browser Back and Escape without leaving the screen or double-popping', async () => {
  mount(true)
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('link', {
      name: 'Play',
    }),
  )
  const more = within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole(
    'button',
    { name: 'More' },
  )
  fireEvent.click(more)
  await screen.findByRole('dialog', { name: 'More' })
  await act(async () => {
    window.history.back()
  })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(window.location.pathname).toBe('/play')
  fireEvent.click(more)
  await screen.findByRole('dialog')
  fireEvent.keyDown(window, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  await waitFor(() => expect(window.history.state?.usr?.dialog).toBeUndefined())
  fireEvent.click(screen.getByRole('button', { name: 'Back' }))
  await waitFor(() => expect(window.location.pathname).toBe('/'))
})

it('restores internal history after remount and handles browser forward', async () => {
  let page = mount(true)
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('link', {
      name: 'Play',
    }),
  )
  fireEvent.click(screen.getByRole('link', { name: 'Inspect games' }))
  page.unmount()
  page = mount(true)
  fireEvent.click(screen.getByRole('button', { name: 'Back' }))
  await screen.findByRole('heading', { name: 'Game' })
  await act(async () => {
    window.history.forward()
  })
  await screen.findByRole('heading', { name: 'Findings' })
  page.unmount()
})

it('does not leave a phantom screen when Forward revisits a dismissed menu', async () => {
  mount(true)
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('link', {
      name: 'Play',
    }),
  )
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Primary navigation' })).getByRole('button', {
      name: 'More',
    }),
  )
  await screen.findByRole('dialog')
  fireEvent.keyDown(window, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  const closedEntry = window.history.state?.key
  await act(async () => {
    window.history.forward()
  })
  await waitFor(() => expect(window.history.state?.key).not.toBe(closedEntry))
  await waitFor(() => expect(window.history.state?.usr?.dialog).toBeUndefined())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await waitFor(() => expect(window.history.state?.usr?.dialog).toBeUndefined())
  fireEvent.click(screen.getByRole('button', { name: 'Back' }))
  await waitFor(() => expect(window.location.pathname).toBe('/'))
})
