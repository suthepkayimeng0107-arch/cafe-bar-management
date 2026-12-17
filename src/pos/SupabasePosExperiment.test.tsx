import type { SupabaseClient } from '@supabase/supabase-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SupabasePosExperiment from './SupabasePosExperiment'

afterEach(() => { cleanup(); vi.restoreAllMocks(); sessionStorage.clear() })

describe('POS Supabase ทดลอง', () => {
  it.each(['response error', 'network error'])('ห้ามเริ่มบิลใหม่เมื่อโหลดสต็อกหลังขายไม่ได้: %s', async failure => {
    const user = userEvent.setup()
    const branch = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    const product = { id: 'coffee', name: 'กาแฟทดลอง', price_satang: 7500, stock: 2 }
    let productReads = 0
    const client = {
      auth: { onAuthStateChange: (callback: (event: string, session: unknown) => void) => {
        queueMicrotask(() => callback('INITIAL_SESSION', { user: { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' } }))
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      } },
      from: (table: string) => ({ select: () => ({ eq: () => table === 'cafe_test_members'
        ? { limit: () => ({ maybeSingle: async () => ({ data: { branch_id: branch }, error: null }) }) }
        : { order: async () => {
          if (++productReads === 1) return { data: [product], error: null }
          if (failure === 'network error') throw new Error('offline')
          return { data: null, error: { message: 'unavailable' } }
        } } }) }),
      rpc: vi.fn().mockResolvedValue({ data: { totalSatang: 7500 }, error: null }),
    } as unknown as SupabaseClient
    render(<SupabasePosExperiment client={client} />)
    await user.click(await screen.findByRole('button', { name: 'เพิ่ม กาแฟทดลอง ใน Supabase ทดลอง' }))
    await user.click(screen.getByRole('button', { name: 'บันทึกบิล Supabase ทดลอง' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('บันทึกแล้ว แต่โหลดสต็อกล่าสุดไม่ได้')
    expect(screen.getByRole('status')).toHaveTextContent('75.00 บาท')
    expect(screen.getByRole('button', { name: 'เริ่มบิล Supabase ทดลองใหม่' })).toBeDisabled()
    expect(client.rpc).toHaveBeenCalledTimes(1)
  })
})
