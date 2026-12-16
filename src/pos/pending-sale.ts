export type PendingSale = { id: string; payment: 'cash' | 'transfer'; items: { id: string; quantity: number }[] }
const storageKey = 'cafe-pos-synthetic-pending-v1'

/** Only synthetic demo data belongs here. Storage failures must block submission. */
export function readPendingSale(): { sale: PendingSale | null; error: boolean } {
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (raw === null) return { sale: null, error: false }
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object') return { sale: null, error: true }
    const sale = value as PendingSale
    if (typeof sale.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sale.id) || !['cash', 'transfer'].includes(sale.payment) || !Array.isArray(sale.items) || sale.items.length < 1 || sale.items.length > 20) return { sale: null, error: true }
    const ids = new Set<string>()
    for (const item of sale.items) {
      if (!item || typeof item.id !== 'string' || !/^[a-z]{1,30}$/.test(item.id) || ids.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) return { sale: null, error: true }
      ids.add(item.id)
    }
    return { sale: { id: sale.id, payment: sale.payment, items: sale.items.map(({ id, quantity }) => ({ id, quantity })) }, error: false }
  } catch { return { sale: null, error: true } }
}
export function savePendingSale(sale: PendingSale): boolean {
  try { sessionStorage.setItem(storageKey, JSON.stringify(sale)); return true } catch { return false }
}
export function clearPendingSale(): boolean {
  try { sessionStorage.removeItem(storageKey); return true } catch { return false }
}
