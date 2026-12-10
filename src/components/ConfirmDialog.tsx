import { copy } from '../content/copy'
import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {

  return (
    <>
    <DialogNavigation open={open} onClose={onCancel} />
    {open && (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="modal-card">
        <h2 id="confirm-title" className="modal-title">
          {title}
        </h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{description}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            {copy.ConfirmDialog.cancel}</button>
          <button
            type="button"
            className={destructive ? 'btn btn-danger' : 'btn btn-primary'}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>)}
    </>
  )
}


// Dialog state gets its own history entry, so Back dismisses it before leaving the page.
export function DialogNavigation({ open, onClose }: { open: boolean; onClose: () => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const marker = useId()
  const launched = useRef(false)
  const entered = useRef(false)
  const close = useRef(onClose)
  const active = location.state?.dialog === marker
  useLayoutEffect(() => { close.current = onClose }, [onClose])

  useEffect(() => {
    if (open && !launched.current) {
      launched.current = true
      if (active) entered.current = true
      else navigate(location.pathname + location.search + location.hash, { replace: Boolean(location.state?.dialog), state: { ...location.state, dialog: marker } })
    } else if (open && active) entered.current = true
    else if (open && entered.current) {
      entered.current = false
      launched.current = false
      close.current()
    } else if (!open) {
      if (active && launched.current) navigate(-1)
      else if (active) {
        const state = { ...location.state }
        delete state.dialog
        navigate(location.pathname + location.search + location.hash, { replace: true, state })
      }
      entered.current = false
      launched.current = false
    }
  }, [open, active, location, navigate, marker])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    const buttons = () => Array.from(dialog?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]') ?? [])
    buttons()[0]?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close.current() }
      if (event.key === 'Tab') {
        const elements = buttons()
        const target = event.shiftKey ? elements.at(-1) : elements[0]
        if (document.activeElement === (event.shiftKey ? elements[0] : elements.at(-1))) {
          event.preventDefault(); target?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); previous?.focus() }
  }, [open])
  return null
}
