# KayısıPOS — Frontend

Sanal POS mikroservis backend'i için React + Vite + TypeScript arayüzü.

## Çalıştırma

1. Backend servislerini başlat (postgres, eureka-server, bank/ecommerce/pos-service, api-gateway:8083).
2. Bu klasörde:

```bash
npm install
npm run dev
```

3. Tarayıcıda http://localhost:5173 adresini aç.

Tüm `/api/*` istekleri Vite proxy'si ile `http://localhost:8083` (API Gateway) adresine gider.
Bu yüzden backend'de CORS ayarı gerekmez.

## Sayfalar

| Sayfa | Kullanılan endpoint'ler |
|---|---|
| Giriş / Kayıt | `POST /auth/login`, `POST /auth/register` |
| Genel Bakış | hesaplar, kartlar, işlemler, sepet |
| Hesaplar | `GET/POST /accounts`, `/transactions/credit`, `/debit`, `/transfer`, `/transactions/account/{id}` |
| Kartlar | `GET/POST /cards`, `PATCH /cards/{id}/activate`, `/deactivate` |
| Mağaza | `GET /products`, `POST /carts/items` |
| Sepet & Ödeme | `GET /carts/customer/{id}`, `POST /checkout` |
| Satıcı Paneli | `GET /products/seller/{id}`, `POST/PUT /products`, `PATCH /products/{id}/deactivate` |
| Sanal POS | `POST /payments`, `POST /payments/{id}/refund`, `POST /settlements` |
| Profil | `GET/PUT /customers/{id}` |

Para hareketi yapan isteklere otomatik `Idempotency-Key` başlığı eklenir.
Backend'de ödeme/hakediş listeleme endpoint'i olmadığından POS geçmişi tarayıcıda (localStorage) tutulur.
