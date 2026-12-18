import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

// ---------------- Toast ----------------
type ToastKind = 'success' | 'error' | 'info'
interface ToastItem { id: number; kind: ToastKind; text: string }
const ToastCtx = createContext<(kind: ToastKind, text: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const push = useCallback((kind: ToastKind, text: string) => {
    const id = Date.now() + Math.random()
    setItems(xs => [...xs, { id, kind, text }])
    setTimeout(() => setItems(xs => xs.filter(x => x.id !== id)), 4500)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className={`toast toast-${t.kind}`}>
            <span className="toast-dot" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

// ---------------- Modal ----------------
export function Modal({ open, title, onClose, children, wide }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} onMouseDown={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Kapat"><Icon name="x" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ---------------- Badge ----------------
const badgeTone: Record<string, string> = {
  AUTH_OK: 'mint', PAID: 'mint', COMPLETED: 'mint', CREDIT: 'mint', TRANSFER_IN: 'mint', ACTIVE: 'mint',
  PENDING: 'gold',
  FAILED: 'rose', CANCELLED: 'rose', DEBIT: 'rose', TRANSFER_OUT: 'rose', PASSIVE: 'rose',
  REFUNDED: 'lilac',
}
const badgeLabel: Record<string, string> = {
  AUTH_OK: 'Onaylandı', PAID: 'Ödendi', COMPLETED: 'Tamamlandı', PENDING: 'Beklemede', FAILED: 'Başarısız',
  CANCELLED: 'İptal', REFUNDED: 'İade edildi', CREDIT: 'Para girişi', DEBIT: 'Para çıkışı',
  TRANSFER_IN: 'Gelen transfer', TRANSFER_OUT: 'Giden transfer', ACTIVE: 'Aktif', PASSIVE: 'Pasif',
  CHECKING: 'Vadesiz', SAVINGS: 'Birikim',
}
export function Badge({ value }: { value: string }) {
  return <span className={`badge badge-${badgeTone[value] ?? 'neutral'}`}>{badgeLabel[value] ?? value}</span>
}

// ---------------- Misc ----------------
export function Empty({ icon = 'inbox', title, text, action }: { icon?: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} size={26} /></div>
      <h4>{title}</h4>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function Spinner() { return <span className="spinner" aria-label="Yükleniyor" /> }

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className={`field ${error ? 'field-error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-msg">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

// ---------------- Icons (inline SVG) ----------------
export type IconName =
  | 'home' | 'wallet' | 'card' | 'store' | 'cart' | 'pos' | 'user' | 'logout' | 'plus' | 'x' | 'arrow-up'
  | 'arrow-down' | 'swap' | 'refresh' | 'inbox' | 'check' | 'power' | 'undo' | 'bank' | 'box' | 'edit' | 'menu'

const paths: Record<IconName, ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M16 13h2" /><path d="M3 9h15a3 3 0 0 0 3-3V5" /></>,
  card: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="M2.5 10h19" /><path d="M6.5 15h4" /></>,
  store: <><path d="M4 9h16l-1.2-4.5H5.2L4 9Z" /><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9" /><path d="M5 12v8h14v-8" /></>,
  cart: <><path d="M3 4h2.5l2.2 11h10.6L20.5 7H7" /><circle cx="9.5" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></>,
  pos: <><rect x="5" y="2.5" width="14" height="19" rx="2.5" /><path d="M8 6.5h8v4H8z" /><path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  logout: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5" /><path d="M5 12h11" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  x: <><path d="M6 6l12 12M18 6 6 18" /></>,
  'arrow-up': <><path d="M12 19V5M6 11l6-6 6 6" /></>,
  'arrow-down': <><path d="M12 5v14M6 13l6 6 6-6" /></>,
  swap: <><path d="M7 4 3 8l4 4" /><path d="M3 8h14" /><path d="m17 20 4-4-4-4" /><path d="M21 16H7" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14.8-4M4 5v4h4" /><path d="M4 13a8 8 0 0 0 14.8 4M20 19v-4h-4" /></>,
  inbox: <><path d="M3 13h5l1.5 3h5L16 13h5" /><path d="M5.5 5h13L21 13v6H3v-6L5.5 5Z" /></>,
  check: <><path d="m5 12.5 4.5 4.5L19 7.5" /></>,
  power: <><path d="M12 3v8" /><path d="M6.4 6.6a8 8 0 1 0 11.2 0" /></>,
  undo: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  bank: <><path d="M3 9.5 12 4l9 5.5" /><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" /><path d="M3 20.5h18" /></>,
  box: <><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" /><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
}

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  )
}
