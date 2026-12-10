import { copy } from '../../content/copy'
import { DialogNavigation } from '../../components/ConfirmDialog'

interface ShortcutsDialogProps {
  open: boolean
  onClose: () => void
}

const SHORTCUTS = [
  { key: '← / →', action: copy.ShortcutsDialog.stepBackwardForwardInMoveList },
  { key: copy.homeEndKeys, action: copy.ShortcutsDialog.jumpToStartOrLivePosition },
  { key: 'F', action: copy.ShortcutsDialog.flipBoardOrientation },
  { key: 'N', action: copy.ShortcutsDialog.startANewGame },
  { key: '?', action: copy.ShortcutsDialog.toggleThisShortcutsDialog },
]

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  return (
    <>
    <DialogNavigation open={open} onClose={onClose} />
    {open && <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div className="modal-card">
        <h2 id="shortcuts-title" className="modal-title">
          {copy.ShortcutsDialog.keyboardShortcuts}</h2>
        <dl className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <div key={item.key} className="shortcut-row">
              <dt>
                <kbd className="kbd">{item.key}</kbd>
              </dt>
              <dd>{item.action}</dd>
            </div>
          ))}
        </dl>
        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {copy.ShortcutsDialog.close}</button>
        </div>
      </div>
    </div>}
    </>
  )
}
