import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../lib/api'
import { useCustomerId } from '../lib/auth'
import type { Currency, ProductResponse } from '../lib/types'
import { currencies, money } from '../lib/format'
import { Badge, Empty, Field, Icon, Modal, PageHead, Spinner, useToast } from '../components/ui'

interface Draft { name: string; description: string; price: string; currency: Currency; stock: string }
const blank: Draft = { name: '', description: '', price: '', currency: 'TRY', stock: '10' }

export default function Seller() {
  const sellerId = useCustomerId()
  const toast = useToast()
  const [products, setProducts] = useState<ProductResponse[] | null>(null)
  const [editing, setEditing] = useState<ProductResponse | 'new' | null>(null)

  const load = useCallback(async () => {
    try { setProducts(await api.getSellerProducts(sellerId)) } catch (e) { toast('error', (e as Error).message); setProducts([]) }
  }, [sellerId, toast])
  useEffect(() => { load() }, [load])

  const deactivate = async (p: ProductResponse) => {
    if (!confirm(`"${p.name}" satıştan kaldırılsın mı?`)) return
    try { await api.deactivateProduct(p.id); toast('success', 'Ürün satıştan kaldırıldı'); load() } catch (e) { toast('error', (e as Error).message) }
  }

  return (
    <>
      <PageHead title="Satıcı Paneli" sub={`Satıcı #${sellerId} olarak ürünlerini yönet.`}
        actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Icon name="plus" /> Ürün ekle</button>} />

      <section className="panel">
        {products === null ? <div className="center"><Spinner /></div> : products.length === 0 ? (
          <Empty icon="box" title="Henüz ürünün yok" text="İlk ürününü ekleyip mağazada satışa çıkar."
            action={<button className="btn btn-soft" onClick={() => setEditing('new')}>Ürün ekle</button>} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Ürün</th><th className="r">Fiyat</th><th className="r">Stok</th><th>Durum</th><th className="r">İşlem</th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong><br /><small className="muted">#{p.id}</small></td>
                    <td className="r">{money(p.price, p.currency)}</td>
                    <td className="r">{p.stock}</td>
                    <td><Badge value={p.active ? 'ACTIVE' : 'PASSIVE'} /></td>
                    <td className="r">
                      <div className="btn-row end">
                        <button className="icon-btn" onClick={() => setEditing(p)} aria-label="Düzenle"><Icon name="edit" /></button>
                        {p.active && <button className="icon-btn danger" onClick={() => deactivate(p)} aria-label="Satıştan kaldır"><Icon name="power" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ProductModal item={editing} sellerId={sellerId} onClose={() => setEditing(null)} onDone={() => { setEditing(null); load() }} />
    </>
  )
}

function ProductModal({ item, sellerId, onClose, onDone }: {
  item: ProductResponse | 'new' | null; sellerId: number; onClose: () => void; onDone: () => void
}) {
  const toast = useToast()
  const [d, setD] = useState<Draft>(blank)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    setErr(null)
    if (item && item !== 'new') setD({ name: item.name, description: item.description ?? '', price: String(item.price), currency: item.currency, stock: String(item.stock) })
    else setD(blank)
  }, [item])

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null)
    const body = { sellerId, name: d.name.trim(), description: d.description.trim() || undefined, price: Number(d.price.replace(',', '.')), currency: d.currency, stock: Number(d.stock) }
    try {
      if (item === 'new') await api.createProduct(body); else if (item) await api.updateProduct(item.id, body)
      toast('success', item === 'new' ? 'Ürün eklendi' : 'Ürün güncellendi'); onDone()
    } catch (e) { setErr((e as ApiError).message) } finally { setBusy(false) }
  }

  return (
    <Modal open={item !== null} title={item === 'new' ? 'Yeni ürün' : 'Ürünü düzenle'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Ürün adı"><input required maxLength={200} value={d.name} onChange={e => setD({ ...d, name: e.target.value })} /></Field>
        <Field label="Açıklama"><textarea rows={3} maxLength={2000} value={d.description} onChange={e => setD({ ...d, description: e.target.value })} /></Field>
        <div className="row-2">
          <Field label="Fiyat"><input required inputMode="decimal" value={d.price} onChange={e => setD({ ...d, price: e.target.value.replace(/[^0-9.,]/g, '') })} /></Field>
          <Field label="Stok"><input required type="number" min={0} value={d.stock} onChange={e => setD({ ...d, stock: e.target.value })} /></Field>
        </div>
        <Field label="Para birimi">
          <div className="chips">
            {currencies.map(c => <button type="button" key={c} className={`chip ${d.currency === c ? 'on' : ''}`} onClick={() => setD({ ...d, currency: c })}>{c}</button>)}
          </div>
        </Field>
        {err && <div className="alert alert-error">{err}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? <Spinner /> : 'Kaydet'}</button>
      </form>
    </Modal>
  )
}
