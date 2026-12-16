import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PosSimulation from './PosSimulation'

afterEach(cleanup)
describe('POS จำลอง', () => {
  it('เลือกสินค้า ชำระจำลอง และหักสต็อกจำลองเพียงครั้งเดียว', async () => {
    const user = userEvent.setup()
    render(<PosSimulation />)
    expect(screen.getByText(/ข้อมูลจำลองเท่านั้น/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระจำลอง' }))
    expect(screen.getByRole('alert')).toHaveTextContent('กรุณาเลือกสินค้า')
    await user.click(screen.getByRole('button', { name: 'เพิ่ม กาแฟตัวอย่าง' }))
    await user.click(screen.getByRole('button', { name: 'เพิ่ม กาแฟตัวอย่าง' }))
    expect(screen.getByText('150.00 บาท')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('วิธีชำระจำลอง'), 'transfer')
    await user.click(screen.getByRole('button', { name: 'ยืนยันการชำระจำลอง' }))
    expect(screen.getByRole('status')).toHaveTextContent('150.00 บาท · เงินโอนจำลอง')
    expect(screen.getByText(/เหลือจำลอง 1 ชิ้น/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'เริ่มบิลตัวอย่างใหม่' }))
    await user.click(screen.getByRole('button', { name: 'เพิ่ม กาแฟตัวอย่าง' }))
    await user.click(screen.getByRole('button', { name: 'เพิ่ม กาแฟตัวอย่าง' }))
    expect(screen.getByRole('alert')).toHaveTextContent('ไม่เพียงพอ')
  })
})
