/** Local test-only data. Never store real identities, payments or store data here. */
export type SupabasePending = { p_branch: string; p_request: string; p_payment: 'cash'; p_items: Record<string, number> }
const key = 'cafe-supabase-synthetic-pending-v1'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const requestUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function readSupabasePending(userId: string, branchId: string): { pending: SupabasePending | null; blocked: boolean } {
  try {
    const raw = sessionStorage.getItem(key)
    if (raw === null) return { pending: null, blocked: false }
    const stored = JSON.parse(raw) as { userId?: unknown; request?: SupabasePending }
    const request = stored?.request
    if (stored?.userId !== userId || !request || request.p_branch !== branchId || !uuid.test(request.p_branch) || !requestUuid.test(request.p_request) || request.p_payment !== 'cash' || !request.p_items || typeof request.p_items !== 'object' || Array.isArray(request.p_items)) return { pending: null, blocked: true }
    const entries = Object.entries(request.p_items)
    if (!entries.length || entries.length > 20 || entries.some(([id, qty]) => !/^[a-z]{1,30}$/.test(id) || !Number.isInteger(qty) || qty < 1 || qty > 100)) return { pending: null, blocked: true }
    return { pending: { p_branch: request.p_branch, p_request: request.p_request, p_payment: 'cash', p_items: Object.fromEntries(entries) }, blocked: false }
  } catch { return { pending: null, blocked: true } }
}
export function saveSupabasePending(userId: string, request: SupabasePending): boolean {
  try { sessionStorage.setItem(key, JSON.stringify({ userId, request })); return true } catch { return false }
}
export function clearSupabasePending(): boolean {
  try { sessionStorage.removeItem(key); return true } catch { return false }
}
