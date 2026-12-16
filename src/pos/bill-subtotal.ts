export type BillLine = { id: string; quantity: string; unitPriceSatang: string }
export type BillSubtotal = { lineAmountsSatang: { id: string; amount: string }[]; subtotalSatang: string }

function parseNonNegativeInteger(value: string, name: string, allowZero: boolean): bigint {
  if (value.length > 100 || !/^\d+$/.test(value)) throw new Error(`${name} ต้องเป็นจำนวนเต็มที่ไม่ติดลบ`)
  const parsed = BigInt(value)
  if (!allowZero && parsed === 0n) throw new Error(`${name} ต้องมากกว่าศูนย์`)
  return parsed
}

/**
 * Preliminary subtotal for whole-unit items with exact integer-satang prices.
 * No tax, discounts, payments, stock, price authorization, or persistence.
 * This is not an authoritative total; the server must independently validate
 * catalog, prices, permissions, stock and payment in its transaction.
 */
export function calculateBillSubtotal(lines: BillLine[]): BillSubtotal {
  if (!lines.length) throw new Error('ต้องมีรายการในบิล')
  const seen = new Set<string>()
  let subtotal = 0n
  const lineAmountsSatang = lines.map(line => {
    if (!line.id.trim() || seen.has(line.id)) throw new Error('รหัสรายการบิลซ้ำหรือไม่ครบ')
    seen.add(line.id)
    const quantity = parseNonNegativeInteger(line.quantity, 'จำนวน', false)
    const price = parseNonNegativeInteger(line.unitPriceSatang, 'ราคา', true)
    const amount = quantity * price
    subtotal += amount
    return { id: line.id, amount: amount.toString() }
  })
  return { lineAmountsSatang, subtotalSatang: subtotal.toString() }
}
