import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined
const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto('http://127.0.0.1:55434/', { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { name: 'ทดลอง POS กับฐานข้อมูล' }).waitFor()
  const before = await page.evaluate(async () => ({ menu: await (await fetch('/api/demo/menu')).json(), history: await (await fetch('/api/demo/sales')).json() }))
  const previousStock = before.menu.items.find(item => item.id === 'tea').stock
  assert.ok(previousStock >= 1)
  await page.getByRole('button', { name: 'เพิ่ม ชาตัวอย่าง ลงบิลฐานข้อมูล' }).click()
  // The server commits, but the browser never receives the response.
  await page.route('**/api/demo/sales', async route => {
    if (route.request().method() === 'POST') { await route.fetch(); await route.abort() }
    else await route.continue()
  }, { times: 1 })
  await page.getByRole('button', { name: 'บันทึกบิลทดลอง', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'ใช้รหัสบิลเดิม' }).waitFor()
  await page.reload()
  await page.getByRole('button', { name: 'ลองบันทึกบิลเดิมอีกครั้ง' }).click()
  await page.getByRole('status').filter({ hasText: 'บันทึกบิลทดลองแล้ว 60.00 บาท' }).waitFor()
  const latestDetails = page.locator('details').first()
  await latestDetails.locator('summary').click()
  await latestDetails.getByText('ชาตัวอย่าง × 1 · 60.00 บาท/ชิ้น', { exact: true }).waitFor()
  const after = await page.evaluate(async () => ({ menu: await (await fetch('/api/demo/menu')).json(), history: await (await fetch('/api/demo/sales')).json() }))
  assert.equal(after.menu.items.find(item => item.id === 'tea').stock, previousStock - 1)
  assert.equal(after.history.sales.length, before.history.sales.length + 1)
  console.log('Browser test passed: lost response, reload, retry, one sale, stock and history')
} finally { await browser.close() }
