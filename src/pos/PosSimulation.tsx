import { useReducer, useState } from 'react'
import { DEMO_MENU, demoReducer, demoSubtotal, formatSatang, initialDemoState } from './simulation'

export default function PosSimulation() {
  const [state, dispatch] = useReducer(demoReducer, undefined, initialDemoState)
  const [payment, setPayment] = useState<'cash' | 'transfer'>('cash')
  return <section id="pos-demo" className="panel pos-demo" aria-labelledby="pos-demo-title">
    <p className="eyebrow">POS DEMO</p>
    <h2 id="pos-demo-title">ทดลองขายหน้าร้าน</h2>
    <p className="pos-notice">ข้อมูลจำลองเท่านั้น ไม่รับเงินจริง ไม่บันทึกบิลหรือเปลี่ยนสต็อกของร้าน ข้อมูลจะเริ่มใหม่เมื่อรีเฟรชหน้า</p>
    <div className="pos-grid"><div><h3>เมนูตัวอย่าง</h3><ul className="pos-list">{DEMO_MENU.map(item => <li key={item.id}>
      <div><strong>{item.name}</strong><p>{formatSatang(item.priceSatang)} บาท · เหลือจำลอง {state.stock[item.id]} ชิ้น</p></div>
      <button type="button" disabled={Boolean(state.receipt)} onClick={() => dispatch({ type: 'add', id: item.id })}>เพิ่ม {item.name}</button>
    </li>)}</ul></div>
    <div><h3>บิลตัวอย่าง</h3>{DEMO_MENU.every(item => state.cart[item.id] === 0) ? <p className="pos-muted">ยังไม่ได้เลือกสินค้า</p> : <ul className="pos-list">{DEMO_MENU.filter(item => state.cart[item.id] > 0).map(item => <li key={item.id}><span>{item.name} × {state.cart[item.id]}</span><button type="button" disabled={Boolean(state.receipt)} onClick={() => dispatch({ type: 'remove', id: item.id })}>ลด {item.name}</button></li>)}</ul>}
      <p className="pos-total">ยอดรวมตัวอย่าง <strong>{formatSatang(demoSubtotal(state))} บาท</strong></p>
      {!state.receipt ? <><label className="pos-payment">วิธีชำระจำลอง <select value={payment} onChange={e => setPayment(e.target.value as 'cash' | 'transfer')}><option value="cash">เงินสด</option><option value="transfer">เงินโอน</option></select></label><button className="pos-checkout" type="button" onClick={() => dispatch({ type: 'checkout', payment })}>ยืนยันการชำระจำลอง</button></> : <div className="pos-success" role="status"><strong>ชำระจำลองสำเร็จ</strong><p>{formatSatang(state.receipt.totalSatang)} บาท · {state.receipt.payment === 'cash' ? 'เงินสด' : 'เงินโอน'}จำลอง</p><button type="button" onClick={() => dispatch({ type: 'new-sale' })}>เริ่มบิลตัวอย่างใหม่</button></div>}
      {state.message && <p role="alert" className="pos-error">{state.message}</p>}
    </div></div>
  </section>
}
