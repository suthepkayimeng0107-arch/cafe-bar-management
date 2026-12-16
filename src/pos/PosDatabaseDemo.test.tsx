import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PosDatabaseDemo from './PosDatabaseDemo'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('POS ฐานข้อมูลทดลอง', () => {
  it('ส่งบิลและแสดงยอดที่เซิร์ฟเวอร์ตอบกลับ', async () => {
    const user = userEvent.setup()
    const menu = { items: [{ id: 'coffee', name: 'กาแฟตัวอย่าง', priceSatang: 7500, stock: 3 }] }
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => menu }).mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ totalSatang: 7500 }) }).mockResolvedValueOnce({ ok: true, json: async () => menu })
    vi.stubGlobal('fetch', fetchMock)
    render(<PosDatabaseDemo />)
    await user.click(await screen.findByRole('button', { name: 'เพิ่ม กาแฟตัวอย่าง ลงบิลฐานข้อมูล' }))
    await user.click(screen.getByRole('button', { name: 'บันทึกบิลทดลอง' }))
    expect(await screen.findByRole('status')).toHaveTextContent('75.00 บาท')
    const posted = JSON.parse(fetchMock.mock.calls[1][1].body)
    expect(posted.items).toEqual([{ id: 'coffee', quantity: 1 }])
    expect(posted.payment).toBe('cash')
  })
  it('เมื่อเครือข่ายขัดข้อง ลองซ้ำด้วยรหัสและข้อมูลบิลเดิม', async () => {
    const user = userEvent.setup()
    const menu = { items: [{ id: 'coffee', name: 'กาแฟตัวอย่าง', priceSatang: 7500, stock: 3 }] }
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => menu }).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ totalSatang: 7500 }) }).mockResolvedValueOnce({ ok: true, json: async () => menu })
    vi.stubGlobal('fetch', fetchMock)
    render(<PosDatabaseDemo />)
    await user.click(await screen.findByRole('button', { name: 'เพิ่ม กาแฟตัวอย่าง ลงบิลฐานข้อมูล' }))
    await user.click(screen.getByRole('button', { name: 'บันทึกบิลทดลอง' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('ใช้รหัสบิลเดิม')
    expect(screen.getByRole('button', { name: 'เพิ่ม กาแฟตัวอย่าง ลงบิลฐานข้อมูล' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'ลองบันทึกบิลเดิมอีกครั้ง' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('75.00 บาท'))
    expect(fetchMock.mock.calls[1][1].body).toEqual(fetchMock.mock.calls[2][1].body)
  })
})
