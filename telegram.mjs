import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** Загружает переменные из .env без внешних зависимостей (не перезаписывает уже заданные process.env). */
export function loadEnvFile(rootDir) {
  const envPath = resolve(rootDir, '.env')
  if (!existsSync(envPath)) return
  const text = readFileSync(envPath, 'utf8')
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const key = line.slice(0, eq).trim()
    let val = line.slice(eq + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

const escHtml = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

const rub = (n) => Number(n || 0).toLocaleString('ru-RU') + ' ₽'

function formatLines(lines, catalog) {
  return lines
    .map(({ ids, qty, unit }) => {
      if (ids.length === 1) {
        const name = catalog[ids[0]]?.name ?? `Вкус #${ids[0]}`
        return `• ${escHtml(name)} × ${qty} — ${rub(unit * qty)}`
      }
      const mix = catalog
        .map((p, idx) => {
          const n = ids.filter((id) => id === idx).length
          return n ? `${p.name} × ${n}` : ''
        })
        .filter(Boolean)
        .join(', ')
      return `• Набор ${ids.length} банок (${escHtml(mix)}) × ${qty} — ${rub(unit * qty)}`
    })
    .join('\n')
}

/**
 * Отправляет уведомление о новом заказе в Telegram-бот.
 * Возвращает true, если хотя бы одному получателю сообщение доставлено.
 */
export async function notifyOrderTelegram({ id, order, catalog, source = 'web' }) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim()
  const rawChats = (process.env.TELEGRAM_CHAT_ID || '').trim()
  if (!token || !rawChats) return false

  const chatIds = rawChats
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (!chatIds.length) return false

  const sourceLabel = source === 'mobile' ? '📱 Приложение isaev®' : '🌐 Веб-сайт isaev'
  const orderCode = 'IS-' + String(id).padStart(4, '0')
  const deliveryLabel = order.delivery === 'pickup' ? 'Самовывоз' : 'Курьер'
  const addressLine =
    order.delivery === 'courier' && order.address
      ? `📍 <b>Адрес доставки:</b> ${escHtml(order.address)}`
      : `📍 <b>Город:</b> ${escHtml(order.city)} (самовывоз)`

  const parts = [
    `🛎 <b>Новый заказ #${orderCode}</b>`,
    `<i>${sourceLabel}</i>`,
    '',
    `👤 <b>Имя:</b> ${escHtml(order.name)}`,
    `📞 <b>Телефон:</b> ${escHtml(order.phone)}`,
    `🚚 <b>Доставка:</b> ${deliveryLabel}`,
    addressLine,
    '',
    `🥤 <b>Состав заказа:</b>`,
    formatLines(order.lines, catalog),
    '',
    order.promo ? `🎟 <b>Промокод:</b> ${escHtml(order.promo)} (−${order.discount}%)` : '',
    `💰 <b>Сумма заказа: ${rub(order.total)}</b>`,
    order.comment ? `\n💬 <i>${escHtml(order.comment)}</i>` : '',
  ].filter((x) => x !== '')

  const text = parts.join('\n')
  let delivered = false

  for (const chat_id of chatIds) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(7000),
      })
      if (res.ok) delivered = true
    } catch {
      // Не роняем оформление заказа, если Telegram временно недоступен
    }
  }
  return delivered
}
