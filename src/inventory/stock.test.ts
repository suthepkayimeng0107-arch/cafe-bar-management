import { describe, expect, it } from 'vitest'
import { findStockIssues } from './quantity'

const line = (ingredientId: string, quantity: string, unitId = 'kg') => ({ ingredientId, unitId, quantity })

describe('ตรวจปริมาณสต็อกเบื้องต้น', () => {
  it('รวมวัตถุดิบซ้ำอย่างแม่นยำก่อนตรวจยอด', () => {
    expect(findStockIssues([line('coffee', '0.1'), line('coffee', '0.2')], [line('coffee', '0.3')])).toEqual([])
    expect(findStockIssues([line('coffee', '0.1'), line('coffee', '0.2')], [line('coffee', '0.299')])).toEqual([
      { ingredientId: 'coffee', unitId: 'kg', required: '0.3', available: '0.299', reason: 'insufficient' },
    ])
  })

  it('รายงานยอดศูนย์และยอดที่ไม่มีข้อมูลแยกกัน', () => {
    expect(findStockIssues([line('coffee', '1'), line('milk', '1')], [line('coffee', '0')])).toEqual([
      { ingredientId: 'coffee', unitId: 'kg', required: '1', available: '0', reason: 'insufficient' },
      { ingredientId: 'milk', unitId: 'kg', required: '1', available: null, reason: 'missing-balance' },
    ])
  })

  it('ปฏิเสธข้อมูลซ้ำ หน่วยไม่ตรง และปริมาณผิดรูปแบบ', () => {
    expect(() => findStockIssues([], [])).toThrow()
    expect(() => findStockIssues([line('a', '1'), line('a', '1', 'g')], [])).toThrow()
    expect(() => findStockIssues([line('a', '1')], [line('a', '1', 'g')])).toThrow()
    expect(() => findStockIssues([line('a', '1')], [line('a', '1'), line('a', '1')])).toThrow()
    expect(() => findStockIssues([line('a', '0')], [])).toThrow()
    expect(() => findStockIssues([line('a', '1')], [line('a', '-1')])).toThrow()
  })

  it('ตรวจจำนวนขนาดใหญ่และไม่แก้ไขข้อมูลที่รับมา', () => {
    const requirements = [line('a', '9007199254740993')]
    const balances = [line('a', '9007199254740992')]
    expect(findStockIssues(requirements, balances)[0].reason).toBe('insufficient')
    expect(requirements[0].quantity).toBe('9007199254740993')
    expect(balances[0].quantity).toBe('9007199254740992')
  })
})
