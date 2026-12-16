import { useEffect, useState } from 'react'
import { formatSatang } from './simulation'

type Item = { id: string; name: string; priceSatang: number; stock: number }
type PendingSale = { id: string; payment: 'cash' | 'transfer'; items: { id: string; quantity: number }[] }

/** Development-only synthetic-data API; no real payments, auth or real store data. */
export default function PosDatabaseDemo({ onSaleSaved }: { onSaleSaved?: () => void }) {
  const [items, setItems] = useState<Item[]>([])
  const [cart, setCart] = useState<Record<string, number>>({})
  const [payment, setPayment] = useState<'cash' | 'transfer'>('cash')
  const [pending, setPending] = useState<PendingSale | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<number | null>(null)

  async function loadMenu() {
    const response = await fetch('/api/demo/menu')
    if (!response.ok) throw new Error('menu unavailable')
    const data = await response.json() as { items: Item[] }
    setItems(data.items)
  }
  useEffect(() => { void loadMenu().catch(() => setError('ยังไม่พบเซิร์ฟเวอร์ฐานข้อมูลทดลอง โปรดเริ่มตามคู่มือ')) }, [])

  async function checkout() {
    if (busy || result !== null) return
    const sale = pending ?? { id: crypto.randomUUID(), payment, items: Object.entries(cart).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => ({ id, quantity })) }
    if (!sale.items.length) { setError('กรุณาเลือกสินค้า'); return }
    setPending(sale); setBusy(true); setError('')
    try {
      const response = await fetch('/api/demo/sales', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sale) })
      if (response.status === 409) { setPending(null); setCart({}); setError('สต็อกไม่พอหรือข้อมูลบิลขัดแย้ง โปรดตรวจสอบและเริ่มใหม่'); try { await loadMenu() } catch { setError('บิลไม่สำเร็จ และยังโหลดสต็อกล่าสุดไม่ได้') }; return }
      if (!response.ok) throw new Error('checkout unavailable')
      const data = await response.json() as { totalSatang: number }
      setResult(data.totalSatang); setPending(null); setCart({}); onSaleSaved?.()
      // A refresh failure after success must not turn a completed sale into a retry.
      try { await loadMenu() } catch { setError('บันทึกบิลแล้ว แต่ยังโหลดสต็อกล่าสุดไม่ได้') }
    } catch { setError('ติดต่อเซิร์ฟเวอร์ไม่ได้ กดลองอีกครั้งเพื่อใช้รหัสบิลเดิม') }
    finally { setBusy(false) }
  }

  const locked = busy || pending !== null || result !== null
  return <section className="panel pos-demo" aria-labelledby="db-demo-title">
    <p className="eyebrow">DATABASE DEMO · LOCAL ONLY</p><h2 id="db-demo-title">ทดลอง POS กับฐานข้อมูล</h2>
    <p className="pos-notice">ข้อมูลสังเคราะห์เท่านั้น ไม่มีระบบสิทธิ์หรือการชำระเงินจริง ห้ามใช้ข้อมูลร้านจริง ฐานข้อมูลชั่วคราวจะหายเมื่อหยุด container</p>
    <div className="pos-grid"><div><h3>เมนูทดลอง</h3><ul className="pos-list">{items.map(item => <li key={item.id}><div><strong>{item.name}</strong><p>{formatSatang(String(item.priceSatang))} บาท · เหลือ {item.stock}</p></div><button type="button" disabled={locked || (cart[item.id] ?? 0) >= item.stock} onClick={() => setCart({ ...cart, [item.id]: (cart[item.id] ?? 0) + 1 })}>เพิ่ม {item.name} ลงบิลฐานข้อมูล</button></li>)}</ul></div>
      <div><h3>บิลทดลองฐานข้อมูล</h3><ul className="pos-list">{items.filter(item => cart[item.id]).map(item => <li key={item.id}><span>{item.name} × {cart[item.id]}</span><button type="button" disabled={locked} onClick={() => setCart({ ...cart, [item.id]: Math.max(0, cart[item.id] - 1) })}>ลด {item.name} จากบิลฐานข้อมูล</button></li>)}</ul>
        <label className="pos-payment">วิธีชำระทดลองฐานข้อมูล<select disabled={locked} value={payment} onChange={e => setPayment(e.target.value as 'cash' | 'transfer')}><option value="cash">เงินสดจำลอง</option><option value="transfer">เงินโอนจำลอง</option></select></label>
        {result === null ? <button type="button" className="pos-checkout" disabled={busy} onClick={() => void checkout()}>{pending ? 'ลองบันทึกบิลเดิมอีกครั้ง' : 'บันทึกบิลทดลอง'}</button> : <div className="pos-success" role="status">บันทึกบิลทดลองแล้ว {formatSatang(String(result))} บาท <button type="button" onClick={() => { setResult(null); setError('') }}>เริ่มบิลฐานข้อมูลใหม่</button></div>}
        {error && <p role="alert" className="pos-error">{error}</p>}
      </div></div>
  </section>
}
