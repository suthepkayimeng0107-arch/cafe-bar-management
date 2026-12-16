import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RecipeCalculator from './RecipeCalculator'

afterEach(cleanup)

describe('เครื่องมือทดลองคำนวณสูตร', () => {
  it('คำนวณทศนิยมและล้างผลเก่าเมื่อแก้ข้อมูล', async () => {
    const user = userEvent.setup()
    render(<RecipeCalculator />)
    await user.type(screen.getByLabelText('ปริมาณต่อเสิร์ฟ'), '150')
    await user.type(screen.getByLabelText('จำนวนเสิร์ฟ'), '2')
    await user.clear(screen.getByLabelText('อัตราแปลงหน่วย'))
    await user.type(screen.getByLabelText('อัตราแปลงหน่วย'), '0.001')
    await user.type(screen.getByLabelText('หน่วยของผลลัพธ์'), 'ลิตร')
    await user.click(screen.getByRole('button', { name: 'คำนวณ' }))
    expect(screen.getByRole('status')).toHaveTextContent('0.3 ลิตร')
    await user.type(screen.getByLabelText('จำนวนเสิร์ฟ'), '1')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('แสดงข้อผิดพลาดเมื่อจำนวนไม่ถูกต้องโดยไม่แสดงผลเก่า', async () => {
    const user = userEvent.setup()
    render(<RecipeCalculator />)
    await user.type(screen.getByLabelText('ปริมาณต่อเสิร์ฟ'), '-1')
    await user.type(screen.getByLabelText('จำนวนเสิร์ฟ'), '2')
    await user.type(screen.getByLabelText('หน่วยของผลลัพธ์'), 'กรัม')
    await user.click(screen.getByRole('button', { name: 'คำนวณ' }))
    expect(screen.getByRole('alert')).toHaveTextContent('มากกว่าศูนย์')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
