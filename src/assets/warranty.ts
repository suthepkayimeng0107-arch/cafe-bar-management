import { compareCalendarDates } from './calendar-date'

export type WarrantyStatus = 'unknown' | 'not-started' | 'active' | 'expired'

/** Dates must be Gregorian YYYY-MM-DD in the store's business-local calendar.
 * The end date is covered for the entire day. This does not check policy terms.
 */
export function warrantyStatus(startDate: string | null, endDate: string | null, asOfDate: string): WarrantyStatus {
  // Validate all supplied values even when the period is incomplete.
  compareCalendarDates(asOfDate, asOfDate)
  if (startDate !== null) compareCalendarDates(startDate, startDate)
  if (endDate !== null) compareCalendarDates(endDate, endDate)
  if (startDate === null || endDate === null) return 'unknown'
  if (compareCalendarDates(startDate, endDate) > 0) throw new Error('วันเริ่มประกันต้องไม่อยู่หลังวันสิ้นสุด')
  if (compareCalendarDates(asOfDate, startDate) < 0) return 'not-started'
  return compareCalendarDates(asOfDate, endDate) > 0 ? 'expired' : 'active'
}
