import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearSupabasePending, readSupabasePending, saveSupabasePending } from './supabase-pending'

const branch = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const user = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const request = { p_branch: branch, p_request: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', p_payment: 'cash' as const, p_items: { coffee: 1 } }
afterEach(() => { vi.restoreAllMocks(); sessionStorage.clear() })

describe('บิล Supabase สังเคราะห์ที่รอคำตอบ', () => {
  it('กู้บิลเดิมหลังรีเฟรชเฉพาะบัญชีและสาขาเดิม', () => {
    expect(saveSupabasePending(user, request)).toBe(true)
    expect(readSupabasePending(user, branch)).toEqual({ pending: request, blocked: false })
    expect(readSupabasePending('dddddddd-dddd-4ddd-8ddd-dddddddddddd', branch).blocked).toBe(true)
    expect(readSupabasePending(user, 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee').blocked).toBe(true)
    expect(clearSupabasePending()).toBe(true)
    expect(readSupabasePending(user, branch)).toEqual({ pending: null, blocked: false })
  })
  it('ปิดกั้นเมื่อข้อมูลที่เก็บผิดรูปแบบหรือไม่สามารถเข้าถึง storage', () => {
    sessionStorage.setItem('cafe-supabase-synthetic-pending-v1', '{bad')
    expect(readSupabasePending(user, branch).blocked).toBe(true)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    expect(saveSupabasePending(user, request)).toBe(false)
  })
})
