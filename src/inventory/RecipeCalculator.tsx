import { useState, type FormEvent } from 'react'
import { calculateRequiredQuantity } from './quantity'

type Fields = { amount: string; servings: string; factor: string; unit: string }
const initialFields: Fields = { amount: '', servings: '', factor: '1', unit: '' }

export default function RecipeCalculator() {
  const [fields, setFields] = useState<Fields>(initialFields)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState('')

  function updateField(key: keyof Fields, value: string) {
    setFields(current => ({ ...current, [key]: value }))
    setResult(null)
    setError('')
  }

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResult(null)
    setError('')
    if (!fields.unit.trim()) { setError('กรุณาระบุหน่วยของผลลัพธ์'); return }
    try {
      setResult(calculateRequiredQuantity(fields.amount.trim(), fields.servings.trim(), fields.factor.trim()))
    } catch {
      setError('กรุณากรอกปริมาณ จำนวนเสิร์ฟ และอัตราแปลงเป็นเลขทศนิยมที่มากกว่าศูนย์ เช่น 0.5')
    }
  }

  return <section className="panel calculator" aria-labelledby="recipe-calculator-title">
    <p className="eyebrow">RECIPE PLANNING</p>
    <h2 id="recipe-calculator-title">ทดลองคำนวณปริมาณวัตถุดิบ</h2>
    <p className="calculator-intro">คำนวณวัตถุดิบหนึ่งรายการจากปริมาณต่อเสิร์ฟ จำนวนเสิร์ฟ และอัตราแปลงหน่วย</p>
    <p className="calculator-notice">เครื่องมือทดลอง: ไม่บันทึกสูตร ไม่ตรวจหรือตัดสต็อก และผลลัพธ์จะหายเมื่อรีเฟรชหน้า</p>
    <form onSubmit={calculate} noValidate className="calculator-form">
      <label>ปริมาณต่อเสิร์ฟ<input type="text" inputMode="decimal" value={fields.amount} onChange={e => updateField('amount', e.target.value)} autoComplete="off" placeholder="เช่น 150" /></label>
      <label>จำนวนเสิร์ฟ<input type="text" inputMode="decimal" value={fields.servings} onChange={e => updateField('servings', e.target.value)} autoComplete="off" placeholder="เช่น 2" /></label>
      <label>อัตราแปลงหน่วย<input type="text" inputMode="decimal" value={fields.factor} onChange={e => updateField('factor', e.target.value)} autoComplete="off" aria-describedby="conversion-help" /></label>
      <label>หน่วยของผลลัพธ์<input type="text" value={fields.unit} onChange={e => updateField('unit', e.target.value)} maxLength={40} placeholder="เช่น ลิตร" /></label>
      <p id="conversion-help" className="calculator-help">ตัวอย่าง: ถ้าปริมาณต่อเสิร์ฟเป็นมิลลิลิตร และต้องการผลเป็นลิตร ให้ใช้อัตรา 0.001 หากใช้หน่วยเดียวกันให้ใส่ 1 โปรดตรวจหน่วยและอัตราแปลงก่อนใช้งาน</p>
      <button type="submit" className="calculator-button">คำนวณ</button>
    </form>
    {error && <p role="alert" className="calculator-error">{error}</p>}
    {result !== null && <p role="status" className="calculator-result">ปริมาณที่ต้องใช้: <strong>{result} {fields.unit.trim()}</strong></p>}
  </section>
}
