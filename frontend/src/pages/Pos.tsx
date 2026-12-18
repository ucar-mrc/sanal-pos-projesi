import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../lib/api'
import { useCustomerId } from '../lib/auth'
import type { Currency, PaymentResponse, SettlementResponse } from '../lib/types'
import { currencies, dateTime, formatCardInput, loadLocal, money, percent, saveLocal, settlementOptions } from '../lib/format'
import { Badge, Empty, Field, Icon, PageHead, Spinner, useToast } from '../components/ui'

const PAY_KEY = 'kayisipos.payments'
const SET_KEY = 'kayisipos.settlements'

type Tab = 'pay' | 'refund' | 'settle'

export default function Pos() {
  const customerId = useCustomerId()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('pay')
  const [payments, setPayments] = useState<PaymentResponse[]>(() => loadLocal(PAY_KEY, []))
  const [settlements, setSettlements] = useState<SettlementResponse[]>(() => loadLocal(SET_KEY, []))

  const upsertPayment = (p: PaymentResponse) => {
    const next = [p, ...payments.filter(x => x.id !== p.id)].slice(0, 50)
    setPayments(next); saveLocal(PAY_KEY, next)
  }
  const addSettlement = (s: SettlementResponse) => {
    const next = [s, ...settlements].slice(0, 50)
    setSettlements(next); saveLocal(SET_KEY, next)
  }

  return (
    <>
      <PageHead title="Sanal POS" sub="Doğrudan tahsilat, iade ve satıcı hakediş (takas) işlemleri." />

      <div className="seg seg-wide">
        <button className={tab === 'pay' ? 'on' : ''} onClick={() => setTab('pay')}><Icon name="pos" size={16} /> Tahsilat</button>
        <button className={tab === 'refund' ? 'on' : ''} onClick={() => setTab('refund')}><Icon name="undo" size={16} /> İade</button>
        <button className={tab === 'settle' ? 'on' : ''} onClick={() => setTab('settle')}><Icon name="bank" size={16} /> Hakediş</button>
      </div>

      <div className="grid-2 align-start">
        <section className="panel">
          {tab === 'pay' && <PayForm customerId={customerId} onDone={p => { upsertPayment(p); toast(p.status === 'AUTH_OK' ? 'success' : 'error', `Ödeme #${p.id}: ${p.status}`) }} />}
          {tab === 'refund' && <RefundForm onDone={p => { upsertPayment(p); toast('success', `Ödeme #${p.id} iade edildi`) }} />}
          {tab === 'settle' && <SettleForm sellerId={customerId} onDone={s => { addSettlement(s); toast(s.status === 'FAILED' ? 'error' : 'success', `Hakediş talebi: ${s.status}`) }} />}
        </section>

        <section className="panel">
          {tab !== 'settle' ? (
            <>
              <div className="panel-head"><h3>Bu cihazdaki POS işlemleri</h3></div>
              {payments.length === 0 ? <Empty icon="pos" title="Henüz POS işlemi yok" text="Yaptığın tahsilat ve iadeler burada listelenir." /> : (
                <ul className="pay-list">
                  {payments.map(p => (
                    <li key={p.id}>
                      <div className="pay-top">
                        <strong>Ödeme #{p.id}</strong>
                        <Badge value={p.status} />
                      </div>
                      <div className="pay-grid">
                        <span><small>Tutar</small>{money(p.amount, p.currency)}</span>
                        <span><small>Komisyon</small>{money(p.commissionAmount, p.currency)} <em>({percent(p.commissionRate)})</em></span>
                        <span><small>Net</small><b className="pos">{money(p.netAmount, p.currency)}</b></span>
                        <span><small>Kart</small>•••• {p.cardLast4}</span>
                        <span><small>Sipariş / Satıcı</small>#{p.orderId} / #{p.sellerId}</span>
                        <span><small>Vade</small>{p.settlementDays} gün</span>
                      </div>
                      <small className="muted">{dateTime(p.updatedAt ?? p.createdAt)}</small>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <div className="panel-head"><h3>Hakediş talepleri</h3></div>
              {settlements.length === 0 ? <Empty icon="bank" title="Henüz talep yok" text="Satıcı bakiyeni banka hesabına aktarmak için talep oluştur." /> : (
                <ul className="pay-list">
                  {settlements.map(s => (
                    <li key={s.id + s.requestedAt}>
                      <div className="pay-top"><strong>Talep #{s.id}</strong><Badge value={s.status} /></div>
                      <div className="pay-grid">
                        <span><small>Tutar</small>{money(s.amount, s.currency ?? 'TRY')}</span>
                        <span><small>Talep</small>{dateTime(s.requestedAt)}</span>
                        <span><small>Tamamlanma</small>{dateTime(s.completedAt)}</span>
                      </div>
                      {s.failureReason && <div className="alert alert-error small">{s.failureReason}</div>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
      </div>
    </>
  )
}

function PayForm({ customerId, onDone }: { customerId: number; onDone: (p: PaymentResponse) => void }) {
  const [f, setF] = useState({ orderId: String(Date.now() % 1_000_000), sellerId: '', cardNumber: '', amount: '', currency: 'TRY' as Currency, days: '0', description: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try {
      const p = await api.pay({
        orderId: Number(f.orderId), customerId, sellerId: Number(f.sellerId), cardNumber: f.cardNumber,
        amount: Number(f.amount.replace(',', '.')), currency: f.currency, settlementDays: Number(f.days),
        description: f.description.trim() || undefined,
      })
      onDone(p); setF(x => ({ ...x, orderId: String(Date.now() % 1_000_000), amount: '', description: '' }))
    } catch (e) { setErr((e as ApiError).message) } finally { setBusy(false) }
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="panel-head"><h3>Doğrudan tahsilat</h3></div>
      <div className="row-2">
        <Field label="Sipariş ID"><input required inputMode="numeric" value={f.orderId} onChange={e => setF({ ...f, orderId: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Satıcı ID" hint="Ödemeyi alacak müşteri no"><input required inputMode="numeric" value={f.sellerId} onChange={e => setF({ ...f, sellerId: e.target.value.replace(/\D/g, '') })} /></Field>
      </div>
      <Field label="Kart numarası">
        <input className="mono" required inputMode="numeric" placeholder="0000 0000 0000 0000" value={f.cardNumber} onChange={e => setF({ ...f, cardNumber: formatCardInput(e.target.value) })} />
      </Field>
      <div className="row-2">
        <Field label="Tutar"><input className="input-amount" required inputMode="decimal" placeholder="0,00" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value.replace(/[^0-9.,]/g, '') })} /></Field>
        <Field label="Para birimi">
          <select value={f.currency} onChange={e => setF({ ...f, currency: e.target.value as Currency })}>
            {currencies.map(c => <option key={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Satıcıya aktarım vadesi">
        <select value={f.days} onChange={e => setF({ ...f, days: e.target.value })}>
          {settlementOptions.map(o => <option key={o.days} value={o.days}>{o.label} · komisyon {percent(o.rate)}</option>)}
        </select>
      </Field>
      <Field label="Açıklama (opsiyonel)"><input maxLength={500} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></Field>
      {err && <div className="alert alert-error">{err}</div>}
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? <Spinner /> : 'Tahsil et'}</button>
    </form>
  )
}

function RefundForm({ onDone }: { onDone: (p: PaymentResponse) => void }) {
  const [id, setId] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!confirm(`Ödeme #${id} iade edilsin mi? Bu işlem geri alınamaz.`)) return
    setBusy(true); setErr(null)
    try { onDone(await api.refundPayment(Number(id))); setId('') } catch (e) { setErr((e as ApiError).message) } finally { setBusy(false) }
  }
  return (
    <form className="form" onSubmit={submit}>
      <div className="panel-head"><h3>Ödeme iadesi</h3></div>
      <p className="muted">Onaylanmış bir ödemeyi iade etmek için ödeme ID'sini gir. Tutar müşterinin kartına geri yatırılır.</p>
      <Field label="Ödeme ID"><input required inputMode="numeric" value={id} onChange={e => setId(e.target.value.replace(/\D/g, ''))} /></Field>
      {err && <div className="alert alert-error">{err}</div>}
      <button className="btn btn-danger btn-block" disabled={busy || !id}>{busy ? <Spinner /> : 'İade et'}</button>
    </form>
  )
}

function SettleForm({ sellerId, onDone }: { sellerId: number; onDone: (s: SettlementResponse) => void }) {
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try { onDone(await api.requestSettlement({ sellerId, amount: Number(amount.replace(',', '.')) })); setAmount('') }
    catch (e) { setErr((e as ApiError).message) } finally { setBusy(false) }
  }
  return (
    <form className="form" onSubmit={submit}>
      <div className="panel-head"><h3>Hakediş çek</h3></div>
      <p className="muted">Vadesi dolmuş satıcı bakiyeni (Satıcı #{sellerId}) banka hesabına aktar.</p>
      <Field label="Tutar"><input className="input-amount" required inputMode="decimal" placeholder="0,00" value={amount} onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))} /></Field>
      {err && <div className="alert alert-error">{err}</div>}
      <button className="btn btn-primary btn-block" disabled={busy || !(Number(amount.replace(',', '.')) > 0)}>{busy ? <Spinner /> : 'Talep oluştur'}</button>
    </form>
  )
}
