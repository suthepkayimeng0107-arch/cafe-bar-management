import { describe, expect, it } from 'vitest'
import { summarizeReceiptProgress } from './receipt-progress'

const order = [{ id: 'coffee', unitId: 'kg', ordered: '0.3' }]
const receipt = (received: string, orderLineId = 'coffee', unitId = 'kg') => ({ orderLineId, unitId, received })

describe('สรุปยอดรับสินค้าจากใบสั่งซื้อ', () => {
  it('ติดตามยอดค้างเมื่อรับบางส่วนและครบโดยไม่เสียความแม่นยำ', () => {
    expect(summarizeReceiptProgress(order, [receipt('0.1')])[0]).toMatchObject({ received: '0.1', remaining: '0.2', status: 'partial' })
    expect(summarizeReceiptProgress(order, [receipt('0.1'), receipt('0.2')])[0]).toMatchObject({ received: '0.3', remaining: '0', status: 'complete' })
  })
  it('แยกยอดยังไม่รับและยอดรับเกินให้ตรวจสอบ', () => {
    expect(summarizeReceiptProgress(order, [])[0]).toMatchObject({ received: '0', remaining: '0.3', status: 'pending' })
    expect(summarizeReceiptProgress(order, [receipt('0.4')])[0]).toMatchObject({ remaining: '0', excess: '0.1', status: 'over-received' })
  })
  it('รักษาความแม่นยำของจำนวนมากกว่า safe integer', () => {
    expect(summarizeReceiptProgress([{ id: 'x', unitId: 'kg', ordered: '9007199254740993' }], [receipt('9007199254740992', 'x')])[0].remaining).toBe('1')
  })
  it('ปฏิเสธข้อมูลผิด ซ้ำ ไม่ตรงใบสั่งซื้อ หรือหน่วยต่างกัน', () => {
    expect(() => summarizeReceiptProgress([], [])).toThrow()
    expect(() => summarizeReceiptProgress([...order, ...order], [])).toThrow()
    expect(() => summarizeReceiptProgress(order, [receipt('1', 'unknown')])).toThrow()
    expect(() => summarizeReceiptProgress(order, [receipt('1', 'coffee', 'g')])).toThrow()
    for (const invalid of ['0', '-1', '1e3', 'NaN', '', '1'.repeat(101)]) {
      expect(() => summarizeReceiptProgress(order, [receipt(invalid)])).toThrow()
    }
  })
})
