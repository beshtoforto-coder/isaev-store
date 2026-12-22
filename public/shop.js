export function shop({ $, all, items, config, tin, fruit, icon, rub, palettes, s }) {
  const panel = $('#panel'),
    content = $('#content'),
    bag = $('#bag')
  const escape = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
    )
  const unit = (ids) =>
    Math.round((ids.reduce((v, i) => v + items[i].price, 0) * (100 - (config.boxes[ids.length] || 0))) / 100)
  const total = (lines, pct = 0) =>
    Math.round((lines.reduce((v, l) => v + unit(l.ids) * l.qty, 0) * (100 - pct)) / 100)
  const rec = () =>
    '<small class="note">Тестовый режим. Используйте вымышленные данные. Запись сохранится на локальном сервере. Отправка и оплата отключены.</small>'
  const field = (title, key, type = 'text', extra = '') =>
    '<label>' +
    title +
    '<input name="' +
    key +
    '" type="' +
    type +
    '" maxlength="120" required ' +
    extra +
    '></label>'
  const select = (title, key, opts) =>
    '<label>' +
    title +
    '<select name="' +
    key +
    '" required>' +
    Object.entries(opts)
      .map(([v, n]) => '<option value="' + v + '">' + n + '</option>')
      .join('') +
    '</select></label>'
  function contact(order) {
    return (
      field(order ? 'Имя и фамилия' : 'Имя', 'name', 'text', 'minlength="2" autocomplete="name"') +
      (order ? '' : field('Организация', 'company', 'text', 'minlength="2"')) +
      field('Телефон', 'phone', 'tel', 'placeholder="+7 (___) ___-__-__" minlength="10"') +
      field('Электронная почта', 'email', 'email') +
      field('Город', 'city', 'text', 'minlength="2"')
    )
  }
  const comment =
    '<label class="wide">Комментарий<textarea name="comment" rows="2" maxlength="800"></textarea></label>'
  const submit = (title) =>
    '<output class="error wide" role="alert"></output><button type="submit" class="pill dark wide">' +
    title +
    ' ' +
    icon('arrow') +
    '</button>'
  let lines = [],
    promo = '',
    discount = 0,
    timer,
    lock = false
  try {
    const saved = JSON.parse(localStorage.getItem('isaev.cart'))
    if (Array.isArray(saved))
      lines = saved.filter(
        (l) =>
          Number.isInteger(l.qty) &&
          l.qty > 0 &&
          l.qty <= 999 &&
          Array.isArray(l.ids) &&
          (l.ids.length === 1 || Object.hasOwn(config.boxes, l.ids.length)) &&
          l.ids.every((i) => Number.isInteger(i) && !!items[i]),
      )
  } catch {}
  function save() {
    try {
      localStorage.setItem('isaev.cart', JSON.stringify(lines))
    } catch {
      notify('Браузер заблокировал сохранение корзины')
    }
    $('#bag b').textContent = lines.reduce((v, l) => v + l.qty, 0)
    if (!lines.length) {
      promo = ''
      discount = 0
    }
  }
  save()
  function notify(message) {
    clearTimeout(timer)
    $('#toast').textContent = message
    $('#toast').classList.add('show')
    timer = setTimeout(() => $('#toast').classList.remove('show'), 2750)
  }
  async function send(path, body) {
    const res = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok || data.valid === false) throw Error(data.error || 'Ошибка сервера')
    return data
  }
  function dialog(title, html, drawer = false) {
    panel.className = drawer ? 'drawer' : ''
    content.innerHTML =
      '<div class="dialogTop"><h3>' +
      title +
      '</h3><button class="round" aria-label="Закрыть">' +
      icon('close') +
      '</button></div>' +
      html
    $('.dialogTop button').onclick = () => panel.close()
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
  }
  panel.onclick = (e) => {
    if (e.target === panel) panel.close()
  }
  function info(title, html) {
    dialog(title, '<div class="bodyText">' + html + '</div>')
  }
  function fly(i, source) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const a = source.getBoundingClientRect(),
      b = bag.getBoundingClientRect(),
      start = a.left + a.width / 2,
      end = b.left + b.width / 2
    const f = document.createElement('div')
    f.className = 'flight'
    f.innerHTML = tin(i)
    document.body.append(f)
    const y = a.top + a.height * 0.5
    f.animate(
      [
        { translate: start + 'px ' + y + 'px', scale: source.id === 'view' ? 2 : 1 },
        {
          translate: (start + end) * 0.54 + 'px ' + Math.max(15, y * 0.25) + 'px',
          rotate: '28deg',
          scale: 0.73,
        },
        { translate: end + 'px ' + (b.top + 20) + 'px', scale: 0.15 },
      ],
      { duration: 665, easing: 'cubic-bezier(.27,.65,.38,1)' },
    ).onfinish = () => {
      f.remove()
      bag.animate([{ scale: 1 }, { scale: 1.19 }, { scale: 1 }], { duration: 375 })
    }
  }
  function add(ids, qty, source) {
    if (lock) return false
    const key = [...ids].sort(),
      same = lines.find((l) => l.ids.join() === key.join())
    if ((same?.qty || 0) + qty > 999 || (!same && lines.length >= 100)) {
      notify('Лимит корзины достигнут')
      return false
    }
    lock = true
    setTimeout(() => (lock = false), 460)
    if (same) same.qty += qty
    else lines.push({ ids: key, qty })
    save()
    fly(ids[0], source)
    notify(ids.length === 1 ? 'В корзине · ' + items[ids[0]].name + ' × ' + qty : 'Набор добавлен в корзину')
    return true
  }
  const name = (ids) => (ids.length === 1 ? items[ids[0]].name : 'Набор из ' + ids.length + ' банок')
  const mix = (ids) =>
    items
      .map((p, i) => {
        const n = ids.filter((id) => id === i).length
        return n ? p.name + ' × ' + n : ''
      })
      .filter(Boolean)
      .join(', ')
  const step = (num, i, cls = '') =>
    '<div class="step ' +
    cls +
    '" data-index="' +
    i +
    '"><button data-d="-1" aria-label="Уменьшить">−</button><span>' +
    num +
    '</span><button data-d="1" aria-label="Увеличить">+</button></div>'
  function cart() {
    dialog(
      'Корзина',
      lines.length
        ? '<div id="lines"></div><form id="promo"><input type="text" placeholder="Промокод" aria-label="Промокод" value="' +
            escape(promo) +
            '"><button>Применить</button></form><output class="error" id="promoMsg"></output><p class="note">Доставка и самовывоз в тестовом режиме. Стоимость доставки не включена.</p><div class="priceRow">Итого<b id="total"></b></div><button class="pill dark" id="order">Оформить заказ ' +
            icon('arrow') +
            '</button>'
        : '<div class="empty">' + icon('bag') + 'В корзине пока пусто</div>',
      true,
    )
    content.insertAdjacentHTML('beforeend', '<button class="back">Продолжить покупки</button>')
    $('.back').onclick = () => {
      panel.close()
      location.hash = 'flavors'
    }
    if (!lines.length) return
    function draw() {
      $('#lines').innerHTML = lines
        .map(
          ({ ids, qty }, i) =>
            '<div class="line"><div class="mini">' +
            [...new Set(ids)].slice(0, 3).map(tin).join('') +
            '</div><div><b>' +
            name(ids) +
            '</b><small>' +
            (ids.length > 1 ? mix(ids) : '330 мл') +
            '</small><small>' +
            rub(unit(ids)) +
            ' за шт.</small>' +
            step(qty, i) +
            '</div><div><button class="remove" data-remove="' +
            i +
            '" aria-label="Удалить">' +
            icon('trash') +
            '</button><b>' +
            rub(unit(ids) * qty) +
            '</b></div></div>',
        )
        .join('')
      $('#total').textContent = rub(total(lines, discount))
    }
    draw()
    $('#lines').onclick = (e) => {
      const b = e.target.closest('button')
      if (!b || $('#lines').inert) return
      const i = Number(b.dataset.remove ?? b.parentElement.dataset.index)
      if (b.dataset.remove != null || lines[i].qty + Number(b.dataset.d) < 1) {
        const row = b.closest('.line')
        $('#lines').inert = true
        $('#order').disabled = true
        row.style.animation = 'shrink .22s both'
        setTimeout(() => {
          lines.splice(i, 1)
          save()
          if (panel.open && row.isConnected) cart()
        }, 221)
      } else {
        lines[i].qty = Math.min(999, lines[i].qty + Number(b.dataset.d))
        save()
        draw()
      }
    }
    $('#promo').onsubmit = async (e) => {
      e.preventDefault()
      const msg = $('#promoMsg'),
        code = $('#promo input').value.trim()
      try {
        const data = await send('quote', { lines, promo: code })
        discount = data.discount
        promo = data.promo
        msg.textContent = discount ? 'Скидка ' + discount + '%' : ''
      } catch (err) {
        msg.textContent = err.message
        promo = ''
        discount = 0
      }
      if (msg.isConnected) draw()
    }
    $('#order').onclick = () => checkout(lines)
  }
  bag.onclick = cart
  function bind(form, kind, onSaved, extra = () => ({})) {
    let token = crypto.randomUUID(),
      busy = false
    form.addEventListener('input', () => {
      token = crypto.randomUUID()
      form.querySelector('output').textContent = ''
    })
    form.onsubmit = async (e) => {
      e.preventDefault()
      if (busy) return
      const d = Object.fromEntries(new FormData(form)),
        msg = form.querySelector('output')
      if (d.phone && (!/^[+0-9() .-]+$/.test(d.phone) || !/^\d{10,15}$/.test(d.phone.replace(/\D/g, '')))) {
        msg.textContent = 'Укажите телефон из 10–15 цифр'
        return
      }
      if (kind === 'orders' && !/\S+\s+\S+/.test(d.name.trim())) {
        msg.textContent = 'Введите имя и фамилию'
        return
      }
      if (kind === 'wholesale' && !d.flavor) {
        msg.textContent = 'Выберите хотя бы один вкус'
        return
      }
      busy = true
      form.querySelectorAll('button').forEach((b) => (b.disabled = true))
      try {
        const body = { ...d, token, ...extra(d, e.submitter) }
        const data = await send(kind, body)
        if (!data.saved || !data.demo) throw Error('Сохранение не подтверждено')
        token = crypto.randomUUID()
        onSaved(data.id, body)
      } catch (err) {
        msg.textContent = err instanceof TypeError ? 'Нет связи с сервером. Повторите попытку.' : err.message
      } finally {
        busy = false
        form.querySelectorAll('button').forEach((b) => (b.disabled = false))
      }
    }
  }
  function checkout(selection) {
    const fromCart = selection === lines
    dialog(
      'Оформление',
      '<div class="summary">' +
        selection
          .map((l) => '<p>' + name(l.ids) + ' × ' + l.qty + '<b>' + rub(unit(l.ids) * l.qty) + '</b></p>')
          .join('') +
        '<div class="priceRow">Итого<b>' +
        rub(total(selection, fromCart ? discount : 0)) +
        '</b></div></div><form class="fields">' +
        rec() +
        contact(true) +
        select('Получение', 'delivery', { courier: 'Курьер', pickup: 'Самовывоз' }) +
        field('Адрес доставки', 'address', 'text', 'minlength="5"') +
        select('Оплата · тест', 'payment', { card: 'Картой онлайн', receipt: 'При получении' }) +
        comment +
        submit('Создать тестовый заказ') +
        '</form>' +
        (fromCart ? '<button class="back">Вернуться в корзину</button>' : ''),
      true,
    )
    const f = $('#content form')
    if (fromCart) $('.back').onclick = cart
    f.elements.delivery.onchange = () => {
      const skip = f.elements.delivery.value === 'pickup'
      f.elements.address.disabled = skip
      f.elements.address.parentNode.hidden = skip
    }
    bind(
      f,
      'orders',
      (id) => {
        if (fromCart) {
          lines = []
          save()
        }
        info(
          'Запись № ' + id,
          'Тестовый заказ сохранён на локальном сервере. Оплаты не было. Продавцу и службе доставки данные не передавались.',
        )
      },
      () => ({ lines: selection, promo: fromCart ? promo : '' }),
    )
  }

  const sizes = Object.keys(config.boxes).map(Number)
  let size = sizes[0],
    selection = []
  $('#sizes').innerHTML = sizes.map((n) => '<button data-size="' + n + '">' + n + ' банок</button>').join('')
  function box(animate = false) {
    const full = selection.length === size
    all('[data-size]').forEach((n) => n.classList.toggle('active', Number(n.dataset.size) === size))
    const crate = $('#crate')
    crate.style.setProperty('--cols', size === 6 ? 3 : size === 12 ? 4 : 6)
    crate.classList.toggle('full', full)
    crate.innerHTML =
      '<div class="slots">' +
      Array.from({ length: size }, (_, i) =>
        selection[i] == null
          ? '<span></span>'
          : '<button aria-label="Убрать ' +
            items[selection[i]].name +
            '" data-slot="' +
            i +
            '" class="' +
            (animate && i === selection.length - 1 ? 'place' : '') +
            '">' +
            tin(selection[i]) +
            '</button>',
      ).join('') +
      '<div class="flap"></div><div class="flap"></div></div><div class="cardboard"><span class="logo">ИСАЕВ</span><small>' +
      size +
      ' × 330 мл</small></div>'
    $('#boxStatus').textContent =
      selection.length +
      ' из ' +
      size +
      ' · ' +
      (full ? 'Коробка собрана' : mix(selection) || 'Добавьте первый вкус')
    $('#free').textContent = full ? 'Итого за набор' : 'Свободно мест — ' + (size - selection.length)
    $('#choices').innerHTML = items
      .map(
        (p, i) =>
          '<div class="choice">' +
          fruit(i) +
          '<b>' +
          p.name +
          '</b><small>' +
          rub(p.price) +
          '</small>' +
          step(selection.filter((n) => n === i).length, i) +
          '</div>',
      )
      .join('')
    all('#choices button').forEach(
      (b) =>
        (b.disabled = Number(b.dataset.d) > 0 ? full : !selection.includes(+b.parentElement.dataset.index)),
    )
    $('#sum').textContent = rub(
      Math.round((selection.reduce((v, i) => v + items[i].price, 0) * (100 - config.boxes[size])) / 100),
    )
    $('#boxAdd').disabled = !full
  }
  $('#sizes').onclick = (e) => {
    const n = Number(e.target.dataset.size)
    if (!n || size === n) return
    if (selection.length > n) {
      notify('Уберите лишние банки перед сменой размера')
      return
    }
    size = n
    box()
  }
  $('#choices').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const i = +b.parentElement.dataset.index,
      plus = +b.dataset.d > 0
    if (plus && selection.length < size) selection.push(i)
    else if (!plus && selection.includes(i)) selection.splice(selection.lastIndexOf(i), 1)
    box(plus)
  }
  $('#crate').onclick = (e) => {
    const b = e.target.closest('[data-slot]')
    if (b) {
      selection.splice(+b.dataset.slot, 1)
      box()
    }
  }
  $('#boxAdd').onclick = () => {
    if (selection.length === size && add(selection, 1, $('#crate'))) {
      selection = []
      box()
    }
  }
  box()

  const reviews = [
    ['Анна', 'Мне понравилась кислинка граната. Хорошо сочетается с поздним завтраком.'],
    ['Илья', 'Чаще беру манго. Люблю пить его со льдом из высокого стакана.'],
    ['Лера', 'Выбрала каламанси из любопытства. Напомнил мне летний лимонад.'],
    ['Михаил', 'Маракуйя — мой фаворит в смешанной коробке.'],
    ['Соня', 'Пробовали гуаву с друзьями. Я бы взяла ещё одну банку.'],
  ]
  let rev = 0
  function cards() {
    $('#reviewList').innerHTML = reviews
      .map((_, j) => {
        const i = (rev + j) % 5,
          [person, text] = reviews[i]
        return (
          '<article style="background:' +
          palettes[i][4] +
          ';color:' +
          palettes[i][1] +
          '"><small>Демо-отзыв</small><div class="rating">' +
          '★'.repeat(i === 3 ? 4 : 5) +
          '</div><p>' +
          text +
          '</p><div><b>' +
          person +
          '</b> · ' +
          items[i].name +
          '</div>' +
          tin(i) +
          '</article>'
        )
      })
      .join('')
  }
  all('#reviews .arrows button').forEach(
    (n) =>
      (n.onclick = () => {
        rev = (rev + (n.matches('.next') ? 1 : 4)) % 5
        cards()
      }),
  )
  cards()
  $('#review').onclick = () => {
    dialog(
      'Оставить отзыв',
      '<form class="fields">' +
        rec() +
        field('Ваше имя', 'name', 'text', 'minlength="2"') +
        select(
          'Вкус',
          'product',
          items.map((p) => p.name),
        ) +
        select('Оценка', 'rating', { 1: '1 ★', 2: '2 ★', 3: '3 ★', 4: '4 ★', 5: '5 ★' }) +
        '<label class="wide">Впечатления<textarea name="text" required minlength="5" maxlength="800"></textarea></label>' +
        submit('Сохранить отзыв') +
        '</form>',
    )
    const f = $('#content form')
    f.elements.rating.value = 5
    f.elements.product.value = s.index
    bind(
      f,
      'reviews',
      (id) => info('Запись № ' + id, 'Тестовый отзыв сохранён локально. Он не опубликован.'),
      (d) => ({ rating: +d.rating, product: +d.product }),
    )
  }
  const wf = $('#whForm')
  wf.className = 'fields'
  wf.innerHTML =
    rec() +
    contact(false) +
    field('Объём закупки', 'volume', 'text', 'placeholder="Например, 50 коробок"') +
    '<fieldset class="wide"><legend>Интересующие вкусы</legend>' +
    items
      .map((p, i) => '<label><input type="checkbox" name="flavor" value="' + i + '">' + p.name + '</label>')
      .join('') +
    '</fieldset>' +
    comment +
    submit('Оставить заявку') +
    '<button type="submit" class="underline wide" id="quote">Получить оптовый прайс ' +
    icon('diag') +
    '</button>'
  bind(
    wf,
    'wholesale',
    (id, d) => {
      wf.reset()
      info(
        'Запись № ' + id,
        (d.purpose === 'quote' ? 'Запрос прайса' : 'Оптовый запрос') +
          ' сохранён локально. Менеджеру ничего не отправлено. Это проверка формы.',
      )
    },
    (d, b) => ({
      purpose: b?.id === 'quote' ? 'quote' : 'request',
      flavors: new FormData(wf).getAll('flavor').map(Number),
    }),
  )
  $('.packs').innerHTML = [0, 1, 2]
    .map(
      (n) =>
        '<div class="pack" style="--n:' +
        n +
        '">' +
        [0, 1, 2, 3, 4, 0].map((i) => tin((i + n) % 5)).join('') +
        '<div class="cardboard"><span class="logo">ИСАЕВ</span></div></div>',
    )
    .join('')
  all('.contactLink').forEach((n) => {
    n.href = 'mailto:' + config.seller.email
    if (!n.innerHTML) n.textContent = config.seller.email
  })
  $('#legal').innerHTML = Object.entries(config.policies)
    .map(([k, [title]]) => '<button data-policy="' + k + '">' + escape(title) + '</button>')
    .join('')
  all('[data-policy]').forEach(
    (n) =>
      (n.onclick = () => {
        const [title, body] = config.policies[n.dataset.policy]
        info(escape(title), escape(body))
      }),
  )
  return { add, checkout, info }
}
