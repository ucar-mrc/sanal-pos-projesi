import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../lib/api'
import { useAuth, useCustomerId } from '../lib/auth'
import type { CardResponse, CardType } from '../lib/types'
import { formatCardInput } from '../lib/format'
import { Badge, Empty, Field, Icon, Modal, PageHead, Spinner, useToast } from '../components/ui'
import { CardVisual } from '../components/CardVisual'

const cardTypes: CardType[] = ['VISA', 'MASTERCARD', 'AMEX', 'TROY']

function guessType(num: string): CardType | null {
  const d = num.replace(/\D/g, '')
  if (/^4/.test(d)) return 'VISA'
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'MASTERCARD'
  if (/^3[47]/.test(d)) return 'AMEX'
  if (/^9792/.test(d)) return 'TROY'
  return null
}

export default function Cards() {
  const customerId = useCustomerId()
  const toast = useToast()
  const [cards, setCards] = useState<CardResponse[] | null>(null)
  const [open, setOpen] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = useCallback(async () => {
    try { setCards(await api.getCards(customerId)) } catch (e) { toast('error', (e as Error).message); setCards([]) }
  }, [customerId, toast])
  useEffect(() => { load() }, [load])

  const toggle = async (c: CardResponse) => {
    setBusyId(c.id)
    try {
      if (c.active) await api.deactivateCard(c.id); else await api.activateCard(c.id)
      toast('success', c.active ? 'Kart pasifleştirildi' : 'Kart aktifleştirildi')
      await load()
    } catch (e) { toast('error', (e as Error).message) } finally { setBusyId(null) }
  }

  return (
    <>
      <PageHead title="Kartlar" sub="Kartlarını görüntüle, ekle veya geçici olarak kapat."
        actions={<button className="btn btn-primary" onClick={() => setOpen(true)}><Icon name="plus" /> Kart ekle</button>} />

      {cards === null ? <div className="center"><Spinner /></div> : cards.length === 0 ? (
        <section className="panel"><Empty icon="card" title="Kayıtlı kartın yok" text="Ödeme yapabilmek için bir kart ekle."
          action={<button className="btn btn-soft" onClick={() => setOpen(true)}>Kart ekle</button>} /></section>
      ) : (
        <div className="cards-grid">
          {cards.map(c => (
            <div key={c.id} className="card-item">
              <CardVisual number={c.maskedCardNumber} holder={c.cardHolderName} month={c.expiryMonth} year={c.expiryYear}
                type={c.cardType} inactive={!c.active} />
              <div className="card-item-foot">
                <div>
                  <Badge value={c.active ? 'ACTIVE' : 'PASSIVE'} />
                  <small className="muted"> Kart #{c.id}</small>
                </div>
                <button className={`btn btn-sm ${c.active ? 'btn-ghost' : 'btn-soft tone-mint'}`} onClick={() => toggle(c)} disabled={busyId === c.id}>
                  {busyId === c.id ? <Spinner /> : <><Icon name="power" size={15} /> {c.active ? 'Pasifleştir' : 'Aktifleştir'}</>}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <NewCardModal open={open} onClose={() => setOpen(false)} customerId={customerId} onDone={() => { setOpen(false); load() }} />
    </>
  )
}

function NewCardModal({ open, onClose, customerId, onDone }: { open: boolean; onClose: () => void; customerId: number; onDone: () => void }) {
  const toast = useToast()
  const { customer } = useAuth()
  const year = new Date().getFullYear()
  const [f, setF] = useState({ number: '', holder: '', month: '', year: '', cvv: '', type: 'VISA' as CardType })
  const [touchedType, setTouchedType] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open && customer && !f.holder) setF(x => ({ ...x, holder: `${customer.firstName} ${customer.lastName}`.toUpperCase() }))
  }, [open, customer]) // eslint-disable-line

  const onNumber = (v: string) => {
    const number = formatCardInput(v)
    const g = guessType(number)
    setF(x => ({ ...x, number, type: !touchedType && g ? g : x.type }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null); setFields({})
    try {
      await api.createCard({
        customerId, cardNumber: f.number, cardHolderName: f.holder.trim(), expiryMonth: Number(f.month),
        expiryYear: Number(f.year), cvv: f.cvv, cardType: f.type,
      })
      toast('success', 'Kart eklendi')
      setF({ number: '', holder: '', month: '', year: '', cvv: '', type: 'VISA' }); setTouchedType(false)
      onDone()
    } catch (e) {
      const ae = e as ApiError
      setErr(ae.message); if (ae.fieldErrors) setFields(ae.fieldErrors)
    } finally { setBusy(false) }
  }

  return (
    <Modal open={open} title="Yeni kart ekle" onClose={onClose} wide>
      <div className="card-form-layout">
        <div className="card-preview">
          <CardVisual number={f.number} holder={f.holder.toUpperCase()} month={f.month} year={f.year} type={f.type} />
          <p className="muted small">Kart numaran bankada hash'lenerek saklanır; arayüzde yalnızca maskelenmiş hali görünür.</p>
        </div>
        <form onSubmit={submit} className="form">
          <Field label="Kart numarası" error={fields.cardNumber}>
            <input className="mono" required inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000"
              value={f.number} onChange={e => onNumber(e.target.value)} />
          </Field>
          <Field label="Kart üzerindeki isim" error={fields.cardHolderName}>
            <input required maxLength={200} autoComplete="cc-name" value={f.holder} onChange={e => setF({ ...f, holder: e.target.value })} />
          </Field>
          <div className="row-3">
            <Field label="Ay" error={fields.expiryMonth}>
              <select required value={f.month} onChange={e => setF({ ...f, month: e.target.value })}>
                <option value="">AA</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => <option key={m} value={m}>{String(m).padStart(2, '0')}</option>)}
              </select>
            </Field>
            <Field label="Yıl" error={fields.expiryYear}>
              <select required value={f.year} onChange={e => setF({ ...f, year: e.target.value })}>
                <option value="">YYYY</option>
                {Array.from({ length: 12 }, (_, i) => year + i).map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </Field>
            <Field label="CVV" error={fields.cvv}>
              <input className="mono" required inputMode="numeric" maxLength={4} pattern="[0-9]{3,4}" autoComplete="cc-csc"
                value={f.cvv} onChange={e => setF({ ...f, cvv: e.target.value.replace(/\D/g, '') })} />
            </Field>
          </div>
          <Field label="Kart tipi" error={fields.cardType}>
            <div className="chips">
              {cardTypes.map(t => (
                <button type="button" key={t} className={`chip ${f.type === t ? 'on' : ''}`}
                  onClick={() => { setTouchedType(true); setF({ ...f, type: t }) }}>{t}</button>
              ))}
            </div>
          </Field>
          {err && <div className="alert alert-error">{err}</div>}
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? <Spinner /> : 'Kartı kaydet'}</button>
        </form>
      </div>
    </Modal>
  )
}
