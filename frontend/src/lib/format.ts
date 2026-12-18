import type { Currency } from './types'

export function money(value: number | null | undefined, currency: Currency = 'TRY'): string {
  const n = Number(value ?? 0)
  try {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency, minimumFractionDigits: 2 }).format(n)
  } catch {
    return `${n.toFixed(2)} ${currency}`
  }
}

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }).format(d)
}

export function formatIban(iban: string): string {
  return iban.replace(/(.{4})/g, '$1 ').trim()
}

export function formatCardInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim()
}

/** Rastgele, geçerli formatta bir TR IBAN üretir (TR + 24 hane). */
export function randomIban(): string {
  let digits = ''
  for (let i = 0; i < 24; i++) digits += Math.floor(Math.random() * 10)
  return `TR${digits}`
}

/** Yerel geçmiş: backend'de liste endpoint'i olmayan kayıtlar için (ödemeler, takas talepleri). */
export function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch { return fallback }
}
export function saveLocal(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* yoksay */ }
}

export const currencies: Currency[] = ['TRY', 'USD', 'EUR']

/** pos-service commission_rates tablosundaki vade → komisyon eşlemesi */
export const settlementOptions = [
  { days: 0, label: 'Anında', rate: 0.0345 },
  { days: 7, label: '7 gün', rate: 0.025 },
  { days: 15, label: '15 gün', rate: 0.018 },
  { days: 30, label: '30 gün', rate: 0.01 },
  { days: 45, label: '45 gün', rate: 0 },
]

export function percent(rate: number | null | undefined): string {
  return `%${(Number(rate ?? 0) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}`
}
