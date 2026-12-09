import { useState, type ChangeEvent } from 'react'
import { clearCachedGames, deleteClone, importClonePayload } from '../../api/client'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useActiveUser } from '../../state/ActiveUserContext'
import { useSettings } from '../../state/SettingsContext'
import { useToast } from '../../state/ToastContext'
import type {
  AnimationSpeed,
  BoardTheme,
  ExportedClonePayload,
  PieceSet,
  ThemePreference,
} from '../../types'

type DestructiveAction = 'clear_cache' | 'delete_clone' | null

export function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettings()
  const { username, selectedVersion } = useActiveUser()
  const { pushToast } = useToast()

  const [pendingAction, setPendingAction] = useState<DestructiveAction>(null)
  const [busy, setBusy] = useState(false)

  const handleConfirmDestructive = async () => {
    if (!pendingAction) return
    const targetUser = username || 'local'
    setBusy(true)
    try {
      if (pendingAction === 'clear_cache') {
        await clearCachedGames(targetUser)
        pushToast('Cached games cleared.', 'success')
      } else {
        await deleteClone(targetUser, selectedVersion)
        pushToast(`Deleted clone ${selectedVersion}.`, 'success')
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Action failed.', 'error')
    } finally {
      setBusy(false)
      setPendingAction(null)
    }
  }

  const handleExportClone = () => {
    const payload: ExportedClonePayload = {
      formatVersion: 1,
      username: username || 'local_player',
      version: selectedVersion,
      exportedAt: new Date().toISOString(),
      metadata: {
        version: selectedVersion,
        createdAt: new Date().toISOString(),
        gamesUsed: 0,
        baselineAccuracy: 0,
        fineTunedAccuracy: 0,
        earlySignal: true,
      },
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${payload.username}-${selectedVersion}.clone.json`
    link.click()
    URL.revokeObjectURL(url)
    pushToast('Exported clone metadata file.', 'success')
  }

  const handleImportClone = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as Partial<ExportedClonePayload>
      if (parsed.formatVersion !== 1 || !parsed.username || !parsed.version) {
        pushToast('Invalid clone export file format.', 'error')
        return
      }
      await importClonePayload(parsed as ExportedClonePayload)
      pushToast(`Imported clone ${parsed.username} (${parsed.version}).`, 'success')
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not import clone file.', 'error')
    }
  }

  return (
    <section
      style={{
        maxWidth: '720px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
      }}
      aria-label="Settings"
    >
      <h1 style={{ margin: 0 }}>Settings</h1>

      <div
        className="card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        <div>
          <label htmlFor="pref-theme" className="form-label">
            Theme
          </label>
          <select
            id="pref-theme"
            className="select"
            value={settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as ThemePreference })}
          >
            <option value="system">System default</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>

        <div>
          <label htmlFor="pref-board" className="form-label">
            Board theme
          </label>
          <select
            id="pref-board"
            className="select"
            value={settings.boardTheme}
            onChange={(e) => updateSettings({ boardTheme: e.target.value as BoardTheme })}
          >
            <option value="brown">Classic brown</option>
            <option value="green">Tournament green</option>
            <option value="blue">Slate blue</option>
            <option value="ic">Neutral grey</option>
          </select>
        </div>

        <div>
          <label htmlFor="pref-pieces" className="form-label">
            Piece style
          </label>
          <select
            id="pref-pieces"
            className="select"
            value={settings.pieceSet}
            onChange={(e) => updateSettings({ pieceSet: e.target.value as PieceSet })}
          >
            <option value="cburnett">Cburnett (Lichess)</option>
            <option value="alpha">Cburnett high-contrast</option>
          </select>
        </div>

        <div>
          <label htmlFor="pref-anim" className="form-label">
            Animation speed
          </label>
          <select
            id="pref-anim"
            className="select"
            value={settings.animationSpeed}
            onChange={(e) => updateSettings({ animationSpeed: e.target.value as AnimationSpeed })}
          >
            <option value="normal">Normal</option>
            <option value="fast">Fast</option>
            <option value="off">Off</option>
          </select>
        </div>
      </div>

      <div
        className="card"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
      >
        <label
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minHeight: 36 }}
        >
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
          />
          <span>Play move, capture, and check sounds</span>
        </label>

        <label
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minHeight: 36 }}
        >
          <input
            type="checkbox"
            checked={settings.confirmMoves}
            onChange={(e) => updateSettings({ confirmMoves: e.target.checked })}
          />
          <span>Ask for confirmation before committing a move</span>
        </label>

        <label
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minHeight: 36 }}
        >
          <input
            type="checkbox"
            checked={settings.showCoordinates}
            onChange={(e) => updateSettings({ showCoordinates: e.target.checked })}
          />
          <span>Show board rank and file coordinates</span>
        </label>

        <label
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', minHeight: 36 }}
        >
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
          />
          <span>Reduced motion (disables transitions and board animations)</span>
        </label>

        <div style={{ marginTop: 'var(--space-2)' }}>
          <button type="button" className="btn btn-secondary" onClick={resetSettings}>
            Reset preferences
          </button>
        </div>
      </div>

      <div
        className="card"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
      >
        <h2 style={{ margin: 0, fontSize: 'var(--text-lg)' }}>Data management</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <button type="button" className="btn btn-secondary" onClick={handleExportClone}>
            Export clone
          </button>
          <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
            Import clone
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => void handleImportClone(e)}
            />
          </label>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => setPendingAction('clear_cache')}
          >
            Clear cached games
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => setPendingAction('delete_clone')}
          >
            Delete clone ({selectedVersion})
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction === 'clear_cache'
            ? 'Clear cached games?'
            : `Delete clone ${selectedVersion}?`
        }
        description={
          pendingAction === 'clear_cache'
            ? 'This removes locally cached Lichess games and Stockfish evaluations for the active player.'
            : 'This permanently deletes the selected clone weights folder on disk.'
        }
        confirmLabel={pendingAction === 'clear_cache' ? 'Clear cache' : 'Delete clone'}
        destructive
        onConfirm={() => void handleConfirmDestructive()}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  )
}
