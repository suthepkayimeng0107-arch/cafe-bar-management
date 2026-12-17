import { useEffect, useRef, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { formatSatang } from './simulation'
import { clearSupabasePending, readSupabasePending, saveSupabasePending, type SupabasePending } from './supabase-pending'

type Item = { id: string; name: string; price_satang: number; stock: number }

/** Local CI prototype only: uses test-only tables and does not implement store rules. */
export default function SupabasePosExperiment({ client }: { client: SupabaseClient }) {
  const [session, setSession] = useState<Session | null>(null)
  const [branch, setBranch] = useState<string | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [cart, setCart] = useState<Record<string, number>>({})
  const [pending, setPending] = useState<SupabasePending | null>(null)
  const [busy, setBusy] = useState(false)
  const [storageBlocked, setStorageBlocked] = useState(false)
  const authEpoch = useRef(0)
  const authUser = useRef<string | null>(null)
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      const nextUser = next?.user.id ?? null
      if (authUser.current !== nextUser) { authUser.current = nextUser; authEpoch.current++ }
      if (active) setSession(next)
    })
    return () => { active = false; authEpoch.current++; subscription.unsubscribe() }
  }, [client])

  useEffect(() => {
    let active = true
    setBranch(null); setItems([]); setCart({}); setPending(null); setResult(null); setMessage(''); setStorageBlocked(false); setBusy(false)
    if (!session) return () => { active = false }
    void (async () => {
      const members = await client.from('cafe_test_members').select('branch_id').eq('can_sell', true).limit(1).maybeSingle()
      if (!active) return
      if (members.error || !members.data) { setMessage('บัญชีทดลองไม่มีสิทธิ์ขาย'); return }
      const branchId = members.data.branch_id as string
      const products = await client.from('cafe_test_items').select('id,name,price_satang,stock').eq('branch_id', branchId).order('id')
      if (!active) return
      if (products.error) { setMessage('โหลดสินค้าทดลองไม่ได้'); return }
      const saved = readSupabasePending(session.user.id, branchId)
      if (saved.blocked) { setStorageBlocked(true); setMessage('ไม่สามารถกู้บิลทดลองของบัญชีนี้ได้ กรุณาตรวจสอบก่อนเริ่มใหม่'); return }
      setBranch(branchId); setItems(products.data as Item[])
      if (saved.pending) { setPending(saved.pending); setCart(saved.pending.p_items); setMessage('มีบิลทดลองรอคำตอบ โปรดลองบิลเดิมอีกครั้ง') }
    })().catch(() => { if (active) setMessage('โหลดข้อมูลทดลองไม่ได้') })
    return () => { active = false }
  }, [client, session?.user.id])

  async function checkout() {
    if (!branch || !session || busy || storageBlocked || result !== null) return
    const selected = Object.fromEntries(Object.entries(cart).filter(([, quantity]) => quantity > 0))
    if (!pending && Object.keys(selected).length === 0) { setMessage('กรุณาเลือกสินค้าทดลอง'); return }
    const request = pending ?? { p_branch: branch, p_request: crypto.randomUUID(), p_payment: 'cash' as const, p_items: selected }
    if (!saveSupabasePending(session.user.id, request)) { setStorageBlocked(true); setMessage('เก็บรหัสบิลทดลองไม่ได้ จึงยังไม่ส่งบิล'); return }
    const requestEpoch = authEpoch.current
    setPending(request); setBusy(true); setMessage('')
    try {
      const { data, error } = await client.rpc('cafe_test_checkout', request)
      if (authEpoch.current !== requestEpoch) return
      // Retain the same request on any failure; never generate another key implicitly.
      if (error || !data || typeof data.totalSatang !== 'number') { setMessage('บันทึกไม่สำเร็จ ลองใหม่ด้วยรหัสเดิม'); return }
      if (!clearSupabasePending()) { setStorageBlocked(true); setMessage('บันทึกบิลแล้ว แต่ล้างรหัสทดลองไม่ได้ กรุณาตรวจสอบก่อนเริ่มใหม่'); return }
      setResult(data.totalSatang); setPending(null); setCart({})
      try {
        const products = await client.from('cafe_test_items').select('id,name,price_satang,stock').eq('branch_id', branch).order('id')
        if (authEpoch.current !== requestEpoch) return
        if (products.error) throw new Error('stock refresh failed')
        setItems(products.data as Item[])
      } catch {
        if (authEpoch.current === requestEpoch) { setStorageBlocked(true); setMessage('บันทึกแล้ว แต่โหลดสต็อกล่าสุดไม่ได้ กรุณารีเฟรชก่อนเริ่มบิลใหม่') }
      }
    } catch { if (authEpoch.current === requestEpoch) setMessage('ติดต่อระบบทดลองไม่ได้ ลองใหม่ด้วยรหัสเดิม') }
    finally { if (authEpoch.current === requestEpoch) setBusy(false) }
  }

  return <section className="panel pos-demo" aria-labelledby="supabase-pos-title">
    <h2 id="supabase-pos-title">ทดลอง POS กับ Supabase local</h2>
    <p className="pos-notice">สำหรับ CI และข้อมูลสังเคราะห์เท่านั้น ไม่มีการชำระเงินจริง ห้ามใช้กับข้อมูลร้านหรือ production; ปิดแท็บหรือล้างข้อมูลอาจทำให้กู้บิลที่ค้างไม่ได้</p>
    {!session ? <p className="pos-muted">เข้าสู่ระบบด้วยบัญชีทดลองเพื่อเริ่ม</p> : <>
      <ul className="pos-list">{items.map(item => <li key={item.id}>
        <span>{item.name} · {formatSatang(String(item.price_satang))} บาท · เหลือ {item.stock} · เลือก {cart[item.id] ?? 0}</span>
        <span className="pos-controls">
          <button type="button" disabled={busy || storageBlocked || pending !== null || result !== null || !(cart[item.id] > 0)} onClick={() => setCart(current => {
            const next = { ...current }
            if (next[item.id] <= 1) delete next[item.id]
            else next[item.id]--
            return next
          })}>ลด {item.name} ใน Supabase ทดลอง</button>
          <button type="button" disabled={busy || storageBlocked || pending !== null || result !== null || (cart[item.id] ?? 0) >= Math.min(item.stock, 100) || (!(item.id in cart) && Object.keys(cart).length >= 20)} onClick={() => setCart(current => ({ ...current, [item.id]: (current[item.id] ?? 0) + 1 }))}>เพิ่ม {item.name} ใน Supabase ทดลอง</button>
        </span>
      </li>)}</ul>
      {result === null ? <button className="pos-checkout" type="button" disabled={!branch || busy || storageBlocked} onClick={() => void checkout()}>{pending ? 'ลองบิล Supabase เดิมอีกครั้ง' : 'บันทึกบิล Supabase ทดลอง'}</button> : <div role="status" className="pos-success">บันทึกบิล Supabase ทดลองแล้ว {formatSatang(String(result))} บาท <button type="button" disabled={busy || storageBlocked} onClick={() => { setResult(null); setMessage('') }}>เริ่มบิล Supabase ทดลองใหม่</button></div>}
      {message && <p role="alert" className="pos-error">{message}</p>}
    </>}
  </section>
}
