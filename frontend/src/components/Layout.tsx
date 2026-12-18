import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { Icon, type IconName } from './ui'

const nav: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Genel Bakış', icon: 'home' },
  { to: '/hesaplar', label: 'Hesaplar', icon: 'wallet' },
  { to: '/kartlar', label: 'Kartlar', icon: 'card' },
  { to: '/magaza', label: 'Mağaza', icon: 'store' },
  { to: '/sepet', label: 'Sepet & Ödeme', icon: 'cart' },
  { to: '/saticim', label: 'Satıcı Paneli', icon: 'box' },
  { to: '/pos', label: 'Sanal POS', icon: 'pos' },
  { to: '/profil', label: 'Profil', icon: 'user' },
]

export function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark">
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
          <defs>
            <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFB38A" />
              <stop offset="1" stopColor="#FF6F91" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="18" r="11" fill="url(#lg)" />
          <path d="M16 7c1-3 4-4.5 7-4-1 3-3.5 4.6-7 4Z" fill="#7DDBC1" />
          <path d="M16 7.5V11" stroke="#14101C" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
      <span className="logo-text">Kayısı<b>POS</b></span>
    </div>
  )
}

export function Layout() {
  const { customer, session, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const initials = customer ? `${customer.firstName[0] ?? ''}${customer.lastName[0] ?? ''}` : (session?.email[0] ?? '?')

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <Logo />
        <nav>
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="me">
            <div className="avatar">{initials.toUpperCase()}</div>
            <div className="me-text">
              <strong>{customer ? `${customer.firstName} ${customer.lastName}` : 'Müşteri'}</strong>
              <small>#{session?.customerId} · {session?.email}</small>
            </div>
          </div>
          <button className="btn btn-ghost btn-block" onClick={logout}><Icon name="logout" /> Çıkış yap</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main className="content">
        <div className="topbar">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Menü"><Icon name="menu" /></button>
          <Logo />
        </div>
        <div className="page" key={loc.pathname}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
