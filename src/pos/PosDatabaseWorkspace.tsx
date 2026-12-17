import { useEffect, useState } from 'react'
import { formatSatang } from './simulation'
import PosDatabaseDemo from './PosDatabaseDemo'

type Sale = { id: string; totalSatang: number; payment: 'cash' | 'transfer'; createdAt: string; items: { id: string; name: string; quantity: number; unitPriceSatang: number }[] }

export default function PosDatabaseWorkspace() {
  const [revision, setRevision] = useState(0)
  const [sales, setSales] = useState<Sale[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setFailed(false)
    void fetch('/api/demo/sales', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('history unavailable')
      const data = await response.json() as { sales: Sale[] }
      if (!controller.signal.aborted) setSales(data.sales)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [revision])
  return <>
    <PosDatabaseDemo onSaleSaved={() => setRevision(value => value + 1)} />
    <section className="panel pos-demo" aria-labelledby="demo-history-title">
      <h2 id="demo-history-title">ประวัติบิลทดลอง</h2>
      <p className="pos-muted">แสดงไม่เกิน 20 บิลล่าสุดจากฐานข้อมูลจำลอง ข้อมูลหายเมื่อหยุด container</p>
      {failed ? <p role="alert" className="pos-error">โหลดประวัติบิลทดลองไม่ได้</p>
        : sales === null ? <p className="pos-muted">กำลังโหลดประวัติ…</p>
        : sales.length === 0 ? <p className="pos-muted">ยังไม่มีบิลทดลอง</p>
        : <ul className="pos-list">{sales.map(sale => <li key={sale.id}><span>บิล {sale.id}<br /><span className="pos-muted">{sale.payment === 'cash' ? 'เงินสดจำลอง' : 'เงินโอนจำลอง'}</span></span><div><strong>{formatSatang(String(sale.totalSatang))} บาท</strong><details><summary>รายละเอียดบิล</summary><ul>{sale.items.map(item => <li key={item.id}>{item.name} × {item.quantity} · {formatSatang(String(item.unitPriceSatang))} บาท/ชิ้น</li>)}</ul></details></div></li>)}</ul>}
    </section>
  </>
}
