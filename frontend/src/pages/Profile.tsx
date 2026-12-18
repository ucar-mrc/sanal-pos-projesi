import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { dateTime } from '../lib/format'
import { Field, PageHead, Spinner, useToast } from '../components/ui'

export default function Profile() {
  const { customer, refreshCustomer } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ tckn: '', firstName: '', lastName: '', email: '', phone: '' })
  const [busy, setBusy] = useState(false)
  const [fields, setFields] = useState<Record<string, string>>({})
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (customer) setF({ tckn: customer.tckn, firstName: customer.firstName, lastName: customer.lastName, email: customer.email, phone: customer.phone ?? '' })
  }, [customer])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!customer) return
    setBusy(true); setErr(null); setFields({})
    try {
      await api.updateCustomer(customer.id, { ...f, phone: f.phone.trim() || null })
      await refreshCustomer(); toast('success', 'Profil güncellendi')
    } catch (e) {
      const ae = e as ApiError; setErr(ae.message); if (ae.fieldErrors) setFields(ae.fieldErrors)
    } finally { setBusy(false) }
  }

  if (!customer) return <div className="center"><Spinner /></div>

  return (
    <>
      <PageHead title="Profil" sub={`Müşteri #${customer.id} · üyelik ${dateTime(customer.createdAt)}`} />
      <section className="panel narrow">
        <form className="form" onSubmit={submit}>
          <div className="row-2">
            <Field label="Ad" error={fields.firstName}><input required value={f.firstName} onChange={e => setF({ ...f, firstName: e.target.value })} /></Field>
            <Field label="Soyad" error={fields.lastName}><input required value={f.lastName} onChange={e => setF({ ...f, lastName: e.target.value })} /></Field>
          </div>
          <Field label="TC Kimlik No" error={fields.tckn}><input required maxLength={11} value={f.tckn} onChange={e => setF({ ...f, tckn: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="E-posta" error={fields.email} hint="E-postanı değiştirirsen bir sonraki girişte yenisini kullanmalısın">
            <input type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
          </Field>
          <Field label="Telefon" error={fields.phone} hint="10-20 haneli, yalnızca rakam">
            <input inputMode="tel" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} />
          </Field>
          {err && <div className="alert alert-error">{err}</div>}
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : 'Değişiklikleri kaydet'}</button>
        </form>
      </section>
    </>
  )
}
