/** Decimal inputs are strings so quantities never pass through binary floating point. */
type ExactDecimal = { coefficient: bigint; scale: number }

function parsePositiveDecimal(value: string): ExactDecimal {
  // Limit input length to avoid unbounded integer allocation from untrusted input.
  if (value.length > 100 || !/^\d+(?:\.\d+)?$/.test(value)) {
    throw new Error('ปริมาณต้องเป็นเลขทศนิยมบวก')
  }
  const [whole, fraction = ''] = value.split('.')
  const coefficient = BigInt(whole + fraction)
  if (coefficient === 0n) throw new Error('ปริมาณต้องมากกว่าศูนย์')
  return { coefficient, scale: fraction.length }
}

function formatDecimal({ coefficient, scale }: ExactDecimal): string {
  if (scale === 0) return coefficient.toString()
  const digits = coefficient.toString().padStart(scale + 1, '0')
  const whole = digits.slice(0, -scale)
  const fraction = digits.slice(-scale).replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole
}

/** Multiply recipe quantity, servings, and a configured unit conversion factor exactly.
 * The caller supplies the conversion factor; unit compatibility and rounding policy
 * must be validated by the eventual server-side domain workflow.
 */
export function calculateRequiredQuantity(
  quantityPerServing: string,
  servings: string,
  conversionFactor: string,
): string {
  const values = [quantityPerServing, servings, conversionFactor].map(parsePositiveDecimal)
  return formatDecimal(values.reduce((product, value) => ({
    coefficient: product.coefficient * value.coefficient,
    scale: product.scale + value.scale,
  }), { coefficient: 1n, scale: 0 }))
}

export type IngredientRequirement = { ingredientId: string; unitId: string; quantity: string }
export type StockBalance = { ingredientId: string; unitId: string; quantity: string }
export type StockIssue = {
  ingredientId: string
  unitId: string
  required: string
  available: string | null
  reason: 'missing-balance' | 'insufficient'
}

function parseNonNegativeDecimal(value: string): ExactDecimal {
  // Calculated products can be up to three 100-character input values.
  if (value.length > 320 || !/^\d+(?:\.\d+)?$/.test(value)) {
    throw new Error('ปริมาณสต็อกต้องเป็นเลขทศนิยมไม่ติดลบ')
  }
  const [whole, fraction = ''] = value.split('.')
  return { coefficient: BigInt(whole + fraction), scale: fraction.length }
}

function align(value: ExactDecimal, scale: number): bigint {
  return value.coefficient * 10n ** BigInt(scale - value.scale)
}

/** A preliminary calculation only: callers must validate units, authorize the user,
 * and repeat the check inside the same locked server transaction as the sale.
 * Missing balances fail closed. No stock is reserved or changed here.
 */
export function findStockIssues(requirements: IngredientRequirement[], balances: StockBalance[]): StockIssue[] {
  if (requirements.length === 0) throw new Error('ต้องมีรายการวัตถุดิบอย่างน้อยหนึ่งรายการ')
  const required = new Map<string, { unitId: string; quantity: ExactDecimal }>()
  for (const item of requirements) {
    if (!item.ingredientId.trim() || !item.unitId.trim()) throw new Error('ต้องระบุวัตถุดิบและหน่วย')
    const quantity = parseNonNegativeDecimal(item.quantity)
    if (quantity.coefficient === 0n) throw new Error('ปริมาณที่ต้องการต้องมากกว่าศูนย์')
    const previous = required.get(item.ingredientId)
    if (previous && previous.unitId !== item.unitId) throw new Error('หน่วยของวัตถุดิบไม่ตรงกัน')
    const scale = Math.max(previous?.quantity.scale ?? 0, quantity.scale)
    required.set(item.ingredientId, { unitId: item.unitId, quantity: {
      coefficient: (previous ? align(previous.quantity, scale) : 0n) + align(quantity, scale), scale,
    } })
  }
  const stock = new Map<string, { unitId: string; quantity: ExactDecimal }>()
  for (const item of balances) {
    if (!item.ingredientId.trim() || !item.unitId.trim() || stock.has(item.ingredientId)) {
      throw new Error('ข้อมูลสต็อกซ้ำหรือไม่ครบ')
    }
    stock.set(item.ingredientId, { unitId: item.unitId, quantity: parseNonNegativeDecimal(item.quantity) })
  }
  const issues: StockIssue[] = []
  for (const [ingredientId, item] of required) {
    const balance = stock.get(ingredientId)
    if (!balance) {
      issues.push({ ingredientId, unitId: item.unitId, required: formatDecimal(item.quantity), available: null, reason: 'missing-balance' })
      continue
    }
    if (balance.unitId !== item.unitId) throw new Error('หน่วยของสต็อกไม่ตรงกัน')
    const scale = Math.max(item.quantity.scale, balance.quantity.scale)
    if (align(item.quantity, scale) > align(balance.quantity, scale)) {
      issues.push({ ingredientId, unitId: item.unitId, required: formatDecimal(item.quantity), available: formatDecimal(balance.quantity), reason: 'insufficient' })
    }
  }
  return issues
}
