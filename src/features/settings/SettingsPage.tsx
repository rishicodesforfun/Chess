import { useBoardPalette } from '../../components/useBoardPalette'
import { errorMessage } from '../../content/errors'
import { Link } from 'react-router-dom'
import { routes } from '../../config/routes'
import { copy } from '../../content/copy'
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
  const boardPalette = useBoardPalette()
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
        pushToast(copy.SettingsPage.cachedGamesCleared, 'success')
      } else {
        await deleteClone(targetUser, selectedVersion)
        pushToast(copy.SettingsPage.deletedClone(selectedVersion), 'success')
      }
    } catch (err) {
      pushToast(errorMessage(err, copy.SettingsPage.actionFailed), 'error')
    } finally {
      setBusy(false)
      setPendingAction(null)
    }
  }

  const handleImportClone = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as Partial<ExportedClonePayload>
      if (parsed.formatVersion !== 1 || !parsed.username || !parsed.version) {
        pushToast(copy.SettingsPage.invalidCloneExportFileFormat, 'error')
        return
      }
      await importClonePayload(parsed as ExportedClonePayload)
      pushToast(copy.SettingsPage.importedClone(parsed.username, parsed.version), 'success')
    } catch (err) {
      pushToast(errorMessage(err, copy.SettingsPage.couldNotImportCloneFile), 'error')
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
      aria-label={copy.SettingsPage.settings}
    >
      <h1 style={{ margin: 0 }}>{copy.SettingsPage.settings}</h1>

      <h2>{copy.presentation.appearanceAndBoard}</h2>
      <div
        className="tool-section"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        <div>
          <label htmlFor="pref-theme" className="form-label">
            {copy.SettingsPage.theme}
          </label>
          <select
            id="pref-theme"
            className="select"
            value={settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as ThemePreference })}
          >
            <option value="system">{copy.SettingsPage.systemDefault}</option>
            <option value="dark">{copy.SettingsPage.dark}</option>
            <option value="light">{copy.SettingsPage.light}</option>
          </select>
        </div>

        <div>
          <label htmlFor="pref-board" className="form-label">
            {copy.SettingsPage.boardTheme}
          </label>
          <select
            id="pref-board"
            className="select"
            value={boardPalette}
            onChange={(e) => {
              try {
                localStorage.setItem(
                  'playyourself.mirror-board.v1',
                  String(e.target.value === 'mirror'),
                )
              } catch {
                /* Preferences still update in memory. */
              }
              window.dispatchEvent(new Event('boardpalettechange'))
              updateSettings({
                boardTheme: e.target.value === 'mirror' ? 'brown' : (e.target.value as BoardTheme),
              })
            }}
          >
            <option value="mirror">{copy.SettingsPage.mirrorStone}</option>
            <option value="brown">{copy.SettingsPage.classicBrown}</option>
            <option value="green">{copy.SettingsPage.tournamentGreen}</option>
            <option value="blue">{copy.SettingsPage.slateBlue}</option>
            <option value="ic">{copy.SettingsPage.neutralGrey}</option>
          </select>
        </div>

        <div>
          <label htmlFor="pref-pieces" className="form-label">
            {copy.SettingsPage.pieceStyle}
          </label>
          <select
            id="pref-pieces"
            className="select"
            value={settings.pieceSet}
            onChange={(e) => updateSettings({ pieceSet: e.target.value as PieceSet })}
          >
            <option value="cburnett">{copy.SettingsPage.cburnettLichess}</option>
            <option value="alpha">{copy.SettingsPage.cburnettHighContrast}</option>
          </select>
        </div>

        <div>
          <label htmlFor="pref-anim" className="form-label">
            {copy.SettingsPage.animationSpeed}
          </label>
          <select
            id="pref-anim"
            className="select"
            value={settings.animationSpeed}
            onChange={(e) => updateSettings({ animationSpeed: e.target.value as AnimationSpeed })}
          >
            <option value="normal">{copy.SettingsPage.normal}</option>
            <option value="fast">{copy.SettingsPage.fast}</option>
            <option value="off">{copy.SettingsPage.off}</option>
          </select>
        </div>
      </div>

      <h2>{copy.presentation.soundAndInteraction}</h2>
      <div
        className="tool-section"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
      >
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            minHeight: 'var(--control-height-small)',
          }}
        >
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
          />
          <span>{copy.SettingsPage.playMoveCaptureAndCheckSounds}</span>
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            minHeight: 'var(--control-height-small)',
          }}
        >
          <input
            type="checkbox"
            checked={settings.confirmMoves}
            onChange={(e) => updateSettings({ confirmMoves: e.target.checked })}
          />
          <span>{copy.SettingsPage.askForConfirmationBeforeCommittingAMove}</span>
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            minHeight: 'var(--control-height-small)',
          }}
        >
          <input
            type="checkbox"
            checked={settings.showCoordinates}
            onChange={(e) => updateSettings({ showCoordinates: e.target.checked })}
          />
          <span>{copy.SettingsPage.showBoardRankAndFileCoordinates}</span>
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            minHeight: 'var(--control-height-small)',
          }}
        >
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
          />
          <span>{copy.SettingsPage.reducedMotionDisablesTransitionsAndBoardAnimations}</span>
        </label>

        <div style={{ marginTop: 'var(--space-2)' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              try {
                localStorage.setItem('playyourself.mirror-board.v1', 'true')
              } catch {
                /* Default palette is still available. */
              }
              window.dispatchEvent(new Event('boardpalettechange'))
              resetSettings()
            }}
          >
            {copy.SettingsPage.resetPreferences}
          </button>
        </div>
      </div>

      <div
        className="tool-section"
        style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
      >
        <h2 id="local-data" style={{ margin: 0, fontSize: 'var(--text-lg)' }}>
          {copy.SettingsPage.dataManagement}
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <Link className="btn btn-secondary" to={routes.export.path}>
            {routes.export.label} <span className="tag">{copy.soon}</span>
          </Link>
          <label className="btn btn-secondary file-import" style={{ cursor: 'pointer' }}>
            {copy.presentation.importVersionMetadata}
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
            {copy.SettingsPage.clearCachedGames}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() => setPendingAction('delete_clone')}
          >
            {copy.SettingsPage.deleteClone}
            {selectedVersion}
            {copy.SettingsPage.text}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={pendingAction !== null}
        title={
          pendingAction === 'clear_cache'
            ? copy.SettingsPage.clearCachedGames2
            : copy.SettingsPage.deleteClone2(selectedVersion)
        }
        description={
          pendingAction === 'clear_cache'
            ? copy.SettingsPage.thisRemovesLocallyCachedLichessGamesAnd
            : copy.SettingsPage.thisPermanentlyDeletesTheSelectedCloneWeights
        }
        confirmLabel={
          pendingAction === 'clear_cache'
            ? copy.SettingsPage.clearCache
            : copy.SettingsPage.deleteClone3
        }
        destructive
        onConfirm={() => void handleConfirmDestructive()}
        onCancel={() => setPendingAction(null)}
      />
    </section>
  )
}
