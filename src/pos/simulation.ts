import { calculateBillSubtotal } from './bill-subtotal'

export const DEMO_MENU = [
  { id: 'coffee', name: 'กาแฟตัวอย่าง', priceSatang: '7500', initialStock: 3 },
  { id: 'tea', name: 'ชาตัวอย่าง', priceSatang: '6000', initialStock: 2 },
] as const
export type DemoId = typeof DEMO_MENU[number]['id']
type DemoPayment = 'cash' | 'transfer'
export type DemoState = {
  stock: Record<DemoId, number>
  cart: Record<DemoId, number>
  receipt: { totalSatang: string; payment: DemoPayment } | null
  message: string
}
export type DemoAction = { type: 'add'; id: DemoId } | { type: 'remove'; id: DemoId } | { type: 'checkout'; payment: DemoPayment } | { type: 'new-sale' }
export function initialDemoState(): DemoState {
  return { stock: { coffee: 3, tea: 2 }, cart: { coffee: 0, tea: 0 }, receipt: null, message: '' }
}
export function formatSatang(value: string): string {
  const amount = BigInt(value)
  return `${amount / 100n}.${(amount % 100n).toString().padStart(2, '0')}`
}
export function demoSubtotal(state: DemoState): string {
  const lines = DEMO_MENU.filter(item => state.cart[item.id] > 0).map(item => ({ id: item.id, quantity: String(state.cart[item.id]), unitPriceSatang: item.priceSatang }))
  return lines.length ? calculateBillSubtotal(lines).subtotalSatang : '0'
}
/** Single-browser simulation only: not a stock reservation, payment or server transaction. */
export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  if (action.type === 'new-sale') return { ...state, receipt: null, cart: { coffee: 0, tea: 0 }, message: '' }
  if (state.receipt) return state
  if (action.type === 'add') {
    if (state.cart[action.id] >= state.stock[action.id]) return { ...state, message: 'สินค้าตัวอย่างไม่เพียงพอ' }
    return { ...state, cart: { ...state.cart, [action.id]: state.cart[action.id] + 1 }, message: '' }
  }
  if (action.type === 'remove') return { ...state, cart: { ...state.cart, [action.id]: Math.max(0, state.cart[action.id] - 1) }, message: '' }
  if (!DEMO_MENU.some(item => state.cart[item.id] > 0)) return { ...state, message: 'กรุณาเลือกสินค้าตัวอย่างก่อน' }
  if (DEMO_MENU.some(item => state.cart[item.id] > state.stock[item.id])) return { ...state, message: 'สินค้าตัวอย่างไม่เพียงพอ' }
  return {
    ...state,
    stock: { coffee: state.stock.coffee - state.cart.coffee, tea: state.stock.tea - state.cart.tea },
    receipt: { totalSatang: demoSubtotal(state), payment: action.payment },
    message: '',
  }
}
