import { describe, expect, it } from 'vitest'
import { demoReducer, demoSubtotal, initialDemoState } from './simulation'

describe('การขายจำลองในหน่วยความจำ', () => {
  it('ไม่หักสต็อกซ้ำเมื่อส่งคำสั่งชำระซ้ำ', () => {
    const cart = demoReducer(initialDemoState(), { type: 'add', id: 'coffee' })
    const paid = demoReducer(cart, { type: 'checkout', payment: 'cash' })
    expect(demoReducer(paid, { type: 'checkout', payment: 'cash' })).toEqual(paid)
    expect(paid.stock.coffee).toBe(2)
  })
  it('ปฏิเสธเมื่อจำนวนในบิลมากกว่าสต็อกจำลอง', () => {
    const invalid = { ...initialDemoState(), cart: { coffee: 4, tea: 0 } }
    const next = demoReducer(invalid, { type: 'checkout', payment: 'cash' })
    expect(next.receipt).toBeNull()
    expect(next.stock.coffee).toBe(3)
    expect(next.message).toContain('ไม่เพียงพอ')
  })
  it('ลบสินค้าและเริ่มบิลใหม่โดยไม่คืนสต็อกที่ขายจำลองไปแล้ว', () => {
    const added = demoReducer(initialDemoState(), { type: 'add', id: 'tea' })
    expect(demoSubtotal(demoReducer(added, { type: 'remove', id: 'tea' }))).toBe('0')
    const paid = demoReducer(added, { type: 'checkout', payment: 'transfer' })
    const next = demoReducer(paid, { type: 'new-sale' })
    expect(next.stock.tea).toBe(1)
    expect(next.cart.tea).toBe(0)
  })
})
