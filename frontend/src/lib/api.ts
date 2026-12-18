import type {
  AccountResponse, AccountType, AuthResponse, CardResponse, CartResponse, CheckoutResponse,
  Currency, CustomerResponse, PaymentResponse, ProductResponse, SettlementResponse, TransactionResponse,
} from './types'

const TOKEN_KEY = 'kayisipos.token'

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}
export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* yoksay */ }
}

export class ApiError extends Error {
  status: number
  fieldErrors?: Record<string, string>
  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** Backend hata gövdesinden okunabilir mesaj çıkarır.
 *  pos-service, bank-service hatalarını JSON string olarak "message" içine gömüyor; onu da açıyoruz. */
function extractMessage(body: unknown, status: number): { message: string; fields?: Record<string, string> } {
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>
    if (b.errors && typeof b.errors === 'object') {
      const fields = b.errors as Record<string, string>
      return { message: Object.values(fields).join(' • ') || 'Doğrulama hatası', fields }
    }
    if (typeof b.message === 'string') {
      const m = b.message.trim()
      if (m.startsWith('{')) {
        try { return extractMessage(JSON.parse(m), status) } catch { /* düz metin */ }
      }
      return { message: m }
    }
    if (typeof b.error === 'string') return { message: `${b.error}` }
  }
  if (status === 401 || status === 403) return { message: 'Oturum geçersiz veya yetkiniz yok.' }
  if (status === 503) return { message: 'Servis şu an kullanılamıyor.' }
  return { message: `İstek başarısız (HTTP ${status})` }
}

interface RequestOptions {
  method?: string
  body?: unknown
  idempotent?: boolean
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (opts.idempotent) headers['Idempotency-Key'] = crypto.randomUUID()

  let res: Response
  try {
    res = await fetch(path, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Sunucuya ulaşılamadı. API Gateway (8083) çalışıyor mu?')
  }

  const text = await res.text()
  let data: unknown = null
  if (text) {
    try { data = JSON.parse(text) } catch { data = text }
  }

  if (!res.ok) {
    const { message, fields } = extractMessage(data, res.status)
    if (res.status === 401) window.dispatchEvent(new Event('kayisipos:unauthorized'))
    throw new ApiError(res.status, message, fields)
  }
  return data as T
}

const v1 = '/api/v1'

export const api = {
  // ---- Auth
  login: (email: string, password: string) =>
    request<AuthResponse>(`${v1}/auth/login`, { method: 'POST', body: { email, password } }),
  register: (b: { tckn: string; firstName: string; lastName: string; email: string; password: string }) =>
    request<AuthResponse>(`${v1}/auth/register`, { method: 'POST', body: b }),

  // ---- Müşteri
  getCustomer: (id: number) => request<CustomerResponse>(`${v1}/customers/${id}`),
  updateCustomer: (id: number, b: { tckn: string; firstName: string; lastName: string; email: string; phone: string | null }) =>
    request<CustomerResponse>(`${v1}/customers/${id}`, { method: 'PUT', body: b }),

  // ---- Hesaplar
  getAccounts: (customerId: number) => request<AccountResponse[]>(`${v1}/accounts/customer/${customerId}`),
  createAccount: (b: { customerId: number; iban: string; currency: Currency; accountType: AccountType }) =>
    request<AccountResponse>(`${v1}/accounts`, { method: 'POST', body: b }),

  // ---- Kartlar
  getCards: (customerId: number) => request<CardResponse[]>(`${v1}/cards/customer/${customerId}`),
  createCard: (b: {
    customerId: number; cardNumber: string; cardHolderName: string; expiryMonth: number
    expiryYear: number; cvv: string; cardType: string
  }) => request<CardResponse>(`${v1}/cards`, { method: 'POST', body: b }),
  activateCard: (id: number) => request<void>(`${v1}/cards/${id}/activate`, { method: 'PATCH' }),
  deactivateCard: (id: number) => request<void>(`${v1}/cards/${id}/deactivate`, { method: 'PATCH' }),

  // ---- İşlemler
  getTransactions: (accountId: number) => request<TransactionResponse[]>(`${v1}/transactions/account/${accountId}`),
  credit: (b: { accountId: number; amount: number; description?: string }) =>
    request<TransactionResponse>(`${v1}/transactions/credit`, { method: 'POST', body: b, idempotent: true }),
  debit: (b: { accountId: number; amount: number; description?: string }) =>
    request<TransactionResponse>(`${v1}/transactions/debit`, { method: 'POST', body: b, idempotent: true }),
  transfer: (b: { fromAccountId: number; toAccountId: number; amount: number; description?: string }) =>
    request<TransactionResponse>(`${v1}/transactions/transfer`, { method: 'POST', body: b, idempotent: true }),

  // ---- Ürünler
  getProducts: () => request<ProductResponse[]>(`${v1}/products`),
  getSellerProducts: (sellerId: number) => request<ProductResponse[]>(`${v1}/products/seller/${sellerId}`),
  createProduct: (b: { sellerId: number; name: string; description?: string; price: number; currency: Currency; stock: number }) =>
    request<ProductResponse>(`${v1}/products`, { method: 'POST', body: b }),
  updateProduct: (id: number, b: { sellerId: number; name: string; description?: string; price: number; currency: Currency; stock: number }) =>
    request<ProductResponse>(`${v1}/products/${id}`, { method: 'PUT', body: b }),
  deactivateProduct: (id: number) => request<void>(`${v1}/products/${id}/deactivate`, { method: 'PATCH' }),

  // ---- Sepet & Ödeme
  getCart: (customerId: number) => request<CartResponse>(`${v1}/carts/customer/${customerId}`),
  addToCart: (b: { customerId: number; productId: number; quantity: number }) =>
    request<CartResponse>(`${v1}/carts/items`, { method: 'POST', body: b }),
  checkout: (b: { customerId: number; cardNumber: string; settlementDays: number }) =>
    request<CheckoutResponse>(`${v1}/checkout`, { method: 'POST', body: b, idempotent: true }),

  // ---- POS
  pay: (b: {
    orderId: number; customerId: number; sellerId: number; cardNumber: string; amount: number
    currency: Currency; settlementDays: number; description?: string
  }) => request<PaymentResponse>(`${v1}/payments`, { method: 'POST', body: b, idempotent: true }),
  refundPayment: (id: number) => request<PaymentResponse>(`${v1}/payments/${id}/refund`, { method: 'POST' }),
  requestSettlement: (b: { sellerId: number; amount: number }) =>
    request<SettlementResponse>(`${v1}/settlements`, { method: 'POST', body: b, idempotent: true }),
}
