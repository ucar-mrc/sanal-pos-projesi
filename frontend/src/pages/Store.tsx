import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useCustomerId } from '../lib/auth'
import type { ProductResponse } from '../lib/types'
import { money } from '../lib/format'
import { Empty, Icon, PageHead, Spinner, useToast } from '../components/ui'

const hues = ['apricot', 'mint', 'lilac', 'gold', 'rose']

export default function Store() {
  const customerId = useCustomerId()
  const toast = useToast()
  const [products, setProducts] = useState<ProductResponse[] | null>(null)
  const [q, setQ] = useState('')
  const [qty, setQty] = useState<Record<number, number>>({})
  const [busy, setBusy] = useState<number | null>(null)
  const [cartCount, setCartCount] = useState(0)

  useEffect(() => {
    api.getProducts().then(setProducts).catch(e => { toast('error', (e as Error).message); setProducts([]) })
    api.getCart(customerId).then(c => setCartCount(c.items.reduce((s, i) => s + i.quantity, 0))).catch(() => {})
  }, [customerId, toast])

  const list = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('tr')
    return (products ?? []).filter(p => !s || p.name.toLocaleLowerCase('tr').includes(s) || (p.description ?? '').toLocaleLowerCase('tr').includes(s))
  }, [products, q])

  const add = async (p: ProductResponse) => {
    setBusy(p.id)
    try {
      const c = await api.addToCart({ customerId, productId: p.id, quantity: qty[p.id] ?? 1 })
      setCartCount(c.items.reduce((s, i) => s + i.quantity, 0))
      toast('success', `${p.name} sepete eklendi`)
    } catch (e) { toast('error', (e as Error).message) } finally { setBusy(null) }
  }

  return (
    <>
      <PageHead title="Mağaza" sub="Ürünleri keşfet ve sepetine ekle."
        actions={<Link to="/sepet" className="btn btn-soft"><Icon name="cart" /> Sepet <span className="pill">{cartCount}</span></Link>} />

      <div className="search">
        <Icon name="store" />
        <input placeholder="Ürün ara…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      {products === null ? <div className="center"><Spinner /></div> : list.length === 0 ? (
        <section className="panel"><Empty icon="box" title={products.length ? 'Eşleşen ürün yok' : 'Mağazada henüz ürün yok'}
          text={products.length ? undefined : 'Satıcı panelinden ilk ürünü ekleyebilirsin.'}
          action={!products.length ? <Link to="/saticim" className="btn btn-soft">Ürün ekle</Link> : undefined} /></section>
      ) : (
        <div className="product-grid">
          {list.map(p => (
            <article key={p.id} className="product">
              <div className={`product-art tone-${hues[p.id % hues.length]}`}>
                <span>{p.name.slice(0, 1).toLocaleUpperCase('tr')}</span>
                {p.sellerId === customerId && <em className="own-tag">Senin ürünün</em>}
              </div>
              <div className="product-body">
                <h4>{p.name}</h4>
                <p className="muted clamp">{p.description || 'Açıklama yok.'}</p>
                <div className="product-meta">
                  <strong className="price">{money(p.price, p.currency)}</strong>
                  <small className={p.stock > 0 ? 'muted' : 'neg'}>{p.stock > 0 ? `${p.stock} stokta` : 'Tükendi'}</small>
                </div>
                <div className="product-actions">
                  <div className="stepper">
                    <button onClick={() => setQty({ ...qty, [p.id]: Math.max(1, (qty[p.id] ?? 1) - 1) })} aria-label="Azalt">−</button>
                    <span>{qty[p.id] ?? 1}</span>
                    <button onClick={() => setQty({ ...qty, [p.id]: Math.min(p.stock, (qty[p.id] ?? 1) + 1) })} aria-label="Artır">+</button>
                  </div>
                  <button className="btn btn-primary btn-sm grow" disabled={p.stock < 1 || busy === p.id} onClick={() => add(p)}>
                    {busy === p.id ? <Spinner /> : <><Icon name="cart" size={15} /> Sepete ekle</>}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
