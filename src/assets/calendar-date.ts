/** Strict Gregorian calendar date, without implicit time zone conversion. */
function parseCalendarDate(value: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) throw new Error('วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD')
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3])
  if (year < 1 || month < 1 || month > 12) throw new Error('วันที่ไม่ถูกต้อง')
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (day < 1 || day > days[month - 1]) throw new Error('วันที่ไม่ถูกต้อง')
  return { year, month, day }
}

/** Compare explicit calendar dates. The caller must supply a business-local date. */
export function compareCalendarDates(first: string, second: string): -1 | 0 | 1 {
  parseCalendarDate(first)
  parseCalendarDate(second)
  return first === second ? 0 : first < second ? -1 : 1
}
