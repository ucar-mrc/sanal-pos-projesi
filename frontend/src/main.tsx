import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './styles.css'
import { AuthProvider, useAuth } from './lib/auth'
import { ToastProvider } from './components/ui'
import { Layout } from './components/Layout'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import Accounts from './pages/Accounts'
import Cards from './pages/Cards'
import Store from './pages/Store'
import Cart from './pages/Cart'
import Seller from './pages/Seller'
import Pos from './pages/Pos'
import Profile from './pages/Profile'

function App() {
  const { session } = useAuth()
  if (!session) return <AuthPage />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="hesaplar" element={<Accounts />} />
        <Route path="kartlar" element={<Cards />} />
        <Route path="magaza" element={<Store />} />
        <Route path="sepet" element={<Cart />} />
        <Route path="saticim" element={<Seller />} />
        <Route path="pos" element={<Pos />} />
        <Route path="profil" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
