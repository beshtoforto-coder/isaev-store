import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { makeServer } from '../server.mjs'
import { promos } from '../config.mjs'
import { once } from 'node:events'
const srv = makeServer()
srv.listen(0, '127.0.0.1')
await once(srv, 'listening')
after(() => srv.close())
const url = 'http://127.0.0.1:' + srv.address().port
const submit = async (kind, d) => {
  const response = await fetch(url + '/api/' + kind, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(d),
  })
  return { status: response.status, ...(await response.json()) }
}
const token = () => crypto.randomUUID()
const contact = { name: 'Иван Тестов', email: 'test@example.com', phone: '+70000000000', city: 'Тест' }
const order = {
  ...contact,
  delivery: 'pickup',
  payment: 'card',
  lines: [{ ids: [1], qty: 2, unit: 1 }],
  total: 2,
  token: token(),
}
test('Цена берётся из каталога, клиентский итог игнорируется', async () => {
  assert.equal((await submit('quote', order)).total, 400)
})
test('Смешанные коробки и промокоды', async () => {
  promos.TEST = 10
  for (const n of [6, 12, 24]) {
    const ids = Array.from({ length: n }, (_, i) => i % 2)
    const r = await submit('quote', { lines: [{ ids, qty: 2 }], promo: 'test' })
    assert.equal(r.total, n * 430 * 0.9)
  }
  delete promos.TEST
})
test('Недопустимые корзины', async () => {
  for (const lines of [
    [],
    [{ ids: [0, 1], qty: 1 }],
    [{ ids: [9], qty: 1 }],
    [{ ids: [0], qty: -1 }],
    [{ ids: [0], qty: 1.4 }],
  ]) {
    assert.equal((await submit('orders', { ...order, lines, token: token() })).status, 400)
  }
})
test('Параллельные повторы одного заказа сохраняются один раз', async () => {
  const results = await Promise.all(Array.from({ length: 6 }, () => submit('orders', order)))
  assert.ok(results.every((x) => x.demo && x.id === results[0].id))
  assert.equal((await submit('orders', { ...order, name: 'Другое Имя' })).status, 400)
})
test('Доставка требует адреса, контакты проверяются', async () => {
  for (const invalid of [
    { name: 'Имя' },
    { phone: '123' },
    { email: '@' },
    { delivery: 'courier' },
    { payment: 'invalid' },
  ]) {
    assert.equal((await submit('orders', { ...order, ...invalid, token: token() })).status, 400)
  }
  assert.ok(
    (await submit('orders', { ...order, delivery: 'courier', address: 'Тестовая 1', token: token() })).saved,
  )
})
test('Оптовые заявки и запрос прайса', async () => {
  for (const purpose of ['request', 'quote']) {
    const data = { ...contact, purpose, company: 'Тест', volume: '100', flavors: [2, 4], token: token() }
    assert.equal((await submit('wholesale', { ...data, flavors: [] })).status, 400)
    assert.ok((await submit('wholesale', data)).demo)
  }
})
test('Оценки ограничены диапазоном от 1 до 5', async () => {
  const review = { name: 'Тест', text: 'Отзыв для теста', product: 2, rating: 5, token: token() }
  assert.equal((await submit('reviews', { ...review, rating: 9 })).status, 400)
  assert.ok((await submit('reviews', review)).saved)
})
test('Файлы сервера и база закрыты', async () => {
  for (const path of ['/data/demo.sqlite', '/server.mjs', '/api/orders', '/config.mjs']) {
    assert.equal((await fetch(url + path)).status, 404)
  }
})
