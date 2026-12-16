import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import PosDatabaseWorkspace from './PosDatabaseWorkspace'

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })
describe('ประวัติบิลทดลอง', () => {
  it('แสดงยอดจากฐานข้อมูลเมื่อโหลดสำเร็จ', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.endsWith('/sales') ? { sales: [{ id: 'test-id', totalSatang: 7500, payment: 'cash', createdAt: '2026-01-01T00:00:00Z', items: [{ id: 'coffee', name: 'กาแฟตัวอย่าง', quantity: 1, unitPriceSatang: 7500 }] }] } : { items: [] } })))
    render(<PosDatabaseWorkspace />)
    expect(await screen.findByText('บิล test-id')).toBeInTheDocument()
    expect(screen.getByText('75.00 บาท')).toBeInTheDocument()
    expect(screen.getByText(/กาแฟตัวอย่าง × 1/)).toBeInTheDocument()
  })
  it('แจ้งเมื่อโหลดประวัติไม่สำเร็จ', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('/sales') ? { ok: false } : { ok: true, json: async () => ({ items: [] }) }))
    render(<PosDatabaseWorkspace />)
    expect(await screen.findByRole('alert')).toHaveTextContent('โหลดประวัติบิลทดลองไม่ได้')
  })
})
