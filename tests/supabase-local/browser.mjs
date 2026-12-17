import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const credentials = JSON.parse(await readFile(process.env.CAFE_TEST_CREDENTIALS, 'utf8'))
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto('http://127.0.0.1:55434/', { waitUntil: 'domcontentloaded' })
  await page.getByLabel('อีเมล').fill(credentials.email)
  await page.getByLabel('รหัสผ่าน').fill(credentials.password)
  await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click()
  await page.getByText('เข้าสู่ระบบแล้ว', { exact: true }).waitFor()
  await page.getByRole('heading', { name: 'ทดลอง POS กับ Supabase local' }).waitFor()
  await page.getByRole('button', { name: 'เพิ่ม กาแฟทดสอบ Supabase ใน Supabase ทดลอง' }).click()
  await page.getByRole('button', { name: 'เพิ่ม กาแฟทดสอบ Supabase ใน Supabase ทดลอง' }).click()
  await page.getByRole('button', { name: 'ลด กาแฟทดสอบ Supabase ใน Supabase ทดลอง' }).click()
  await page.getByText('กาแฟทดสอบ Supabase · 75.00 บาท · เหลือ 2 · เลือก 1').waitFor()
  // Server commits but response is lost; refresh and retry must keep the same request id.
  await page.route('**/rest/v1/rpc/cafe_test_checkout', async route => {
    await route.fetch()
    await route.abort()
  }, { times: 1 })
  await page.getByRole('button', { name: 'บันทึกบิล Supabase ทดลอง' }).click()
  await page.getByRole('alert').filter({ hasText: 'ลองใหม่ด้วยรหัสเดิม' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'ลด กาแฟทดสอบ Supabase ใน Supabase ทดลอง' }).isDisabled(), true)
  await page.reload()
  await page.getByRole('button', { name: 'ลองบิล Supabase เดิมอีกครั้ง' }).click()
  await page.getByRole('status').filter({ hasText: 'บันทึกบิล Supabase ทดลองแล้ว 75.00 บาท' }).waitFor()
  await page.getByRole('button', { name: 'เริ่มบิล Supabase ทดลองใหม่' }).click()
  await page.getByText('กาแฟทดสอบ Supabase · 75.00 บาท · เหลือ 1 · เลือก 0').waitFor()
  await page.getByRole('button', { name: 'เพิ่ม กาแฟทดสอบ Supabase ใน Supabase ทดลอง' }).click()
  await page.getByRole('button', { name: 'บันทึกบิล Supabase ทดลอง' }).click()
  await page.getByRole('status').filter({ hasText: 'บันทึกบิล Supabase ทดลองแล้ว 75.00 บาท' }).waitFor()
  await page.reload()
  await page.getByText('กาแฟทดสอบ Supabase · 75.00 บาท · เหลือ 0 · เลือก 0').waitFor()
  const content = await page.getByRole('heading', { name: 'ทดลอง POS กับ Supabase local' }).count()
  assert.equal(content, 1)
  await page.getByRole('button', { name: 'ออกจากระบบ', exact: true }).click()
  await page.getByText('เข้าสู่ระบบด้วยบัญชีทดลองเพื่อเริ่ม').waitFor()
} finally { await browser.close() }
