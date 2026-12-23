import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Delete02Icon,
  MinusSignIcon,
  Package01Icon,
  PlusSignIcon,
  ShoppingBag01Icon,
} from '@hugeicons/core-free-icons'

import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupText,
  GlassTabs,
} from '@/components/liquid-glass'
import {
  BOX_DISCOUNTS,
  BOX_SIZES,
  FLAVORS,
  formatRub,
  lineUnitPrice,
  type BoxSize,
} from '@/data/catalog'

interface BoxBuilderScreenProps {
  theme: 'dark' | 'light'
  onAddBox: (ids: number[]) => void
}

export function BoxBuilderScreen({ theme, onAddBox }: BoxBuilderScreenProps) {
  const isDark = theme === 'dark'
  const [boxSize, setBoxSize] = useState<BoxSize>(6)
  const [slots, setSlots] = useState<number[]>([0, 1, 2])

  const discount = BOX_DISCOUNTS[boxSize]
  const remaining = boxSize - slots.length
  const full = remaining === 0

  const handleSizeChange = (val: string) => {
    const next = Number(val) as BoxSize
    setBoxSize(next)
    setSlots((prev) => prev.slice(0, next))
  }

  const addFlavor = (flavorIdx: number) => {
    setSlots((prev) => (prev.length < boxSize ? [...prev, flavorIdx] : prev))
  }

  const removeFlavor = (flavorIdx: number) => {
    setSlots((prev) => {
      const pos = prev.lastIndexOf(flavorIdx)
      if (pos < 0) return prev
      const next = [...prev]
      next.splice(pos, 1)
      return next
    })
  }

  const removeSlotAt = (slotIdx: number) => {
    setSlots((prev) => prev.filter((_, i) => i !== slotIdx))
  }

  const fillAssortment = () => {
    const next: number[] = []
    for (let i = 0; i < boxSize; i++) {
      next.push(i % FLAVORS.length)
    }
    setSlots(next)
  }

  const rawSum = slots.reduce((acc, idx) => acc + FLAVORS[idx].price, 0)
  const finalSum = full ? lineUnitPrice(slots) : rawSum

  const handleSubmitBox = () => {
    if (!full) return
    onAddBox([...slots])
    setSlots([])
  }

  const gridCols = boxSize === 6 ? 'grid-cols-6' : boxSize === 12 ? 'grid-cols-6' : 'grid-cols-6'

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Шапка */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4 pt-2">
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={Package01Icon} className="size-5 opacity-90" />
          <h1 className="text-[20px] font-semibold tracking-tight">Собери коробку</h1>
        </div>

        <div className="flex items-center gap-2">
          <GlassButton size="sm" tint={isDark ? 0.28 : 0.55} onClick={fillAssortment}>
            Ассорти
          </GlassButton>
          <GlassButton
            size="sm"
            tint={isDark ? 0.28 : 0.55}
            disabled={slots.length === 0}
            aria-label="Очистить коробку"
            onClick={() => setSlots([])}
            className="w-8 !px-0"
          >
            <HugeiconsIcon icon={Delete02Icon} />
          </GlassButton>
        </div>
      </header>

      {/* Выбор объёма коробки (GlassTabs) */}
      <div className="flex shrink-0 justify-center px-4 pb-3">
        <GlassTabs
          aria-label="Размер коробки"
          size="md"
          value={String(boxSize)}
          onValueChange={handleSizeChange}
          highlightClassName={isDark ? 'bg-neutral-800' : 'bg-white'}
          className={`w-full justify-between ${isDark ? 'bg-black/35' : 'bg-black/[0.08]'}`}
          options={BOX_SIZES.map((sz) => ({
            value: String(sz),
            label: BOX_DISCOUNTS[sz] > 0 ? `${sz} шт (−${BOX_DISCOUNTS[sz]}%)` : `${sz} банок`,
          }))}
        />
      </div>

      {/* Скроллящаяся рабочая область: слоты коробки + список 5 вкусов */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-3 no-scrollbar">
        {/* Плоская панель коробки (по layout.md: стекло на контролах, панели — плоские) */}
        <section
          aria-label="Слоты коробки"
          className={`rounded-[24px] border p-3 ${
            isDark ? 'border-white/15 bg-black/25' : 'border-black/10 bg-white/65'
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between text-xs opacity-80">
            <span>
              {full ? 'Коробка собрана' : `Осталось добавить: ${remaining}`}
            </span>
            <span className="font-semibold tabular-nums">
              {slots.length} / {boxSize}
            </span>
          </div>

          <div className={`grid ${gridCols} gap-1.5`}>
            {Array.from({ length: boxSize }, (_, i) => {
              const flavorIdx = slots[i]
              const hasCan = flavorIdx !== undefined
              const f = hasCan ? FLAVORS[flavorIdx] : null
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!hasCan}
                  onClick={() => hasCan && removeSlotAt(i)}
                  aria-label={f ? `Убрать ${f.name}` : `Пустой слот ${i + 1}`}
                  className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border transition-transform active:scale-90 ${
                    hasCan
                      ? isDark
                        ? 'cursor-pointer border-white/30 bg-white/10'
                        : 'cursor-pointer border-black/15 bg-white'
                      : isDark
                        ? 'cursor-default border-dashed border-white/20 bg-white/[0.04]'
                        : 'cursor-default border-dashed border-black/15 bg-black/[0.03]'
                  }`}
                >
                  {f ? (
                    <img
                      src={f.photo}
                      alt={f.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] font-medium opacity-35">+</span>
                  )}
                </button>
              )
            })}
          </div>
          {slots.length > 0 && (
            <p className="mt-2 text-[11px] opacity-60">Нажмите на банку в коробке, чтобы убрать её</p>
          )}
        </section>

        {/* Список 5 вкусов для добавления в коробку */}
        <div className="space-y-2">
          {FLAVORS.map((f, idx) => {
            const count = slots.filter((s) => s === idx).length
            return (
              <div
                key={f.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border px-3 py-2 ${
                  isDark ? 'border-white/12 bg-black/20' : 'border-black/8 bg-white/60'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={f.photo}
                    alt={f.name}
                    className="size-11 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{f.name}</div>
                    <div className="text-xs opacity-70 tabular-nums">{formatRub(f.price)}</div>
                  </div>
                </div>

                <GlassButtonGroup
                  aria-label={`Количество ${f.name} в коробке`}
                  size="sm"
                  material="clear"
                  tint={isDark ? 0.28 : 0.55}
                  className="shrink-0"
                >
                  <GlassButtonGroupItem
                    aria-label={`Убрать ${f.name}`}
                    disabled={count === 0}
                    onClick={() => removeFlavor(idx)}
                    className="px-0"
                  >
                    <HugeiconsIcon icon={MinusSignIcon} />
                  </GlassButtonGroupItem>
                  <GlassButtonGroupText className="min-w-6 justify-center text-center text-xs font-semibold tabular-nums">
                    {count}
                  </GlassButtonGroupText>
                  <GlassButtonGroupItem
                    aria-label={`Добавить ${f.name}`}
                    disabled={full}
                    onClick={() => addFlavor(idx)}
                    className="px-0"
                  >
                    <HugeiconsIcon icon={PlusSignIcon} />
                  </GlassButtonGroupItem>
                </GlassButtonGroup>
              </div>
            )
          })}
        </div>
      </div>

      {/* Нижняя панель суммы и добавления набора */}
      <div className="shrink-0 space-y-2.5 px-4 pt-2 pb-3">
        <div className="flex items-baseline justify-between px-1 text-sm">
          <span className="opacity-80">
            Набор из {boxSize} банок{discount > 0 ? ` · скидка ${discount}%` : ''}
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {formatRub(finalSum)}
          </span>
        </div>

        <GlassButton
          size="lg"
          material="tinted"
          disabled={!full}
          icon={<HugeiconsIcon icon={ShoppingBag01Icon} />}
          iconPosition="start"
          onClick={handleSubmitBox}
          className={`w-full ${isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'}`}
        >
          {full ? `Добавить набор · ${formatRub(finalSum)}` : `Добавьте ещё ${remaining} шт.`}
        </GlassButton>
      </div>
    </div>
  )
}
