import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth, useCustomerId } from '../lib/auth'
import type { AccountResponse, CardResponse, CartResponse, Currency, TransactionResponse } from '../lib/types'
import { dateTime, money } from '../lib/format'
import { Badge, Empty, Icon, PageHead, Spinner } from '../components/ui'
import { CardVisual } from '../components/CardVisual'

export default function Dashboard() {
  const customerId = useCustomerId()
  const { customer } = useAuth()
  const [accounts, setAccounts] = useState<AccountResponse[] | null>(null)
  const [cards, setCards] = useState<CardResponse[]>([])
  const [cart, setCart] = useState<CartResponse | null>(null)
  const [recent, setRecent] = useState<TransactionResponse[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    (async () => {
      try {
        const [acc, crd] = await Promise.all([api.getAccounts(customerId), api.getCards(customerId)])
        setAccounts(acc); setCards(crd)
        const txs = (await Promise.all(acc.map(a => api.getTransactions(a.id).catch(() => [])))).flat()
        txs.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
        setRecent(txs.slice(0, 6))
      } catch (e) { setErr((e as Error).message); setAccounts([]) }
      api.getCart(customerId).then(setCart).catch(() => {})
    })()
  }, [customerId])

  const totals = (accounts ?? []).reduce<Partial<Record<Currency, number>>>((m, a) => {
    m[a.currency] = (m[a.currency] ?? 0) + Number(a.balance); return m
  }, {})
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar'
  const accMap = new Map((accounts ?? []).map(a => [a.id, a]))

  return (
    <>
      <PageHead title={`${greet}${customer ? `, ${customer.firstName}` : ''}`} sub="Finansal durumuna kısa bir bakış." />
      {err && <div className="alert alert-error">{err}</div>}

      <section className="hero-balance">
        <div>
          <small>Toplam bakiye</small>
          {accounts === null ? <Spinner /> : (
            <div className="hero-amounts">
              {Object.keys(totals).length === 0 && <strong>{money(0)}</strong>}
              {(Object.entries(totals) as [Currency, number][]).map(([c, v], i) => (
                <strong key={c} className={i > 0 ? 'secondary' : ''}>{money(v, c)}</strong>
              ))}
            </div>
          )}
          <p>{accounts?.length ?? 0} hesap · {cards.filter(c => c.active).length} aktif kart</p>
        </div>
        <div className="hero-actions">
          <Link to="/hesaplar" className="btn btn-light"><Icon name="swap" /> Para transferi</Link>
          <Link to="/magaza" className="btn btn-outline-light"><Icon name="store" /> Alışverişe başla</Link>
        </div>
      </section>

      <div className="stats">
        <Stat icon="wallet" tone="apricot" label="Hesaplar" value={String(accounts?.length ?? '—')} to="/hesaplar" />
        <Stat icon="card" tone="mint" label="Kartlar" value={String(cards.length)} to="/kartlar" />
        <Stat icon="cart" tone="lilac" label="Sepetteki ürün" value={String(cart?.items?.reduce((s, i) => s + i.quantity, 0) ?? 0)} to="/sepet" />
        <Stat icon="pos" tone="gold" label="Sepet tutarı" value={cart ? money(cart.totalAmount, cart.currency ?? 'TRY') : money(0)} to="/sepet" />
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-head"><h3>Son işlemler</h3><Link to="/hesaplar" className="link">Tümü</Link></div>
          {recent.length === 0 ? (
            <Empty icon="inbox" title="Henüz işlem yok" text="Hesabına para yatırarak başlayabilirsin." />
          ) : (
            <ul className="tx-list">
              {recent.map(t => {
                const incoming = t.type === 'CREDIT' || t.type === 'TRANSFER_IN'
                return (
                  <li key={t.id}>
                    <span className={`tx-ico ${incoming ? 'in' : 'out'}`}><Icon name={incoming ? 'arrow-down' : 'arrow-up'} size={16} /></span>
                    <div className="tx-main">
                      <strong>{t.description || <Badge value={t.type} />}</strong>
                      <small>{dateTime(t.createdAt)} · {accMap.get(t.accountId) ? `•••• ${accMap.get(t.accountId)!.iban.slice(-4)}` : `#${t.accountId}`}</small>
                    </div>
                    <span className={`amount ${incoming ? 'pos' : 'neg'}`}>{incoming ? '+' : '−'}{money(t.amount, t.currency)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-head"><h3>Kartlarım</h3><Link to="/kartlar" className="link">Yönet</Link></div>
          {cards.length === 0 ? (
            <Empty icon="card" title="Kart bulunmuyor" action={<Link to="/kartlar" className="btn btn-soft">Kart ekle</Link>} />
          ) : (
            <div className="card-stack">
              {cards.slice(0, 3).map(c => (
                <CardVisual key={c.id} compact number={c.maskedCardNumber} holder={c.cardHolderName}
                  month={c.expiryMonth} year={c.expiryYear} type={c.cardType} inactive={!c.active} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  )
}

function Stat({ icon, tone, label, value, to }: { icon: Parameters<typeof Icon>[0]['name']; tone: string; label: string; value: string; to: string }) {
  return (
    <Link to={to} className="stat">
      <span className={`stat-ico tone-${tone}`}><Icon name={icon} /></span>
      <div><small>{label}</small><strong>{value}</strong></div>
    </Link>
  )
}
