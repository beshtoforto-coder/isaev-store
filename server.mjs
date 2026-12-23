import http from 'node:http'
import { readFileSync, mkdirSync, createReadStream, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve, extname, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { boxes, promos, seller, wholesale, policies } from './config.mjs'
import { loadEnvFile, notifyOrderTelegram } from './telegram.mjs'

const root = fileURLToPath(new URL('.', import.meta.url)),
  base = resolve(root, 'public')
loadEnvFile(root)
const catalog = JSON.parse(readFileSync(resolve(base, 'catalog.json')))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
}
const libs = ['/three.module.js', '/three.core.min.js', '/latin.woff2', '/cyrillic.woff2']

function check(test, msg = 'Проверьте заполнение формы') {
  if (!test) throw Object.assign(new Error(msg), { status: 400 })
}
const count = (n) => Number.isSafeInteger(n) && n >= 1 && n <= 999
const item = (i) => Number.isInteger(i) && i >= 0 && i < catalog.length
function price(body) {
  check(Array.isArray(body.lines) && body.lines.length > 0 && body.lines.length <= 100, 'Проверьте корзину')
  const lines = body.lines.map(({ ids, qty }) => {
    check(
      count(qty) &&
        Array.isArray(ids) &&
        (ids.length === 1 || Object.hasOwn(boxes, ids.length)) &&
        ids.every(item),
      'Проверьте состав заказа',
    )
    const unit = Math.round(
      (ids.reduce((v, i) => v + catalog[i].price, 0) * (100 - (boxes[ids.length] || 0))) / 100,
    )
    return { ids, qty, unit }
  })
  let promo = String(body.promo || '')
    .trim()
    .toUpperCase()
  check(!promo || Object.hasOwn(promos, promo), 'Промокод не найден')
  return {
    lines,
    promo,
    discount: promos[promo] || 0,
    total: Math.round((lines.reduce((v, l) => v + l.unit * l.qty, 0) * (100 - (promos[promo] || 0))) / 100),
  }
}
function validate(kind, d) {
  check(d && typeof d === 'object')
  const str = (key, min = 1, max = 120) => {
    const val = d[key] ?? ''
    check(typeof val === 'string' && val.trim().length >= min && val.length <= max)
    return val.trim()
  }
  const name = str('name', 2, 80)
  if (kind === 'reviews') {
    check(item(d.product) && Number.isInteger(d.rating) && d.rating >= 1 && d.rating <= 5)
    return { name, product: d.product, rating: d.rating, text: str('text', 5, 800) }
  }
  const contact = {
    name,
    phone: str('phone', 10, 24),
    email: str('email', 5, 160),
    city: str('city', 2),
    comment: str('comment', 0, 800),
  }
  check(
    /^[+0-9() .-]+$/.test(contact.phone) && /^\d{10,15}$/.test(contact.phone.replace(/\D/g, '')),
    'Проверьте телефон',
  )
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email), 'Проверьте почту')
  if (kind === 'wholesale') {
    check(Array.isArray(d.flavors) && d.flavors.length > 0 && d.flavors.length <= 5 && d.flavors.every(item))
    check(['quote', 'request'].includes(d.purpose))
    return {
      ...contact,
      company: str('company', 2),
      volume: str('volume'),
      flavors: d.flavors,
      purpose: d.purpose,
    }
  }
  const source = d.source === 'mobile' ? 'mobile' : 'web'
  if (source !== 'mobile') check(/\S+\s+\S+/.test(name), 'Укажите имя и фамилию')
  check(['courier', 'pickup'].includes(d.delivery) && ['card', 'receipt'].includes(d.payment))
  return {
    ...contact,
    source,
    delivery: d.delivery,
    payment: d.payment,
    address: d.delivery === 'courier' ? str('address', 5, 220) : '',
    ...price(d),
  }
}
// Точка расширения для очереди доставки, оплаты, CRM. В тесте никаких внешних вызовов.
export function makeServer(dbPath = ':memory:', { enableTelegram = dbPath !== ':memory:' } = {}) {
  const db = new DatabaseSync(dbPath)
  db.exec(
    'CREATE TABLE IF NOT EXISTS demo(id INTEGER PRIMARY KEY, token TEXT UNIQUE, kind TEXT, data TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP)',
  )
  const save = db.prepare('INSERT OR IGNORE INTO demo(token,kind,data) VALUES(?,?,?)')
  const srv = http.createServer(async (req, res) => {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
    const json = (data, status = 200) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...cors,
      })
      res.end(JSON.stringify(data))
    }
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (req.method === 'OPTIONS' && path.startsWith('/api/')) {
        res.writeHead(204, cors)
        return res.end()
      }
      if (path === '/api/config') return json({ boxes, seller, policies, wholesale, mode: 'demo' })
      if (req.method === 'POST' && /^\/api\/(quote|orders|reviews|wholesale)$/.test(path)) {
        check(req.headers['content-type']?.startsWith('application/json'))
        let raw = ''
        req.setEncoding('utf8')
        for await (const part of req) {
          raw += part
          check(raw.length < 32000)
        }
        const d = JSON.parse(raw),
          kind = path.slice(5)
        if (kind === 'quote') {
          const code = String(d.promo || '')
            .trim()
            .toUpperCase()
          if (code && !Object.hasOwn(promos, code)) return json({ valid: false, error: 'Промокод не найден' })
          return json({ valid: true, ...price(d) })
        }
        const validated = validate(kind, d)
        const data = JSON.stringify(validated)
        check(/^[\da-f-]{36}$/i.test(d.token))
        const info = save.run(d.token, kind, data)
        const row = db.prepare('SELECT id,kind,data FROM demo WHERE token=?').get(d.token)
        check(row.data === data && row.kind === kind, 'Заявка с таким номером уже существует')
        let telegramSent = false
        if (enableTelegram && kind === 'orders' && info.changes > 0) {
          telegramSent = await notifyOrderTelegram({
            id: row.id,
            order: validated,
            catalog,
            source: validated.source,
          })
        }
        return json({ demo: true, saved: true, id: row.id, telegramSent })
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return json({ error: 'Нет маршрута' }, 404)
      const file = libs.includes(path)
        ? resolve(base, 'vendor', path.slice(1))
        : resolve(base, '.' + (path === '/' ? '/index.html' : path))
      if (
        !file.startsWith(base + sep) ||
        !Object.hasOwn(types, extname(file)) ||
        !statSync(file, { throwIfNoEntry: false })?.isFile()
      )
        return json({ error: 'Нет страницы' }, 404)
      res.writeHead(200, {
        'Content-Type': types[extname(file)],
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': /assets|woff2|three\./.test(path) ? 'public,max-age=3600' : 'no-cache',
      })
      createReadStream(file).pipe(res)
    } catch (e) {
      json(
        { error: e.status ? e.message : 'Не удалось обработать запрос' },
        e.status || (e instanceof SyntaxError ? 400 : 500),
      )
    }
  })
  srv.on('close', () => db.close())
  return srv
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  mkdirSync(resolve(root, 'data'), { recursive: true })
  const port = Number(process.env.PORT || 4173)
  makeServer(resolve(root, 'data/demo.sqlite')).listen(port, '127.0.0.1', () =>
    console.log('ИСАЕВ · http://127.0.0.1:' + port),
  )
}
