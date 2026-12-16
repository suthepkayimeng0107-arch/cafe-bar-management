import { describe, expect, it } from 'vitest'
import { calculateRequiredQuantity } from './quantity'

describe('ปริมาณวัตถุดิบสำหรับสูตร', () => {
  it('คูณจำนวนเสิร์ฟและอัตราแปลงหน่วยโดยไม่สูญเสียความแม่นยำ', () => {
    expect(calculateRequiredQuantity('0.1', '3', '0.001')).toBe('0.0003')
    expect(calculateRequiredQuantity('150', '2', '0.001')).toBe('0.3')
    expect(calculateRequiredQuantity('00018.00', '2.50', '1')).toBe('45')
  })

  it('คงความแม่นยำเมื่อผลลัพธ์เกินช่วงจำนวนเต็มที่ปลอดภัยของ JavaScript', () => {
    expect(calculateRequiredQuantity('9007199254740993', '3', '1')).toBe('27021597764222979')
  })

  it.each(['0', '-1', '1e3', '.5', '1.', 'NaN', '', ' ', '1'.repeat(101)])('ปฏิเสธค่าที่ไม่ถูกต้อง %s', (value) => {
    expect(() => calculateRequiredQuantity(value, '1', '1')).toThrow()
    expect(() => calculateRequiredQuantity('1', value, '1')).toThrow()
    expect(() => calculateRequiredQuantity('1', '1', value)).toThrow()
  })
})
