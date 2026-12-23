import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowLeft02Icon,
  Coupon01Icon,
  Delete02Icon,
  MinusSignIcon,
  PlusSignIcon,
  ShoppingBag01Icon,
} from '@hugeicons/core-free-icons'
import { Field, FieldLabel } from '@ui-sdk/react/field'

import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupText,
  GlassSlideToConfirm,
  GlassTabs,
} from '@/components/liquid-glass'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'
import { toast } from '@/components/liquid-glass/glass-toast'
import {
  DEMO_PROMOS,
  FLAVORS,
  formatMixSummary,
  formatRub,
  lineUnitPrice,
  type CartLine,
  type Flavor,
} from '@/data/catalog'

interface CartScreenProps {
  theme: 'dark' | 'light'
  lines: CartLine[]
  activeFlavor: Flavor
  onChangeQty: (key: string, delta: number) => void
  onRemoveLine: (key: string) => void
  onClearCart: () => void
  onGoShowcase: () => void
}

type CartStep = 'list' | 'checkout' | 'done'

export function CartScreen({
  theme,
  lines,
  activeFlavor,
  onChangeQty,
  onRemoveLine,
  onClearCart,
  onGoShowcase,
}: CartScreenProps) {
  const isDark = theme === 'dark'
  const [step, setStep] = useState<CartStep>('list')
  const [promoInput, setPromoInput] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<string>('')
  const [promoDiscount, setPromoDiscount] = useState(0)

  // Поля оформления
  const [delivery, setDelivery] = useState<'courier' | 'pickup'>('courier')
  const [fullName, setFullName] = useState('Бешто')
  const [phone, setPhone] = useState('+7 (999) 123-45-67')
  const [address, setAddress] = useState('Москва, ул. Тверская, 12')
  const [orderInfo, setOrderInfo] = useState<{
    code: string
    total: number
    itemsCount: number
    telegramSent: boolean
  } | null>(null)

  const sliderWrapRef = useRef<HTMLDivElement>(null)

  const subtotal = lines.reduce((acc, l) => acc + lineUnitPrice(l.ids) * l.qty, 0)
  const finalTotal = Math.round((subtotal * (100 - promoDiscount)) / 100)
  const totalItems = lines.reduce((acc, l) => acc + l.qty, 0)

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase()
    if (!code) {
      setAppliedPromo('')
      setPromoDiscount(0)
      return
    }
    const pct = DEMO_PROMOS[code]
    if (!pct) {
      toast.error('Промокод не найден', { description: 'Попробуйте TEST или ISAEV10' })
      return
    }
    setAppliedPromo(code)
    setPromoDiscount(pct)
    toast.success(`Промокод ${code} применён`, { description: `Скидка ${pct}% на заказ` })
  }

  const handleConfirmOrder = async () => {
    if (fullName.trim().length < 2 || phone.trim().length < 6) {
      throw new Error('Заполните имя и телефон')
    }
    if (delivery === 'courier' && address.trim().length < 4) {
      throw new Error('Укажите адрес доставки')
    }

    const token =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : '00000000-0000-4000-8000-' + String(Date.now()).slice(-12).padStart(12, '0')

    let code = 'IS-' + String(Math.floor(1000 + Math.random() * 9000))
    let telegramSent = false

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          source: 'mobile',
          name: fullName.trim(),
          phone: phone.trim(),
          email: 'beshto@isaev.store',
          city: address.split(',')[0]?.trim() || 'Москва',
          delivery,
          payment: 'card',
          address: delivery === 'courier' ? address.trim() : '',
          comment: 'Заказ из мобильного приложения isaev®',
          promo: appliedPromo,
          lines: lines.map((l) => ({ ids: l.ids, qty: l.qty })),
        }),
      })
      if (res.ok) {
        const data = (await res.json()) as { id?: number; telegramSent?: boolean }
        if (data.id != null) code = 'IS-' + String(data.id).padStart(4, '0')
        telegramSent = Boolean(data.telegramSent)
      }
    } catch {
      // Если локальный бэкенд не запущен, завершаем заказ в автономном демо-режиме
    }

    const snapshot = { code, total: finalTotal, itemsCount: totalItems, telegramSent }

    const finish = () => {
      flushSync(() => {
        setOrderInfo(snapshot)
        setStep('done')
        setAppliedPromo('')
        setPromoDiscount(0)
        setPromoInput('')
        onClearCart()
      })
    }

    const anchor = sliderWrapRef.current
    if (anchor) {
      const played = sweepPage({
        ...sweepFrom(anchor, 'bottom'),
        colors: activeFlavor.sweepColors,
        work: Promise.resolve(),
        change: finish,
      })
      if (!played) finish()
    } else {
      finish()
    }
  }

  // ЭКРАН 3: ЗАКАЗ ОФОРМЛЕН
  if (step === 'done' && orderInfo) {
    return (
      <div className="flex h-full min-h-0 flex-col items-center justify-center px-6 text-center">
        <div
          className={`flex size-20 items-center justify-center rounded-full border shadow-lg ${
            isDark ? 'border-white/30 bg-white/15' : 'border-black/10 bg-white/80'
          }`}
        >
          <svg
            className="size-9"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="mt-5 text-[26px] font-semibold tracking-tight">Заказ оформлен</h1>
        <p className="mt-2 text-sm opacity-80">
          Номер {orderInfo.code} · позиций {orderInfo.itemsCount} · {formatRub(orderInfo.total)}
        </p>

        <div
          className={`mt-5 w-full rounded-2xl border p-4 text-left text-xs leading-relaxed opacity-85 ${
            isDark ? 'border-white/15 bg-black/25' : 'border-black/10 bg-white/65'
          }`}
        >
          <p className="font-medium">
            {orderInfo.telegramSent ? 'Уведомление отправлено в Telegram' : 'Демонстрационный режим'}
          </p>
          <p className="mt-1">
            {orderInfo.telegramSent
              ? 'Заказ передан в Telegram-бот @Isaevproductbot с именем, адресом и суммой.'
              : 'Оплата и реальная доставка отключены. Данные заказа остались на устройстве.'}
          </p>
        </div>

        <GlassButton
          size="lg"
          material="tinted"
          className={`mt-6 w-full ${isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'}`}
          onClick={() => {
            setStep('list')
            onGoShowcase()
          }}
        >
          Вернуться на витрину
        </GlassButton>
      </div>
    )
  }

  // ЭКРАН 2: ОФОРМЛЕНИЕ ЗАКАЗА (со свайпом GlassSlideToConfirm)
  if (step === 'checkout') {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 px-4 pt-2">
          <GlassButton
            size="md"
            tint={isDark ? 0.28 : 0.55}
            aria-label="Назад в корзину"
            onClick={() => setStep('list')}
            className="w-10 !px-0"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} />
          </GlassButton>
          <h1 className="text-[20px] font-semibold tracking-tight">Оформление</h1>
        </header>

        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 pt-1 pb-4 no-scrollbar">
          {/* Способ доставки */}
          <GlassTabs
            aria-label="Способ доставки"
            size="md"
            value={delivery}
            onValueChange={(v) => setDelivery(v as 'courier' | 'pickup')}
            highlightClassName={isDark ? 'bg-neutral-800' : 'bg-white'}
            className={`w-full justify-between ${isDark ? 'bg-black/40' : 'bg-black/[0.08]'}`}
            options={[
              { value: 'courier', label: 'Курьер' },
              { value: 'pickup', label: 'Самовывоз' },
            ]}
          />

          {/* Контактные поля (GlassInput) */}
          <div className="space-y-3">
            <Field name="fullName" className="flex flex-col gap-1">
              <FieldLabel className="px-1 text-xs opacity-80">Имя</FieldLabel>
              <GlassInput
                size="md"
                value={fullName}
                onValueChange={(v) => setFullName(v)}
                placeholder="Бешто"
                clearLabel="Очистить имя"
                className="w-full"
              />
            </Field>

            <Field name="phone" className="flex flex-col gap-1">
              <FieldLabel className="px-1 text-xs opacity-80">Телефон</FieldLabel>
              <GlassInput
                size="md"
                type="tel"
                value={phone}
                onValueChange={(v) => setPhone(v)}
                placeholder="+7 (999) 123-45-67"
                clearLabel="Очистить телефон"
                className="w-full"
              />
            </Field>

            {delivery === 'courier' && (
              <Field name="address" className="flex flex-col gap-1">
                <FieldLabel className="px-1 text-xs opacity-80">Адрес доставки</FieldLabel>
                <GlassInput
                  size="md"
                  value={address}
                  onValueChange={(v) => setAddress(v)}
                  placeholder="Город, улица, дом"
                  clearLabel="Очистить адрес"
                  className="w-full"
                />
              </Field>
            )}
          </div>

          <div
            className={`rounded-2xl border p-3.5 text-xs ${
              isDark ? 'border-white/12 bg-black/20 text-white/80' : 'border-black/10 bg-white/65 text-neutral-700'
            }`}
          >
            <div className="flex justify-between">
              <span>Товаров ({totalItems})</span>
              <span className="tabular-nums">{formatRub(subtotal)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className={`mt-1 flex justify-between ${isDark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                <span>Промокод {appliedPromo}</span>
                <span className="tabular-nums">−{promoDiscount}%</span>
              </div>
            )}
            <div
              className={`mt-2 flex justify-between border-t pt-2 text-sm font-semibold ${
                isDark ? 'border-white/12 text-white' : 'border-black/10 text-neutral-900'
              }`}
            >
              <span>К оплате (демо)</span>
              <span className="tabular-nums">{formatRub(finalTotal)}</span>
            </div>
          </div>
        </div>

        {/* Свайп-подтверждение GlassSlideToConfirm */}
        <div ref={sliderWrapRef} className="shrink-0 px-4 pt-2 pb-3">
          <div className={`rounded-full p-0.5 ${isDark ? 'bg-black/35' : 'bg-black/[0.06]'}`}>
            <GlassSlideToConfirm
              size="lg"
              fillClassName={isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'}
              pendingLabel="Оформляем…"
              successLabel="Оформлено"
              errorLabel="Проверьте поля и сдвиньте снова"
              onConfirm={handleConfirmOrder}
            >
              {`Сдвиньте · ${formatRub(finalTotal)}`}
            </GlassSlideToConfirm>
          </div>
        </div>
      </div>
    )
  }

  // ЭКРАН 1: СПИСОК КОРЗИНЫ
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between px-4 pt-2">
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={ShoppingBag01Icon} className="size-5 opacity-90" />
          <h1 className="text-[20px] font-semibold tracking-tight">Корзина</h1>
        </div>
        {lines.length > 0 && (
          <span className="text-xs font-medium opacity-75 tabular-nums">
            {totalItems} шт.
          </span>
        )}
      </header>

      {lines.length === 0 ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
          <div
            className={`flex size-16 items-center justify-center rounded-full border opacity-80 ${
              isDark ? 'border-white/15 bg-black/25' : 'border-black/10 bg-white/70'
            }`}
          >
            <HugeiconsIcon icon={ShoppingBag01Icon} className="size-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">В корзине пока пусто</h2>
          <p className="mt-1 text-xs leading-relaxed opacity-70">
            Выберите любимый вкус на витрине или соберите коробку из 6, 12 или 24 банок.
          </p>
          <GlassButton
            size="lg"
            material="tinted"
            className={`mt-5 ${isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'}`}
            onClick={onGoShowcase}
          >
            Перейти к вкусам
          </GlassButton>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 pb-3 no-scrollbar">
            {lines.map((line) => {
              const isBox = line.ids.length > 1
              const unit = lineUnitPrice(line.ids)
              const firstFlavor = FLAVORS[line.ids[0]]
              return (
                <div
                  key={line.key}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                    isDark ? 'border-white/15 bg-black/25' : 'border-black/10 bg-white/65'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={firstFlavor.photo}
                      alt={firstFlavor.name}
                      className="size-13 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">
                        {isBox ? `Набор из ${line.ids.length} банок` : firstFlavor.name}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[11px] leading-snug opacity-70">
                        {isBox ? formatMixSummary(line.ids) : '330 мл'}
                      </div>
                      <div className="mt-1 text-xs font-semibold tabular-nums">
                        {formatRub(unit * line.qty)}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <button
                      type="button"
                      aria-label="Удалить позицию"
                      onClick={() => onRemoveLine(line.key)}
                      className="cursor-pointer rounded-full p-1 opacity-55 transition hover:opacity-100"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                    </button>

                    <GlassButtonGroup
                      aria-label="Количество позиции"
                      size="sm"
                      material="clear"
                      tint={isDark ? 0.28 : 0.55}
                    >
                      <GlassButtonGroupItem
                        aria-label="Уменьшить"
                        onClick={() => onChangeQty(line.key, -1)}
                        className="px-0"
                      >
                        <HugeiconsIcon icon={MinusSignIcon} />
                      </GlassButtonGroupItem>
                      <GlassButtonGroupText className="min-w-6 justify-center text-center text-xs font-semibold tabular-nums">
                        {line.qty}
                      </GlassButtonGroupText>
                      <GlassButtonGroupItem
                        aria-label="Увеличить"
                        onClick={() => onChangeQty(line.key, 1)}
                        className="px-0"
                      >
                        <HugeiconsIcon icon={PlusSignIcon} />
                      </GlassButtonGroupItem>
                    </GlassButtonGroup>
                  </div>
                </div>
              )
            })}

            {/* Промокод: единая 40px строка (GlassInput md + GlassButton md, зазор 8px) */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleApplyPromo()
              }}
              className="flex items-center gap-2 pt-1"
            >
              <GlassInput
                size="md"
                aria-label="Промокод"
                start={<HugeiconsIcon icon={Coupon01Icon} className="size-4 opacity-70" />}
                placeholder="Промокод (ISAEV10)"
                clearLabel="Очистить промокод"
                value={promoInput}
                onValueChange={(v) => setPromoInput(v)}
                className="min-w-0 flex-1"
              />
              <GlassButton size="md" type="submit" tint={isDark ? 0.3 : 0.55} className="shrink-0">
                Ок
              </GlassButton>
            </form>
          </div>

          <div className="shrink-0 space-y-2.5 px-4 pt-2 pb-3">
            <div className="flex items-baseline justify-between px-1">
              <span className="text-sm opacity-80">
                Итого{promoDiscount > 0 ? ` (−${promoDiscount}%)` : ''}
              </span>
              <span className="text-xl font-semibold tabular-nums">
                {formatRub(finalTotal)}
              </span>
            </div>

            <GlassButton
              size="lg"
              material="tinted"
              className={`w-full ${isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'}`}
              onClick={() => setStep('checkout')}
            >
              Оформить заказ
            </GlassButton>
          </div>
        </>
      )}
    </div>
  )
}
