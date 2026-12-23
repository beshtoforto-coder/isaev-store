import { useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowRight02Icon,
  InformationCircleIcon,
  MinusSignIcon,
  PlusSignIcon,
} from '@hugeicons/core-free-icons'

import {
  GlassActionButton,
  GlassBadge,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupText,
  GlassCard,
  GlassTabs,
} from '@/components/liquid-glass'
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover'
import { ThemeToggle } from '@/components/ThemeToggle'
import { FLAVORS, formatRub, type Flavor } from '@/data/catalog'

interface ShowcaseScreenProps {
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  flavorIndex: number
  onSelectFlavor: (index: number) => void
  onAddToCart: (flavorIndex: number, qty: number) => Promise<void>
  onSignOut: () => void
}

export function ShowcaseScreen({
  theme,
  onToggleTheme,
  flavorIndex,
  onSelectFlavor,
  onAddToCart,
  onSignOut,
}: ShowcaseScreenProps) {
  const [qty, setQty] = useState(1)
  const [resetKey, setResetKey] = useState(0)
  const touchStartX = useRef<number | null>(null)

  const isDark = theme === 'dark'
  const flavor: Flavor = FLAVORS[flavorIndex]

  const handleFlavorChange = (id: string) => {
    const next = FLAVORS.findIndex((f) => f.id === id)
    if (next >= 0) {
      onSelectFlavor(next)
      setQty(1)
      setResetKey((k) => k + 1)
    }
  }

  const stepFlavor = (dir: -1 | 1) => {
    const next = (flavorIndex + dir + FLAVORS.length) % FLAVORS.length
    onSelectFlavor(next)
    setQty(1)
    setResetKey((k) => k + 1)
  }

  const handleAction = async () => {
    await onAddToCart(flavorIndex, qty)
  }

  return (
    <div className="flex h-full min-h-0 flex-col justify-between">
      {/* Верхняя 40px панель: isaev® слева, ☾/☀ + ⓘ + выход справа (зазор ≥ 8px) */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4 pt-2">
        <span className="brand-wordmark inline-flex items-start text-[30px] leading-none text-neutral-900 dark:text-white">
          isaev
          <sup className="mt-1 ml-0.5 font-sans text-[9px] opacity-75">®</sup>
        </span>

        <div className="flex items-center gap-2">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />

          <GlassPopover from="top">
            <GlassPopoverTrigger
              aria-label="Состав и пищевая ценность"
              className="h-10 w-10 !px-0 text-neutral-900 dark:text-white"
            >
              <HugeiconsIcon icon={InformationCircleIcon} />
            </GlassPopoverTrigger>
            <GlassPopoverContent over="edge" side="bottom" align="end" className="w-72">
              <GlassPopoverTitle>{flavor.name} · 330 мл</GlassPopoverTitle>
              <GlassPopoverDescription>
                <span className="block font-medium">Состав</span>
                <span className="mt-0.5 block opacity-80">{flavor.ingredients}</span>
                <span className="mt-2.5 block font-medium">На 100 мл</span>
                <span className="mt-0.5 block opacity-80">{flavor.nutrition}</span>
              </GlassPopoverDescription>
              <GlassPopoverClose variant="solid" className="mt-3 w-full">
                Понятно
              </GlassPopoverClose>
            </GlassPopoverContent>
          </GlassPopover>

          <GlassButton
            size="md"
            tint={isDark ? 0.28 : 0.55}
            aria-label="Выйти на экран входа"
            onClick={onSignOut}
            className="w-10 !px-0 text-neutral-900 dark:text-white"
          >
            <svg
              className="size-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </GlassButton>
        </div>
      </header>

      {/* Центральная сцена: реальное фото банки со свайпом + короткий GlassBadge */}
      <div
        className="relative flex min-h-0 flex-1 flex-col items-center justify-center px-4"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current == null) return
          const dx = e.changedTouches[0].clientX - touchStartX.current
          touchStartX.current = null
          if (Math.abs(dx) > 42) stepFlavor(dx < 0 ? 1 : -1)
        }}
      >
        <div className="relative flex h-[248px] w-[248px] items-center justify-center sm:h-[268px] sm:w-[268px]">
          <img
            key={flavor.id}
            src={flavor.photo}
            alt={`Банка isaev ${flavor.name} 330 мл`}
            draggable={false}
            className={`h-full w-full object-contain transition-transform duration-300 select-none ${
              isDark
                ? 'can-mask'
                : 'scale-[0.88] rounded-[34px] shadow-[0_18px_38px_rgba(29,27,25,0.22)]'
            }`}
          />
          {(flavor.index === 0 || flavor.index === 1) && (
            <GlassBadge
              className="absolute top-3 right-3 bg-neutral-950 text-white"
              tint={0.78}
              speed={0.32}
              dotColor={flavor.glowPrimary}
            >
              Хит
            </GlassBadge>
          )}
        </div>

        {/* Переключатель 5 вкусов со скользящей стеклянной линзой */}
        <div className="mt-2 flex w-full justify-center overflow-x-auto py-1 no-scrollbar">
          <GlassTabs
            aria-label="Выбор вкуса"
            size="sm"
            value={flavor.id}
            onValueChange={handleFlavorChange}
            highlightClassName={isDark ? 'bg-neutral-800' : 'bg-white'}
            className={isDark ? 'bg-black/35' : 'bg-black/[0.08]'}
            options={FLAVORS.map((f) => ({
              value: f.id,
              label: f.name,
            }))}
          />
        </div>
      </div>

      {/* Компактная стеклянная карточка поверх цветного градиента */}
      <div className="shrink-0 px-4 pb-3">
        <GlassCard
          tint={isDark ? 0.45 : 0.72}
          blur={5}
          className="rounded-[28px] p-4 text-neutral-900 dark:text-white"
        >
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <h1 className="text-[26px] leading-tight font-semibold tracking-tight">
                {flavor.name}
              </h1>
              <span className="text-xs font-medium text-neutral-500 dark:text-white/65">
                {flavor.volume} мл
              </span>
            </div>
            <span className="text-[22px] leading-tight font-semibold tabular-nums">
              {formatRub(flavor.price)}
            </span>
          </div>

          <p className="mt-1.5 text-[13.5px] leading-snug text-neutral-600 dark:text-white/80">
            {flavor.tagline}
          </p>

          {/* Единая 48px-строка: GlassButtonGroup (lg) + gap 10px + GlassActionButton (lg) */}
          <div className="mt-3.5 flex items-center gap-2.5">
            <GlassButtonGroup
              aria-label="Количество банок"
              size="lg"
              material="clear"
              tint={isDark ? 0.28 : 0.55}
              className="shrink-0 text-neutral-900 dark:text-white"
            >
              <GlassButtonGroupItem
                aria-label="Уменьшить количество"
                disabled={qty <= 1}
                onClick={() => setQty((n) => Math.max(1, n - 1))}
                className="px-0"
              >
                <HugeiconsIcon icon={MinusSignIcon} />
              </GlassButtonGroupItem>
              <GlassButtonGroupText className="min-w-7 justify-center text-center text-[15px] font-semibold tabular-nums">
                {qty}
              </GlassButtonGroupText>
              <GlassButtonGroupItem
                aria-label="Увеличить количество"
                disabled={qty >= 24}
                onClick={() => setQty((n) => Math.min(24, n + 1))}
                className="px-0"
              >
                <HugeiconsIcon icon={PlusSignIcon} />
              </GlassButtonGroupItem>
            </GlassButtonGroup>

            <GlassActionButton
              resetKey={resetKey}
              size="lg"
              material="tinted"
              className={`min-w-0 flex-1 ${
                isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'
              }`}
              icon={<HugeiconsIcon icon={ArrowRight02Icon} />}
              pendingLabel="Добавляем"
              successLabel="В корзине"
              resetAfter={1800}
              onAction={handleAction}
            >
              В корзину
            </GlassActionButton>
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
