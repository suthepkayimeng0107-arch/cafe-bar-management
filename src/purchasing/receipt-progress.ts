/** Quantities use decimal strings to avoid binary floating-point rounding. */
type Decimal = { coefficient: bigint; scale: number }
export type OrderLine = { id: string; unitId: string; ordered: string }
export type ReceiptLine = { orderLineId: string; unitId: string; received: string }
export type ReceiptProgress = {
  orderLineId: string
  unitId: string
  ordered: string
  received: string
  remaining: string
  excess: string
  status: 'pending' | 'partial' | 'complete' | 'over-received'
}

function parseQuantity(value: string, positive: boolean): Decimal {
  if (value.length > 100 || !/^\d+(?:\.\d+)?$/.test(value)) throw new Error('ปริมาณไม่ถูกต้อง')
  const [whole, fraction = ''] = value.split('.')
  const coefficient = BigInt(whole + fraction)
  if (positive && coefficient === 0n) throw new Error('ปริมาณต้องมากกว่าศูนย์')
  return { coefficient, scale: fraction.length }
}

function align(value: Decimal, scale: number): bigint {
  return value.coefficient * 10n ** BigInt(scale - value.scale)
}

function format(coefficient: bigint, scale: number): string {
  if (!scale) return coefficient.toString()
  const digits = coefficient.toString().padStart(scale + 1, '0')
  const fraction = digits.slice(-scale).replace(/0+$/, '')
  return fraction ? `${digits.slice(0, -scale)}.${fraction}` : digits.slice(0, -scale)
}

/** Pure summary for already accepted receipt lines. It does not authorize, persist,
 * deduplicate, or post inventory. The caller must supply each receipt exactly once,
 * in the order line's unit; transactional validation belongs on the server.
 */
export function summarizeReceiptProgress(orderLines: OrderLine[], receiptLines: ReceiptLine[]): ReceiptProgress[] {
  if (!orderLines.length) throw new Error('ต้องมีรายการสั่งซื้อ')
  const orders = new Map<string, { line: OrderLine; quantity: Decimal }>()
  for (const line of orderLines) {
    if (!line.id.trim() || !line.unitId.trim() || orders.has(line.id)) throw new Error('ข้อมูลรายการสั่งซื้อซ้ำหรือไม่ครบ')
    orders.set(line.id, { line, quantity: parseQuantity(line.ordered, true) })
  }
  const totals = new Map<string, Decimal>()
  for (const receipt of receiptLines) {
    const order = orders.get(receipt.orderLineId)
    if (!order || receipt.unitId !== order.line.unitId) throw new Error('รายการรับสินค้าหรือหน่วยไม่ตรงกับใบสั่งซื้อ')
    const quantity = parseQuantity(receipt.received, true)
    const previous = totals.get(receipt.orderLineId) ?? { coefficient: 0n, scale: 0 }
    const scale = Math.max(previous.scale, quantity.scale)
    totals.set(receipt.orderLineId, { coefficient: align(previous, scale) + align(quantity, scale), scale })
  }
  return orderLines.map(line => {
    const ordered = orders.get(line.id)!.quantity
    const received = totals.get(line.id) ?? { coefficient: 0n, scale: 0 }
    const scale = Math.max(ordered.scale, received.scale)
    const expectedValue = align(ordered, scale)
    const receivedValue = align(received, scale)
    const difference = expectedValue - receivedValue
    return {
      orderLineId: line.id, unitId: line.unitId,
      ordered: format(expectedValue, scale), received: format(receivedValue, scale),
      remaining: format(difference > 0n ? difference : 0n, scale),
      excess: format(difference < 0n ? -difference : 0n, scale),
      status: receivedValue === 0n ? 'pending' : difference > 0n ? 'partial' : difference === 0n ? 'complete' : 'over-received',
    }
  })
}
