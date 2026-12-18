import type { CardType } from '../lib/types'

const skins: Record<string, string> = {
  VISA: 'skin-apricot',
  MASTERCARD: 'skin-plum',
  AMEX: 'skin-mint',
  TROY: 'skin-lilac',
}

function Brand({ type }: { type: string }) {
  if (type === 'MASTERCARD') {
    return (
      <svg width="46" height="28" viewBox="0 0 46 28" aria-label="Mastercard">
        <circle cx="16" cy="14" r="12" fill="rgba(255,255,255,.85)" />
        <circle cx="30" cy="14" r="12" fill="rgba(255,255,255,.45)" />
      </svg>
    )
  }
  return <span className="brand-text">{type}</span>
}

export function CardVisual({ number, holder, month, year, type, inactive, compact }: {
  number: string; holder: string; month?: number | string; year?: number | string
  type: CardType | string; inactive?: boolean; compact?: boolean
}) {
  const mm = month ? String(month).padStart(2, '0') : 'AA'
  const yy = year ? String(year).slice(-2) : 'YY'
  return (
    <div className={`cc ${skins[type] ?? 'skin-apricot'} ${inactive ? 'cc-inactive' : ''} ${compact ? 'cc-compact' : ''}`}>
      <div className="cc-glow" />
      <div className="cc-top">
        <div className="cc-chip"><span /><span /><span /></div>
        <Brand type={type} />
      </div>
      <div className="cc-number">{number || '•••• •••• •••• ••••'}</div>
      <div className="cc-bottom">
        <div>
          <small>KART SAHİBİ</small>
          <span>{holder || 'AD SOYAD'}</span>
        </div>
        <div className="cc-exp">
          <small>SKT</small>
          <span>{mm}/{yy}</span>
        </div>
      </div>
      {inactive && <div className="cc-stamp">PASİF</div>}
    </div>
  )
}
