import { describe, expect, it } from 'vitest'
import { createConfiguredClient } from './client'

describe('การตั้งค่า Supabase client', () => {
  it('ไม่สร้าง client เมื่อยังไม่มี URL หรือ public key', () => {
    expect(createConfiguredClient()).toBeNull()
    expect(createConfiguredClient('https://example.supabase.co', '  ')).toBeNull()
    expect(createConfiguredClient(' ', 'public-key')).toBeNull()
  })

  it('ไม่ทำให้หน้าแอปล่มเมื่อ URL ไม่ถูกต้อง', () => {
    expect(createConfiguredClient('not-a-valid-url', 'public-key')).toBeNull()
    expect(createConfiguredClient('file:///tmp/test', 'public-key')).toBeNull()
  })

  it('สร้าง client จาก URL และ public key ที่กำหนด', () => {
    expect(createConfiguredClient(' https://example.supabase.co ', ' public-key ')).not.toBeNull()
  })
})
