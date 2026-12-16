import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SupabaseClient } from '@supabase/supabase-js'
import AuthPanel from './AuthPanel'

afterEach(cleanup)

describe('การเข้าสู่ระบบ', () => {
  it('แจ้งเมื่อยังไม่ตั้งค่าบริการ', () => {
    render(<AuthPanel client={null} />)
    expect(screen.getByText('ยังไม่ได้ตั้งค่าการเชื่อมต่อสำหรับการพัฒนา')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'เข้าสู่ระบบ' })).not.toBeInTheDocument()
  })

  it('ส่งข้อมูลเข้าสู่ระบบและแสดงข้อผิดพลาดโดยไม่แสดงข้อความภายในจากบริการ', async () => {
    const user = userEvent.setup()
    const signInWithPassword = vi.fn().mockResolvedValue({ error: { message: 'internal detail' } })
    const unsubscribe = vi.fn()
    const client = { auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe } } }),
      signInWithPassword,
    } } as unknown as SupabaseClient
    const { unmount } = render(<AuthPanel client={client} />)
    await user.type(await screen.findByLabelText('อีเมล'), 'test@example.com')
    await user.type(screen.getByLabelText('รหัสผ่าน'), 'test-password')
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))
    expect(signInWithPassword).toHaveBeenCalledWith({ email: 'test@example.com', password: 'test-password' })
    expect(await screen.findByRole('alert')).toHaveTextContent('เข้าสู่ระบบไม่สำเร็จ')
    expect(screen.queryByText('internal detail')).not.toBeInTheDocument()
    unmount()
    expect(unsubscribe).toHaveBeenCalled()
  })
})
