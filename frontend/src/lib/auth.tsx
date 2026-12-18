import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, getToken, setToken } from './api'
import type { CustomerResponse } from './types'

const SESSION_KEY = 'kayisipos.session'

interface Session { email: string; customerId: number }

interface AuthCtx {
  session: Session | null
  customer: CustomerResponse | null
  login: (email: string, password: string) => Promise<void>
  register: (b: { tckn: string; firstName: string; lastName: string; email: string; password: string }) => Promise<void>
  logout: () => void
  refreshCustomer: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw && getToken() ? (JSON.parse(raw) as Session) : null
  } catch { return null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession)
  const [customer, setCustomer] = useState<CustomerResponse | null>(null)

  const persist = (token: string, s: Session) => {
    setToken(token)
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)) } catch { /* yoksay */ }
    setSession(s)
  }

  const logout = useCallback(() => {
    setToken(null)
    try { localStorage.removeItem(SESSION_KEY) } catch { /* yoksay */ }
    setSession(null)
    setCustomer(null)
  }, [])

  const refreshCustomer = useCallback(async () => {
    if (!session) return
    try { setCustomer(await api.getCustomer(session.customerId)) } catch { /* sayfalar kendi hatasını gösterir */ }
  }, [session])

  useEffect(() => { refreshCustomer() }, [refreshCustomer])

  useEffect(() => {
    const onUnauthorized = () => logout()
    window.addEventListener('kayisipos:unauthorized', onUnauthorized)
    return () => window.removeEventListener('kayisipos:unauthorized', onUnauthorized)
  }, [logout])

  const login = async (email: string, password: string) => {
    const r = await api.login(email, password)
    persist(r.token, { email: r.email, customerId: r.customerId })
  }

  const register = async (b: Parameters<AuthCtx['register']>[0]) => {
    const r = await api.register(b)
    persist(r.token, { email: r.email, customerId: r.customerId })
  }

  return (
    <Ctx.Provider value={{ session, customer, login, register, logout, refreshCustomer }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth, AuthProvider içinde kullanılmalı')
  return c
}

/** Oturum açılmış sayfalarda customerId'yi güvenle almak için */
export function useCustomerId(): number {
  const { session } = useAuth()
  return session!.customerId
}
