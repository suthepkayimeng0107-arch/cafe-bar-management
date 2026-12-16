// Local synthetic-data experiment only. Never expose this server or use real data.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import pg from 'pg'

if (process.env.CAFE_POS_SYNTHETIC_ONLY !== 'yes') throw new Error('Synthetic demo only: set CAFE_POS_SYNTHETIC_ONLY=yes')
const pool = new pg.Pool({ host: '127.0.0.1', port: 55432, user: 'postgres', database: 'cafe_pos_demo' })
await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
const send = (res, code, data) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)) }
const invalid = message => Object.assign(new Error(message), { status: 400 })
async function checkout(body) {
  if (!body || typeof body !== 'object' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id) || !['cash', 'transfer'].includes(body.payment) || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) throw invalid('ข้อมูลบิลไม่ถูกต้อง')
  const seen = new Set()
  const items = body.items.map(item => {
    if (!item || typeof item.id !== 'string' || !/^[a-z]{1,30}$/.test(item.id) || seen.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) throw invalid('รายการสินค้าไม่ถูกต้อง')
    seen.add(item.id); return { id: item.id, quantity: item.quantity }
  }).sort((a, b) => a.id.localeCompare(b.id))
  const payload = { payment: body.payment, items }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const inserted = await client.query('INSERT INTO cafe_demo.demo_sales (id,payload,payment) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id', [body.id, payload, body.payment])
    if (!inserted.rowCount) {
      const existing = await client.query('SELECT payload = $2::jsonb AS matches, total_satang FROM cafe_demo.demo_sales WHERE id=$1', [body.id, payload])
      if (!existing.rows[0].matches) throw Object.assign(new Error('รหัสบิลซ้ำกับข้อมูลที่ต่างกัน'), { status: 409 })
      await client.query('COMMIT')
      return { id: body.id, totalSatang: existing.rows[0].total_satang, replayed: true }
    }
    let total = 0
    for (const item of items) {
      const updated = await client.query('UPDATE cafe_demo.demo_items SET stock=stock-$1 WHERE id=$2 AND stock >= $1 RETURNING price_satang, name', [item.quantity, item.id])
      if (!updated.rowCount) throw Object.assign(new Error('สินค้าตัวอย่างไม่เพียงพอหรือไม่พบสินค้า'), { status: 409 })
      const price = updated.rows[0].price_satang
      total += price * item.quantity
      await client.query('INSERT INTO cafe_demo.demo_sale_lines (sale_id,item_id,quantity,price_satang,item_name) VALUES ($1,$2,$3,$4,$5)', [body.id, item.id, item.quantity, price, updated.rows[0].name])
    }
    await client.query('UPDATE cafe_demo.demo_sales SET total_satang=$1 WHERE id=$2', [total, body.id])
    await client.query('COMMIT')
    return { id: body.id, totalSatang: total, replayed: false }
  } catch (error) { await client.query('ROLLBACK'); throw error }
  finally { client.release() }
}
const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/api/demo/menu') {
      const result = await pool.query('SELECT id,name,price_satang AS "priceSatang",stock FROM cafe_demo.demo_items ORDER BY id')
      return send(res, 200, { items: result.rows })
    }
    if (req.method === 'GET' && req.url === '/api/demo/sales') {
      const result = await pool.query(`SELECT sales.id, sales.total_satang AS "totalSatang", sales.payment, sales.created_at AS "createdAt", COALESCE((SELECT json_agg(json_build_object('id', lines.item_id, 'name', lines.item_name, 'quantity', lines.quantity, 'unitPriceSatang', lines.price_satang) ORDER BY lines.item_id) FROM cafe_demo.demo_sale_lines AS lines WHERE lines.sale_id = sales.id), '[]'::json) AS items FROM cafe_demo.demo_sales AS sales ORDER BY sales.created_at DESC, sales.id DESC LIMIT 20`)
      return send(res, 200, { sales: result.rows })
    }
    if (req.method === 'POST' && req.url === '/api/demo/sales') {
      let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > 8192) throw invalid('ข้อมูลมากเกินไป') }
      let body; try { body = JSON.parse(raw) } catch { throw invalid('ข้อมูล JSON ไม่ถูกต้อง') }
      return send(res, 200, await checkout(body))
    }
    return send(res, 404, { error: 'ไม่พบรายการ' })
  } catch (error) { return send(res, error.status || 500, { error: error.status ? error.message : 'ระบบทดลองมีข้อผิดพลาด' }) }
})
server.listen(55433, '127.0.0.1', () => console.log('Synthetic demo API ready on local port 55433'))
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.close(() => { void pool.end().then(() => process.exit(0)) }))
