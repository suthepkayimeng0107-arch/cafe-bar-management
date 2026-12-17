import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import pg from 'pg'
const url = 'http://127.0.0.1:55434/api/demo'
const menu = async () => (await fetch(`${url}/menu`)).json()
const post = async body => { const response = await fetch(`${url}/sales`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: response.status, body: await response.json() } }
assert.deepEqual((await (await fetch(`${url}/sales`)).json()).sales, [])
const payload = { id: randomUUID(), payment: 'cash', items: [{ id: 'coffee', quantity: 1 }] }
assert.equal((await post(payload)).body.totalSatang, 7500)
assert.equal((await post(payload)).body.replayed, true)
assert.equal((await post({ ...payload, items: [{ id: 'coffee', quantity: 2 }] })).status, 409)
const [one, two] = await Promise.all([post({ id: randomUUID(), payment: 'cash', items: [{ id: 'coffee', quantity: 2 }] }), post({ id: randomUUID(), payment: 'cash', items: [{ id: 'coffee', quantity: 2 }] })])
assert.deepEqual([one.status, two.status].sort(), [200, 409])
assert.equal((await menu()).items.find(item => item.id === 'coffee').stock, 0)
const failed = await post({ id: randomUUID(), payment: 'cash', items: [{ id: 'coffee', quantity: 1 }, { id: 'tea', quantity: 1 }] })
assert.equal(failed.status, 409)
assert.equal((await menu()).items.find(item => item.id === 'tea').stock, 2)
assert.equal((await post({ id: randomUUID(), payment: 'cash', items: [{ id: 'coffee', quantity: -1 }] })).status, 400)
const retry = { id: randomUUID(), payment: 'transfer', items: [{ id: 'tea', quantity: 1 }] }
const same = await Promise.all([post(retry), post(retry)])
assert.deepEqual(same.map(x => x.status), [200, 200])
assert.deepEqual(same.map(x => x.body.replayed).sort(), [false, true])
assert.equal((await menu()).items.find(x => x.id === 'tea').stock, 1)
const history = (await (await fetch(`${url}/sales`)).json()).sales
assert.equal(history.length, 3)
assert.equal(history.filter(sale => sale.id === retry.id).length, 1)
assert.equal(history.find(sale => sale.id === payload.id).totalSatang, 7500)
assert.deepEqual(history.find(sale => sale.id === payload.id).items, [{ id: 'coffee', name: 'กาแฟตัวอย่าง', quantity: 1, unitPriceSatang: 7500 }])
const pool = new pg.Pool({ host: '127.0.0.1', port: 55432, user: 'postgres', database: 'cafe_pos_demo' })
try { await pool.query("UPDATE cafe_demo.demo_items SET name='เปลี่ยนชื่อทดลอง', price_satang=9999 WHERE id='coffee'") } finally { await pool.end() }
const updatedHistory = (await (await fetch(`${url}/sales`)).json()).sales
assert.deepEqual(updatedHistory.find(sale => sale.id === payload.id).items, [{ id: 'coffee', name: 'กาแฟตัวอย่าง', quantity: 1, unitPriceSatang: 7500 }])
assert.ok(history.every(sale => Number.isFinite(Date.parse(sale.createdAt))))
console.log('POS database API: idempotency, conflict, overselling, rollback and validation passed')
