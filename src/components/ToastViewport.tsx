import { copy } from '../content/copy'
import { useToast } from '../state/ToastContext'
import { Icon } from './Icon'

export function ToastViewport() {
  const { toasts, dismissToast } = useToast()

  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast-item toast-${toast.tone}`} role="status">
          <span>{toast.message}</span>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: '32px', padding: 'var(--space-1)' }}
            onClick={() => dismissToast(toast.id)}
            aria-label={copy.ToastViewport.dismissNotification}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
