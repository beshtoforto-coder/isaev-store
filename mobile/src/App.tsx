import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  DropletIcon,
  Home01Icon,
  Package01Icon,
  ShoppingBag01Icon,
} from '@hugeicons/core-free-icons'

import { GlassTabs } from '@/components/liquid-glass'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import {
  FLAVORS,
  INITIAL_REVIEWS,
  type CartLine,
  type ReviewItem,
} from '@/data/catalog'
import { AboutScreen } from '@/screens/AboutScreen'
import { BoxBuilderScreen } from '@/screens/BoxBuilderScreen'
import { CartScreen } from '@/screens/CartScreen'
import { LoginScreen } from '@/screens/LoginScreen'
import { ShowcaseScreen } from '@/screens/ShowcaseScreen'

type TabId = 'showcase' | 'boxes' | 'about' | 'cart'
type ThemeMode = 'dark' | 'light'

const STORAGE_CART = 'isaev.liquid.cart'
const STORAGE_REVIEWS = 'isaev.liquid.reviews'
const STORAGE_THEME = 'isaev.liquid.theme'

function loadCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_CART)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadReviews(): ReviewItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_REVIEWS)
    if (!raw) return INITIAL_REVIEWS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_REVIEWS
  } catch {
    return INITIAL_REVIEWS
  }
}

function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_THEME)
    return raw === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export default function App() {
  const [signedIn, setSignedIn] = useState(false)
  const [theme, setTheme] = useState<ThemeMode>(loadTheme)
  const [tab, setTab] = useState<TabId>('showcase')
  const [flavorIndex, setFlavorIndex] = useState(0)
  const [lines, setLines] = useState<CartLine[]>(loadCart)
  const [reviews, setReviews] = useState<ReviewItem[]>(loadReviews)

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem(STORAGE_THEME, theme)
    } catch {
      // ignore storage quota errors
    }
  }, [theme])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART, JSON.stringify(lines))
    } catch {
      // ignore storage quota errors
    }
  }, [lines])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REVIEWS, JSON.stringify(reviews))
    } catch {
      // ignore storage quota errors
    }
  }, [reviews])

  const isDark = theme === 'dark'
  const activeFlavor = FLAVORS[flavorIndex]
  const cartCount = lines.reduce((acc, l) => acc + l.qty, 0)

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark'
      document.documentElement.classList.toggle('dark', next === 'dark')
      return next
    })
  }

  const addIdsToCart = (ids: number[], qty = 1) => {
    const sorted = [...ids].sort((a, b) => a - b)
    const key = sorted.join(',')
    setLines((prev) => {
      const existing = prev.find((l) => l.key === key)
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + qty) } : l))
      }
      return [...prev, { key, ids: sorted, qty }]
    })
  }

  const handleAddSingle = async (idx: number, qty: number) => {
    await new Promise((r) => setTimeout(r, 380))
    addIdsToCart([idx], qty)
    toast.success(`${FLAVORS[idx].name} × ${qty}`, {
      description: 'Добавлено в корзину',
    })
  }

  const handleAddBox = (ids: number[]) => {
    addIdsToCart(ids, 1)
    toast.success(`Набор из ${ids.length} банок добавлен`, {
      action: { label: 'В корзину', onAction: () => setTab('cart') },
    })
  }

  const handleChangeQty = (key: string, delta: number) => {
    const target = lines.find((l) => l.key === key)
    if (!target) return
    if (target.qty + delta <= 0) {
      handleRemoveLine(key)
      return
    }
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + delta) } : l)),
    )
  }

  const handleRemoveLine = (key: string) => {
    const removed = lines.find((l) => l.key === key)
    if (!removed) return
    setLines((prev) => prev.filter((l) => l.key !== key))
    const title =
      removed.ids.length > 1
        ? `Набор из ${removed.ids.length} банок удалён`
        : `${FLAVORS[removed.ids[0]].name} удалён`
    toast(title, {
      action: {
        label: 'Отменить',
        onAction: () => {
          setLines((prev) => (prev.some((l) => l.key === removed.key) ? prev : [...prev, removed]))
        },
      },
    })
  }

  const handleAddReview = (data: Omit<ReviewItem, 'id' | 'date' | 'demo'>) => {
    const item: ReviewItem = {
      ...data,
      id: 'u-' + Date.now(),
      date: new Date().toLocaleDateString('ru-RU'),
      demo: false,
    }
    setReviews((prev) => [item, ...prev])
    toast.success('Отзыв сохранён', { description: `Вкус: ${FLAVORS[data.flavorIndex].name}` })
  }

  const phoneBg = signedIn
    ? isDark
      ? activeFlavor.bgRadial
      : activeFlavor.lightBgRadial
    : isDark
      ? 'radial-gradient(circle at 50% 22%, #292b31 0%, #191a1f 52%, #0e0f12 100%)'
      : 'radial-gradient(circle at 50% 20%, #f8f6f0 0%, #ece9e1 56%, #dfd9cc 100%)'

  const phoneBgColor = signedIn
    ? isDark
      ? activeFlavor.surfaceHex
      : '#f4eee8'
    : isDark
      ? '#191a1f'
      : '#ece9e1'

  const topGlow = signedIn ? activeFlavor.glowPrimary : isDark ? '#ff6b4a' : '#f4b59c'
  const bottomGlow = signedIn ? activeFlavor.glowSecondary : isDark ? '#505668' : '#e6d8c8'

  return (
    <div
      className={`flex min-h-dvh w-full items-center justify-center sm:p-4 ${
        isDark ? 'bg-[#0d0d10]' : 'bg-[#e5e2da]'
      }`}
    >
      {/* Мобильный контейнер: key={theme} гарантирует мгновенный пересчёт WebGL2-тинта при смене темы */}
      <div
        key={theme}
        className={`relative isolate flex h-dvh w-full flex-col overflow-clip sm:h-[min(852px,calc(100dvh-2rem))] sm:max-w-[412px] sm:rounded-[42px] sm:border sm:shadow-2xl ${
          isDark
            ? 'text-white sm:border-white/15'
            : 'text-neutral-900 sm:border-black/10'
        }`}
        style={
          {
            backgroundColor: phoneBgColor,
            backgroundImage: phoneBg,
            '--glass-tint': isDark ? '#24252a' : '#ffffff',
          } as CSSProperties
        }
      >
        {/* Контрастные цветовые ореолы за стеклом (дают чёткое оптическое преломление) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-20 left-1/2 -z-10 size-80 -translate-x-1/2 rounded-full blur-3xl transition-colors duration-500 ${
            signedIn ? (isDark ? 'opacity-55' : 'opacity-30') : isDark ? 'opacity-20' : 'opacity-45'
          }`}
          style={{ background: topGlow }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -bottom-16 -z-10 size-64 rounded-full opacity-35 blur-3xl transition-colors duration-500"
          style={{ background: bottomGlow }}
        />

        {!signedIn ? (
          <main className="min-h-0 flex-1">
            <LoginScreen
              theme={theme}
              onToggleTheme={toggleTheme}
              onSuccess={() => setSignedIn(true)}
            />
          </main>
        ) : (
          <>
            {/* Активная вкладка */}
            <main className="min-h-0 flex-1">
              {tab === 'showcase' && (
                <ShowcaseScreen
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  flavorIndex={flavorIndex}
                  onSelectFlavor={setFlavorIndex}
                  onAddToCart={handleAddSingle}
                  onSignOut={() => {
                    setSignedIn(false)
                    setTab('showcase')
                  }}
                />
              )}
              {tab === 'boxes' && <BoxBuilderScreen theme={theme} onAddBox={handleAddBox} />}
              {tab === 'about' && (
                <AboutScreen
                  theme={theme}
                  flavorIndex={flavorIndex}
                  onSelectFlavor={setFlavorIndex}
                  reviews={reviews}
                  onAddReview={handleAddReview}
                />
              )}
              {tab === 'cart' && (
                <CartScreen
                  theme={theme}
                  lines={lines}
                  activeFlavor={activeFlavor}
                  onChangeQty={handleChangeQty}
                  onRemoveLine={handleRemoveLine}
                  onClearCart={() => setLines([])}
                  onGoShowcase={() => setTab('showcase')}
                />
              )}
            </main>

            {/* Плавающая нижняя стеклянная навигация (4 вкладки со скользящей линзой) */}
            <footer className="shrink-0 px-3 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <GlassTabs
                aria-label="Разделы приложения"
                size="sm"
                value={tab}
                onValueChange={(v) => setTab(v as TabId)}
                highlightClassName={isDark ? 'bg-neutral-800' : 'bg-white'}
                className={`w-full justify-between p-1.5 ${
                  isDark ? 'bg-black/40' : 'bg-black/[0.08]'
                }`}
                options={[
                  {
                    value: 'showcase',
                    label: 'Витрина',
                    icon: <HugeiconsIcon icon={Home01Icon} />,
                  },
                  {
                    value: 'boxes',
                    label: 'Наборы',
                    icon: <HugeiconsIcon icon={Package01Icon} />,
                  },
                  {
                    value: 'about',
                    label: 'Вкус',
                    icon: <HugeiconsIcon icon={DropletIcon} />,
                  },
                  {
                    value: 'cart',
                    label: cartCount > 0 ? `Корзина (${cartCount})` : 'Корзина',
                    'aria-label': `Корзина (${cartCount})`,
                    icon: <HugeiconsIcon icon={ShoppingBag01Icon} />,
                  },
                ]}
              />
            </footer>
          </>
        )}
      </div>

      {/* Глобальный GlassToaster (выходит под шапкой, не перекрывая заголовок) */}
      <GlassToaster
        side="top"
        align="center"
        offset={68}
        aria-label="Уведомления"
        labels={{ less: 'Свернуть', clear: 'Очистить' }}
      />
    </div>
  )
}
