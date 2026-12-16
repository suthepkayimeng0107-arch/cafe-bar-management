import { describe, expect, it } from 'vitest'
import { calculateBillSubtotal } from './bill-subtotal'

describe('ยอดรวมก่อนส่วนลดและภาษี', () => {
  it('รวมยอดหลายรายการเป็นสตางค์อย่างแม่นยำ', () => {
    expect(calculateBillSubtotal([
      { id: 'coffee', quantity: '2', unitPriceSatang: '7550' },
      { id: 'water', quantity: '3', unitPriceSatang: '2500' },
    ])).toEqual({ lineAmountsSatang: [{ id: 'coffee', amount: '15100' }, { id: 'water', amount: '7500' }], subtotalSatang: '22600' })
  })
  it('ไม่สูญเสียความแม่นยำเมื่อจำนวนเกิน safe integer', () => {
    expect(calculateBillSubtotal([{ id: 'x', quantity: '3', unitPriceSatang: '9007199254740993' }]).subtotalSatang).toBe('27021597764222979')
  })
  it('รับราคาเป็นศูนย์ แต่ไม่รับจำนวนศูนย์หรือจำนวนเงินผิดรูปแบบ', () => {
    expect(calculateBillSubtotal([{ id: 'x', quantity: '1', unitPriceSatang: '0' }]).subtotalSatang).toBe('0')
    for (const invalid of ['', '-1', '1.5', '1e3', 'NaN', '1'.repeat(101)]) {
      expect(() => calculateBillSubtotal([{ id: 'x', quantity: '1', unitPriceSatang: invalid }])).toThrow()
      expect(() => calculateBillSubtotal([{ id: 'x', quantity: invalid, unitPriceSatang: '1' }])).toThrow()
    }
    expect(() => calculateBillSubtotal([{ id: 'x', quantity: '0', unitPriceSatang: '1' }])).toThrow()
  })
  it('ปฏิเสธบิลว่างและรหัสรายการซ้ำ', () => {
    expect(() => calculateBillSubtotal([])).toThrow()
    expect(() => calculateBillSubtotal([{ id: 'x', quantity: '1', unitPriceSatang: '1' }, { id: 'x', quantity: '1', unitPriceSatang: '1' }])).toThrow()
  })
})
