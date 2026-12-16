import { describe, expect, it } from 'vitest'
import { warrantyStatus } from './warranty'

describe('สถานะวันรับประกัน', () => {
  it('คุ้มครองตั้งแต่วันเริ่มจนถึงสิ้นวันสุดท้าย', () => {
    expect(warrantyStatus('2024-02-29', '2025-02-28', '2024-02-28')).toBe('not-started')
    expect(warrantyStatus('2024-02-29', '2025-02-28', '2024-02-29')).toBe('active')
    expect(warrantyStatus('2024-02-29', '2025-02-28', '2025-02-28')).toBe('active')
    expect(warrantyStatus('2024-02-29', '2025-02-28', '2025-03-01')).toBe('expired')
    expect(warrantyStatus('2026-12-31', '2026-12-31', '2026-12-31')).toBe('active')
  })
  it('แสดงไม่ทราบเมื่อไม่มีวันที่เริ่มหรือสิ้นสุด', () => {
    expect(warrantyStatus(null, '2026-01-01', '2025-01-01')).toBe('unknown')
    expect(warrantyStatus('2025-01-01', null, '2025-01-01')).toBe('unknown')
  })
  it('ปฏิเสธวันที่ไม่ถูกต้องและช่วงเวลาย้อนกลับ', () => {
    expect(() => warrantyStatus('2025-02-29', null, '2025-01-01')).toThrow()
    expect(() => warrantyStatus(null, null, 'bad')).toThrow()
    expect(() => warrantyStatus('2026-01-02', '2026-01-01', '2026-01-01')).toThrow()
  })
})
