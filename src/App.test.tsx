import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

afterEach(cleanup)

describe('หน้าภาพรวม', () => {
  it('แสดงสถานะข้อมูลที่ยังไม่พร้อมโดยไม่แสดงยอดขายสมมติ', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ยินดีต้อนรับสู่ร้านของคุณ')
    expect(screen.getByText(/ยังไม่พร้อมบันทึกข้อมูลหรือใช้งานจริง/)).toBeInTheDocument()
    expect(screen.getAllByLabelText('ยังไม่มีข้อมูล')).toHaveLength(4)
    expect(screen.getByText('ยังไม่มีข้อมูลยอดขาย')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'เข้าสู่ระบบ' })).toBeInTheDocument()
  })

  it('เปลี่ยนโหมดสีได้ด้วยปุ่ม', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    const toggle = screen.getByRole('button', { name: 'โหมดมืด' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('.app-shell')).toHaveClass('theme-dark')
  })
})
