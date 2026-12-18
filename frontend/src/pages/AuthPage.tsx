import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { ApiError } from '../lib/api'
import { Field, Spinner } from '../components/ui'
import { Logo } from '../components/Layout'
import { CardVisual } from '../components/CardVisual'

export default function AuthPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})
  const [f, setF] = useState({ email: '', password: '', tckn: '', firstName: '', lastName: '' })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError(null); setFields({})
    try {
      if (mode === 'login') await login(f.email.trim(), f.password)
      else await register({ ...f, email: f.email.trim() })
    } catch (err) {
      const ae = err as ApiError
      setError(ae.message)
      if (ae.fieldErrors) setFields(ae.fieldErrors)
    } finally { setBusy(false) }
  }

  return (
    <div className="auth">
      <section className="auth-art">
        <Logo />
        <div className="auth-hero">
          <h1>Ödemeleriniz,<br /><span className="grad-text">olgun bir kayısı kadar</span><br />tatlı ve sakin.</h1>
          <p>Banka hesapları, kartlar, mağaza, sepet ve sanal POS — tek bir panelde.</p>
        </div>
        <div className="auth-cards">
          <div className="float-a"><CardVisual number="4532 •••• •••• 7781" holder="DEFNE YILMAZ" month={8} year={2029} type="VISA" /></div>
          <div className="float-b"><CardVisual number="5412 •••• •••• 0093" holder="ARDA KAYA" month={3} year={2028} type="MASTERCARD" /></div>
        </div>
      </section>

      <section className="auth-panel">
        <form className="auth-form" onSubmit={submit}>
          <div className="seg">
            <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setError(null) }}>Giriş yap</button>
            <button type="button" className={mode === 'register' ? 'on' : ''} onClick={() => { setMode('register'); setError(null) }}>Hesap oluştur</button>
          </div>
          <h2>{mode === 'login' ? 'Tekrar hoş geldin' : 'Aramıza katıl'}</h2>
          <p className="muted">{mode === 'login' ? 'E-posta ve şifrenle devam et.' : 'Birkaç bilgiyle hemen başlayabilirsin.'}</p>

          {mode === 'register' && (
            <>
              <div className="row-2">
                <Field label="Ad" error={fields.firstName}><input required value={f.firstName} onChange={set('firstName')} /></Field>
                <Field label="Soyad" error={fields.lastName}><input required value={f.lastName} onChange={set('lastName')} /></Field>
              </div>
              <Field label="TC Kimlik No" error={fields.tckn}>
                <input required inputMode="numeric" maxLength={11} pattern="[0-9]{11}" title="11 haneli rakam"
                  value={f.tckn} onChange={e => setF({ ...f, tckn: e.target.value.replace(/\D/g, '') })} />
              </Field>
            </>
          )}
          <Field label="E-posta" error={fields.email}>
            <input type="email" required autoComplete="email" value={f.email} onChange={set('email')} />
          </Field>
          <Field label="Şifre" error={fields.password} hint={mode === 'register' ? 'En az 6 karakter' : undefined}>
            <input type="password" required minLength={mode === 'register' ? 6 : undefined}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} />
          </Field>

          {error && <div className="alert alert-error">{error}</div>}

          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? <Spinner /> : mode === 'login' ? 'Giriş yap' : 'Hesabı oluştur'}
          </button>
        </form>
      </section>
    </div>
  )
}
