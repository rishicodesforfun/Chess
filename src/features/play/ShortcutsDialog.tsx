import { useEffect } from 'react'

interface ShortcutsDialogProps {
  open: boolean
  onClose: () => void
}

const SHORTCUTS = [
  { key: '← / →', action: 'Step backward / forward in move list' },
  { key: 'Home / End', action: 'Jump to start or live position' },
  { key: 'F', action: 'Flip board orientation' },
  { key: 'N', action: 'Start a new game' },
  { key: '?', action: 'Toggle this shortcuts dialog' },
]

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <div className="modal-card">
        <h2 id="shortcuts-title" className="modal-title">
          Keyboard Shortcuts
        </h2>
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
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
