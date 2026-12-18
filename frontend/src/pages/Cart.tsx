import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { useCustomerId } from '../lib/auth'
import type { CardResponse, CartResponse, CheckoutResponse } from '../lib/types'
import { dateTime, formatCardInput, money, percent, settlementOptions } from '../lib/format'
import { Badge, Empty, Field, Icon, PageHead, Spinner, useToast } from '../components/ui'


export default function Cart() {
  const customerId = useCustomerId()
  const toast = useToast()
  const [cart, setCart] = useState<CartResponse | null | 'empty'>(null)
  const [cards, setCards] = useState<CardResponse[]>([])
  const [cardNumber, setCardNumber] = useState('')
  const [days, setDays] = useState(0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [result, setResult] = useState<CheckoutResponse | null>(null)

  const load = useCallback(async () => {
    try { setCart(await api.getCart(customerId)) } catch (e) {
      if ((e as ApiError).status === 404) setCart('empty')
      else { toast('error', (e as Error).message); setCart('empty') }
    }
  }, [customerId, toast])

  useEffect(() => {
    load()
    api.getCards(customerId).then(setCards).catch(() => {})
  }, [load, customerId])

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try {
      const r = await api.checkout({ customerId, cardNumber, settlementDays: days })
      setResult(r); toast('success', 'Ödeme başarılı!'); setCardNumber('')
      load()
    } catch (e) { setErr((e as ApiError).message) } finally { setBusy(false) }
  }

  const items = cart && cart !== 'empty' ? cart.items : []
  const currency = cart && cart !== 'empty' ? cart.currency ?? 'TRY' : 'TRY'

  if (result) {
    return (
      <>
        <PageHead title="Sepet & Ödeme" />
        <section className="panel success-panel">
          <div className="success-ring"><Icon name="check" size={38} /></div>
          <h2>Siparişin alındı</h2>
          <p className="muted">Ödemen sanal POS üzerinden onaylandı.</p>
          <dl className="receipt">
            <div><dt>Sipariş no</dt><dd>#{result.orderId}</dd></div>
            <div><dt>Durum</dt><dd><Badge value={result.status} /></dd></div>
            <div><dt>Tutar</dt><dd className="price">{money(result.totalAmount, result.currency)}</dd></div>
            <div><dt>Banka referansı</dt><dd className="mono small">{result.bankTransactionRef ?? '—'}</dd></div>
            <div><dt>Tarih</dt><dd>{dateTime(result.createdAt)}</dd></div>
          </dl>
          <div className="btn-row center-row">
            <Link to="/magaza" className="btn btn-primary">Alışverişe devam et</Link>
            <button className="btn btn-ghost" onClick={() => setResult(null)}>Sepete dön</button>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHead title="Sepet & Ödeme" sub="Siparişini gözden geçir ve güvenle öde." />
      {cart === null ? <div className="center"><Spinner /></div> : items.length === 0 ? (
        <section className="panel"><Empty icon="cart" title="Sepetin boş" text="Mağazadan ürün ekleyerek başlayabilirsin."
          action={<Link to="/magaza" className="btn btn-soft">Mağazaya git</Link>} /></section>
      ) : (
        <div className="checkout">
          <section className="panel">
            <div className="panel-head"><h3>Sepetteki ürünler</h3><span className="pill">{items.length}</span></div>
            <ul className="cart-list">
              {items.map(i => (
                <li key={i.id}>
                  <span className="cart-thumb">{i.productName.slice(0, 1).toLocaleUpperCase('tr')}</span>
                  <div className="grow">
                    <strong>{i.productName}</strong>
                    <small className="muted">{i.quantity} × {money(i.unitPrice, currency)}</small>
                  </div>
                  <strong>{money(i.subtotal, currency)}</strong>
                </li>
              ))}
            </ul>
            <div className="cart-total">
              <span>Toplam</span>
              <strong className="price">{money(cart !== 'empty' ? cart!.totalAmount : 0, currency)}</strong>
            </div>
          </section>

          <section className="panel pay-panel">
            <div className="panel-head"><h3>Ödeme</h3><Icon name="pos" /></div>
            <form className="form" onSubmit={submit}>
              <Field label="Kart numarası" hint={cards.length ? `Kayıtlı kartların: ${cards.filter(c => c.active).map(c => c.maskedCardNumber.slice(-4)).join(', ') || '—'} (tam numarayı yazmalısın)` : undefined}>
                <input className="mono" required inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000"
                  value={cardNumber} onChange={e => setCardNumber(formatCardInput(e.target.value))} />
              </Field>
              <Field label="Satıcıya aktarım vadesi">
                <div className="opt-grid">
                  {settlementOptions.map(o => (
                    <button type="button" key={o.days} className={`opt ${days === o.days ? 'on' : ''}`} onClick={() => setDays(o.days)}>
                      <strong>{o.label}</strong><small>Komisyon {percent(o.rate)}</small>
                    </button>
                  ))}
                </div>
              </Field>
              {err && <div className="alert alert-error">{err}</div>}
              <button className="btn btn-primary btn-block btn-lg" disabled={busy || cardNumber.replace(/\D/g, '').length < 15}>
                {busy ? <Spinner /> : <>Öde · {money(cart !== 'empty' ? cart!.totalAmount : 0, currency)}</>}
              </button>
              <p className="muted small center-text">İşlemin tek seferlik bir Idempotency-Key ile korunur.</p>
            </form>
          </section>
        </div>
      )}
    </>
  )
}
