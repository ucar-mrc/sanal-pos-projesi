import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../lib/api'
import { useCustomerId } from '../lib/auth'
import type { AccountResponse, AccountType, Currency, TransactionResponse } from '../lib/types'
import { currencies, dateTime, formatIban, money, randomIban } from '../lib/format'
import { Badge, Empty, Field, Icon, Modal, PageHead, Spinner, useToast } from '../components/ui'

type Action = 'credit' | 'debit' | 'transfer' | null

export default function Accounts() {
  const customerId = useCustomerId()
  const toast = useToast()
  const [accounts, setAccounts] = useState<AccountResponse[] | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [txs, setTxs] = useState<TransactionResponse[] | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [action, setAction] = useState<Action>(null)

  const load = useCallback(async () => {
    try {
      const acc = await api.getAccounts(customerId)
      setAccounts(acc)
      setSelected(s => s ?? acc[0]?.id ?? null)
    } catch (e) { toast('error', (e as Error).message); setAccounts([]) }
  }, [customerId, toast])

  const loadTxs = useCallback(async (id: number) => {
    setTxs(null)
    try {
      const t = await api.getTransactions(id)
      t.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      setTxs(t)
    } catch (e) { toast('error', (e as Error).message); setTxs([]) }
  }, [toast])

  useEffect(() => { load() }, [load])
  useEffect(() => { if (selected) loadTxs(selected) }, [selected, loadTxs])

  const current = accounts?.find(a => a.id === selected) ?? null
  const afterOp = async () => { setAction(null); await load(); if (selected) loadTxs(selected) }

  return (
    <>
      <PageHead title="Hesaplar" sub="Hesaplarını yönet, para yatır, çek ya da transfer et."
        actions={<button className="btn btn-primary" onClick={() => setNewOpen(true)}><Icon name="plus" /> Yeni hesap</button>} />

      {accounts === null ? <div className="center"><Spinner /></div> : accounts.length === 0 ? (
        <section className="panel"><Empty icon="wallet" title="Henüz hesabın yok" text="İlk hesabını açarak başla."
          action={<button className="btn btn-soft" onClick={() => setNewOpen(true)}>Hesap aç</button>} /></section>
      ) : (
        <>
          <div className="acc-grid">
            {accounts.map((a, i) => (
              <button key={a.id} className={`acc-tile tone-${['apricot', 'mint', 'lilac', 'gold'][i % 4]} ${a.id === selected ? 'selected' : ''}`}
                onClick={() => setSelected(a.id)}>
                <div className="acc-top"><Badge value={a.accountType} /><span className="acc-cur">{a.currency}</span></div>
                <strong className="acc-bal">{money(a.balance, a.currency)}</strong>
                <span className="mono acc-iban">{formatIban(a.iban)}</span>
                <small className="muted">Hesap #{a.id}</small>
              </button>
            ))}
          </div>

          {current && (
            <section className="panel">
              <div className="panel-head wrap">
                <div>
                  <h3>Hesap hareketleri</h3>
                  <small className="muted mono">{formatIban(current.iban)}</small>
                </div>
                <div className="btn-row">
                  <button className="btn btn-soft tone-mint" onClick={() => setAction('credit')}><Icon name="arrow-down" /> Para yatır</button>
                  <button className="btn btn-soft tone-rose" onClick={() => setAction('debit')}><Icon name="arrow-up" /> Para çek</button>
                  <button className="btn btn-soft" onClick={() => setAction('transfer')}><Icon name="swap" /> Transfer</button>
                </div>
              </div>
              {txs === null ? <div className="center"><Spinner /></div> : txs.length === 0 ? (
                <Empty icon="inbox" title="Bu hesapta hareket yok" />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Tarih</th><th>Tür</th><th>Açıklama</th><th>Referans</th><th className="r">Tutar</th><th className="r">Bakiye</th></tr></thead>
                    <tbody>
                      {txs.map(t => {
                        const incoming = t.type === 'CREDIT' || t.type === 'TRANSFER_IN'
                        return (
                          <tr key={t.id}>
                            <td>{dateTime(t.createdAt)}</td>
                            <td><Badge value={t.type} /></td>
                            <td>{t.description || <span className="muted">—</span>}</td>
                            <td className="mono small">{t.referenceId}</td>
                            <td className={`r amount ${incoming ? 'pos' : 'neg'}`}>{incoming ? '+' : '−'}{money(t.amount, t.currency)}</td>
                            <td className="r">{money(t.balanceAfter, t.currency)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}

      <NewAccountModal open={newOpen} onClose={() => setNewOpen(false)} customerId={customerId}
        onDone={a => { setNewOpen(false); setSelected(a.id); load() }} />
      {current && accounts && (
        <OperationModal action={action} account={current} accounts={accounts} onClose={() => setAction(null)} onDone={afterOp} />
      )}
    </>
  )
}

function NewAccountModal({ open, onClose, customerId, onDone }: {
  open: boolean; onClose: () => void; customerId: number; onDone: (a: AccountResponse) => void
}) {
  const toast = useToast()
  const [iban, setIban] = useState(randomIban)
  const [currency, setCurrency] = useState<Currency>('TRY')
  const [type, setType] = useState<AccountType>('CHECKING')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null)
    try {
      const a = await api.createAccount({ customerId, iban, currency, accountType: type })
      toast('success', 'Hesap açıldı'); setIban(randomIban()); onDone(a)
    } catch (e) { setErr((e as ApiError).message) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} title="Yeni hesap aç" onClose={onClose}>
      <form onSubmit={submit} className="form">
        <Field label="IBAN" hint="Otomatik üretildi, istersen değiştirebilirsin">
          <div className="input-group">
            <input className="mono" required pattern="TR[0-9]{24}" value={iban} onChange={e => setIban(e.target.value.toUpperCase().replace(/\s/g, ''))} />
            <button type="button" className="icon-btn" onClick={() => setIban(randomIban())} aria-label="Yeni IBAN üret"><Icon name="refresh" /></button>
          </div>
        </Field>
        <Field label="Para birimi">
          <div className="chips">
            {currencies.map(c => <button type="button" key={c} className={`chip ${c === currency ? 'on' : ''}`} onClick={() => setCurrency(c)}>{c}</button>)}
          </div>
        </Field>
        <Field label="Hesap tipi">
          <div className="chips">
            <button type="button" className={`chip ${type === 'CHECKING' ? 'on' : ''}`} onClick={() => setType('CHECKING')}>Vadesiz</button>
            <button type="button" className={`chip ${type === 'SAVINGS' ? 'on' : ''}`} onClick={() => setType('SAVINGS')}>Birikim</button>
          </div>
        </Field>
        {err && <div className="alert alert-error">{err}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? <Spinner /> : 'Hesabı aç'}</button>
      </form>
    </Modal>
  )
}

function OperationModal({ action, account, accounts, onClose, onDone }: {
  action: Action; account: AccountResponse; accounts: AccountResponse[]; onClose: () => void; onDone: () => void
}) {
  const toast = useToast()
  const others = accounts.filter(a => a.id !== account.id)
  const [amount, setAmount] = useState('')
  const [desc, setDesc] = useState('')
  const [target, setTarget] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => { setAmount(''); setDesc(''); setErr(null); setTarget(others[0] ? String(others[0].id) : '') }, [action]) // eslint-disable-line

  const titles = { credit: 'Para yatır', debit: 'Para çek', transfer: 'Para transferi' }
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null)
    const amt = Number(amount.replace(',', '.'))
    try {
      const description = desc.trim() || undefined
      if (action === 'credit') await api.credit({ accountId: account.id, amount: amt, description })
      else if (action === 'debit') await api.debit({ accountId: account.id, amount: amt, description })
      else await api.transfer({ fromAccountId: account.id, toAccountId: Number(target), amount: amt, description })
      toast('success', `${titles[action!]} başarılı`)
      onDone()
    } catch (e) { setErr((e as ApiError).message) } finally { setBusy(false) }
  }

  return (
    <Modal open={action !== null} title={action ? titles[action] : ''} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <div className="mini-acc">
          <span className="muted">{action === 'transfer' ? 'Gönderen' : 'Hesap'}</span>
          <strong className="mono">{formatIban(account.iban)}</strong>
          <span>{money(account.balance, account.currency)}</span>
        </div>
        {action === 'transfer' && (
          <Field label="Alıcı hesap" hint="Kendi hesabını seç ya da başka bir hesap ID'si gir">
            <input list="own-accounts" required inputMode="numeric" value={target} onChange={e => setTarget(e.target.value.replace(/\D/g, ''))} placeholder="Hesap ID" />
            <datalist id="own-accounts">
              {others.map(o => <option key={o.id} value={o.id}>{`${o.currency} · ${formatIban(o.iban)}`}</option>)}
            </datalist>
          </Field>
        )}
        <Field label={`Tutar (${account.currency})`}>
          <input className="input-amount" required inputMode="decimal" placeholder="0,00" value={amount}
            onChange={e => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))} autoFocus />
        </Field>
        <Field label="Açıklama (opsiyonel)"><input maxLength={500} value={desc} onChange={e => setDesc(e.target.value)} /></Field>
        {err && <div className="alert alert-error">{err}</div>}
        <button className="btn btn-primary btn-block" disabled={busy || !(Number(amount.replace(',', '.')) > 0)}>
          {busy ? <Spinner /> : 'Onayla'}
        </button>
      </form>
    </Modal>
  )
}
