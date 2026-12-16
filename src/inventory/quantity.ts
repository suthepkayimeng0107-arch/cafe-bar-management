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
