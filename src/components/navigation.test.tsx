import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ActiveUserProvider } from '../state/ActiveUserContext'
import { SettingsProvider } from '../state/SettingsContext'
import { ToastProvider } from '../state/ToastContext'
import { AppShell } from './AppShell'

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})
afterEach(cleanup)

function open(entries: string[]) {
  render(
    <SettingsProvider>
      <ToastProvider>
        <ActiveUserProvider>
          <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
            <Routes>
              <Route element={<AppShell />}>
                <Route
                  path="/"
                  element={
                    <>
                      <h1>Landing content</h1>
                      <Link to="/play">Play</Link>
                    </>
                  }
                />
                <Route
                  path="/play"
                  element={
                    <>
                      <h1>Play content</h1>
                      <Link to="/stats">Stats</Link>
                    </>
                  }
                />
                <Route path="/stats" element={<h1>Stats content</h1>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </ActiveUserProvider>
      </ToastProvider>
    </SettingsProvider>,
  )
}

describe('Page Back', () => {
  it('returns to the previous internal screen', () => {
    open(['/'])
    fireEvent.click(screen.getAllByRole('link', { name: 'Play' })[0])
    fireEvent.click(screen.getAllByRole('link', { name: 'Stats' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('Play content')).toBeInTheDocument()
  })

  it('does not trust history it has not observed inside the app', () => {
    open(['/play', '/stats'])
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('Landing content')).toBeInTheDocument()
  })

  it('uses the parent on a deep link', () => {
    open(['/stats'])
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText('Landing content')).toBeInTheDocument()
  })
})
