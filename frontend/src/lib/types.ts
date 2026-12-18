// Backend DTO'larının birebir TypeScript karşılıkları

export type Currency = 'TRY' | 'USD' | 'EUR'
export type AccountType = 'CHECKING' | 'SAVINGS'
export type TransactionType = 'DEBIT' | 'CREDIT' | 'TRANSFER_IN' | 'TRANSFER_OUT'
export type CardType = 'VISA' | 'MASTERCARD' | 'AMEX' | 'TROY'
export type PaymentStatus = 'PENDING' | 'AUTH_OK' | 'FAILED' | 'REFUNDED'
export type SettlementStatus = 'PENDING' | 'COMPLETED' | 'FAILED'
export type OrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED'

export interface AuthResponse {
  token: string
  email: string
  customerId: number
}

export interface CustomerResponse {
  id: number
  tckn: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  createdAt: string
  updatedAt: string
}

export interface AccountResponse {
  id: number
  customerId: number
  iban: string
  balance: number
  currency: Currency
  accountType: AccountType
  createdAt: string
  updatedAt: string
}

export interface CardResponse {
  id: number
  customerId: number
  maskedCardNumber: string
  cardHolderName: string
  expiryMonth: number
  expiryYear: number
  cardType: CardType
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface TransactionResponse {
  id: number
  accountId: number
  type: TransactionType
  amount: number
  currency: Currency
  balanceAfter: number
  referenceId: string
  description: string | null
  createdAt: string
}

export interface ProductResponse {
  id: number
  sellerId: number
  name: string
  description: string | null
  price: number
  currency: Currency
  stock: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface CartItemResponse {
  id: number
  productId: number
  productName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface CartResponse {
  id: number
  customerId: number
  items: CartItemResponse[]
  totalAmount: number
  currency: Currency
}

export interface CheckoutResponse {
  orderId: number
  status: OrderStatus
  totalAmount: number
  currency: Currency
  bankTransactionRef: string | null
  createdAt: string
}

export interface PaymentResponse {
  id: number
  orderId: number
  customerId: number
  sellerId: number
  amount: number
  currency: Currency
  status: PaymentStatus
  settlementDays: number
  commissionRate: number
  commissionAmount: number
  netAmount: number
  cardLast4: string
  bankTransactionRef: string | null
  description: string | null
  createdAt: string
  updatedAt: string
}

export interface SettlementResponse {
  id: number
  sellerId: number
  amount: number
  currency: Currency
  status: SettlementStatus
  bankTransactionRef: string | null
  requestedAt: string
  completedAt: string | null
  failureReason: string | null
}
