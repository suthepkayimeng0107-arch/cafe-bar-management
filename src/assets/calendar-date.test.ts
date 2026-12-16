import { describe, expect, it } from 'vitest'
import { compareCalendarDates } from './calendar-date'

describe('เปรียบเทียบวันที่ตามปฏิทิน', () => {
  it('เปรียบเทียบวันที่โดยไม่ขึ้นกับเวลาและเขตเวลาของเครื่อง', () => {
    expect(compareCalendarDates('2026-12-31', '2027-01-01')).toBe(-1)
    expect(compareCalendarDates('2026-12-16', '2026-12-16')).toBe(0)
    expect(compareCalendarDates('2027-01-01', '2026-12-31')).toBe(1)
  })
  it('ตรวจวันอธิกสุรทินตามปฏิทินเกรกอเรียน', () => {
    expect(compareCalendarDates('2024-02-29', '2024-03-01')).toBe(-1)
    expect(compareCalendarDates('2000-02-29', '2000-03-01')).toBe(-1)
    expect(() => compareCalendarDates('1900-02-29', '2026-01-01')).toThrow()
  })
  it.each(['2026-02-29', '2026-04-31', '2026-00-10', '0000-01-01', '2026-1-01', '2026-01-01T00:00:00Z', ''])('ปฏิเสธวันที่ผิด %s', value => {
    expect(() => compareCalendarDates(value, '2026-01-01')).toThrow()
    expect(() => compareCalendarDates('2026-01-01', value)).toThrow()
  })
})
