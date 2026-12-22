// Run after installing Playwright and its Chromium test browser.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { once } = require('node:events')
;(async () => {
  const { makeServer } = await import('../server.mjs')
  const server = makeServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  let b
  try {
    b = await chromium.launch({ headless: true })
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const wait = (n) => p.waitForTimeout(n),
      open = async () => {
        await p.goto('http://127.0.0.1:' + server.address().port + '/')
        await p.waitForSelector('#preloader', { state: 'detached', timeout: 12000 })
      },
      click = async (q) => p.locator(q).first().click({ timeout: 5000 })

    await p.emulateMedia({ reducedMotion: 'reduce' })
    p.setDefaultTimeout(4000)
    await open()
    const txt = (q) => p.locator(q).first().textContent(),
      close = () => click('.dialogTop button'),
      shown = (q) => p.locator(q).first().waitFor({ state: 'visible' })
    async function form(prefix, data) {
      for (const [k, v] of Object.entries(data)) await p.locator(prefix + ' [name="' + k + '"]').fill(v)
    }
    const buyer = {
      name: 'Тест Магазина',
      phone: '+70000000000',
      email: 'test@example.com',
      city: 'Тест',
      address: 'Тестовая 1',
    }
    // Test both directions during one render frame. Allow the last transition
    // to settle before starting another sequence.
    for (const [presses, expected] of [
      ['>>><>', 'Маракуйя'],
      ['<<<><', 'Гранат'],
    ]) {
      await p.evaluate((keys) => {
        for (const key of keys) {
          document.querySelector('#controls .' + (key === '>' ? 'next' : 'prev')).click()
        }
      }, presses)
      await p.waitForFunction(
        (name) => document.querySelector('#quick strong').textContent === name,
        expected,
      )
      await wait(250)
      assert.equal(await txt('#quick strong'), expected)
    }
    await click('.mainCTA')
    await wait(300)
    await click('.showroom .next')
    await wait(240)
    assert.equal(await txt('.details h3'), 'Манго')
    await click('#info')
    await shown('.bodyText')
    await close()
    for (let i = 0; i < 5; i++) {
      await click('.picker [data-choose="' + i + '"]')
      await wait(190)
      console.log(await txt('.details h3'), await txt('.details [data-price]'))
    }
    await p.keyboard.press('ArrowRight')
    await wait(240)
    await click('[data-qty="1"]')
    await click('#add')
    await wait(540)
    assert.equal(await txt('#bag b'), '2')
    await click('#bag')
    await shown('#total')
    assert.equal(await txt('#total'), '460 ₽')
    await click('.line [data-d="1"]')
    await click('.line [data-d="-1"]')
    await p.locator('#promo input').fill('NO')
    await click('#promo button')
    await shown('#promoMsg')
    console.log('promo', await txt('#promoMsg'))
    await close()
    await p.reload()
    await p.waitForSelector('#preloader', { state: 'detached' })
    assert.equal(await txt('#bag b'), '2')
    await p.evaluate(() => document.querySelector('#box').scrollIntoView())
    for (const n of [24, 12, 6]) await click('[data-size="' + n + '"]')
    for (const i of [0, 2, 2, 1, 3, 4]) await click('#choices [data-index="' + i + '"] [data-d="1"]')
    await wait(1100)
    await click('#choices [data-index="1"] [data-d="-1"]')
    await click('#choices [data-index="0"] [data-d="1"]')
    await click('#boxAdd')
    await click('#bag')
    await wait(350)
    console.log('basket', await txt('#total'))
    await click('.remove')
    await wait(360)
    assert.equal(await txt('#bag b'), '1')
    await click('#order')
    await form('#content form', buyer)
    await click('#content form button[type=submit]')
    await shown('.bodyText')
    console.log(await txt('.bodyText'))
    await close()
    assert.equal(await txt('#bag b'), '0')
    await click('#bag')
    await click('.back')
    await wait(260)
    await click('#now')
    await p.locator('[name=delivery]').selectOption('pickup')
    assert.ok(await p.locator('[name=address]').isDisabled())
    await close()
    await click('#review')
    await form('#content', { name: 'Тест', text: 'Проверяем форму отзыва' })
    await click('#content form button[type=submit]')
    await shown('.bodyText')
    console.log(await txt('.bodyText'))
    await close()
    await click('#reviews .next')
    await click('#reviews .prev')
    delete buyer.address
    for (let button of ['#quote', '#whForm .pill']) {
      await form('#whForm', { ...buyer, company: 'Тест', volume: '100' })
      await click('#whForm input[type=checkbox]')
      await click(button)
      await shown('.bodyText')
      console.log(await txt('.bodyText'))
      await close()
    }
    for (const k of ['privacy', 'terms', 'returns', 'delivery']) {
      await click('[data-policy="' + k + '"]')
      await close()
    }
    console.log(
      'pass',
      await p.evaluate(
        () =>
          [...document.links].filter((a) => !a.href || (a.hash && !document.querySelector(a.hash))).length,
      ),
    )
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1366, 768],
      [2560, 1440],
    ]) {
      await p.setViewportSize({ width, height })
      await wait(150)
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth === innerWidth))
    }
    const phone = await b.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    })
    phone.on('pageerror', (e) => errors.push(String(e)))
    phone.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await phone.goto('http://127.0.0.1:' + server.address().port + '/')
    await phone.waitForSelector('#preloader', { state: 'detached' })
    await phone.waitForSelector('#fallback', { state: 'hidden', timeout: 16000 })
    const [width, height] = await phone.locator('#view').evaluate((c) => [c.width, c.height])
    assert.ok(width >= 390 * 1.6 && height < 844 * 1.25)
    await phone.evaluate(() => {
      document.documentElement.style.scrollBehavior = 'auto'
      document.querySelector('#about').scrollIntoView()
    })
    await phone.waitForSelector('.flavorFrame.arrive')
    await phone.locator('#about [data-choose="1"]').tap()
    assert.equal(await phone.locator('.storyCopy h3').textContent(), 'Манго')
    assert.equal(await phone.locator('.flavorFrame:not(.depart) .storyFruit .fruit').count(), 1)
    await phone.evaluate(() => {
      for (const i of [3, 0, 4, 1, 2]) document.querySelector('#about [data-choose="' + i + '"]').click()
    })
    await phone.waitForSelector('.depart', { state: 'detached' })
    assert.equal(await phone.locator('.flavorFrame').count(), 1)
    assert.equal(await phone.locator('.storyCopy h3').textContent(), 'Каламанси')
    await phone.evaluate(() => document.querySelector('#box').scrollIntoView())
    await phone.waitForSelector('#crate.rendered canvas')
    for (const i of [1, 2, 0, 3, 2, 4]) {
      await phone.locator('#choices [data-index="' + i + '"] [data-d="1"]').tap()
    }
    await phone.waitForSelector('#crate.full.rendered canvas')
    assert.equal(await phone.locator('#crate canvas').count(), 1)
    await phone.close()
    assert.deepEqual(errors, [])
  } finally {
    await b?.close()
    server.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
