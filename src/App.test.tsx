import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('หน้าเริ่มต้น', () => {
  it('แสดงสถานะว่าแอปยังไม่พร้อมใช้งานจริง', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('พื้นที่สำหรับบริหารร้านของคุณ')
    expect(screen.getByText(/ยังไม่พร้อมบันทึกข้อมูลหรือใช้งานจริง/)).toBeInTheDocument()
    expect(screen.getByRole('list').children).toHaveLength(3)
  })
})
